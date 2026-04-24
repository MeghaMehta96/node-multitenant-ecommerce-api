const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const Order = require('../models/Order');
const Product = require('../models/Product');

// GET /api/orders
const getOrders = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, status } = req.query;

    const filter = { tenantId: req.tenantId };
    if (status) filter.status = status;
    // Customers can only see their own orders
    if (req.user.role === 'customer') filter.customerId = req.user._id;

    const skip = (Number(page) - 1) * Number(limit);

    const [orders, total] = await Promise.all([
      Order.find(filter)
        .populate('customerId', 'name email')
        .populate('items.productId', 'name sku')
        .sort('-createdAt')
        .skip(skip)
        .limit(Number(limit))
        .lean(),
      Order.countDocuments(filter)
    ]);

    res.json({
      data: orders,
      pagination: { page: Number(page), limit: Number(limit), total, pages: Math.ceil(total / Number(limit)) }
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/orders/:id
const getOrder = async (req, res, next) => {
  try {
    const filter = { _id: req.params.id, tenantId: req.tenantId };
    if (req.user.role === 'customer') filter.customerId = req.user._id;

    const order = await Order.findOne(filter)
      .populate('customerId', 'name email')
      .populate('items.productId', 'name sku');

    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    res.json(order);
  } catch (err) {
    next(err);
  }
};

// POST /api/orders — creates a Stripe PaymentIntent and stores the order
const createOrder = async (req, res, next) => {
  try {
    const { items, shippingAddress } = req.body;

    // Fetch and validate all products belong to same tenant
    const productIds = items.map((i) => i.productId);
    const products = await Product.find({
      _id: { $in: productIds },
      tenantId: req.tenantId,
      isActive: true
    });

    if (products.length !== productIds.length) {
      return res.status(400).json({ error: 'One or more products are invalid' });
    }

    const productMap = Object.fromEntries(products.map((p) => [p._id.toString(), p]));

    // Build order items with price snapshot
    const orderItems = items.map((item) => {
      const product = productMap[item.productId];
      return {
        productId: product._id,
        name: product.name,
        sku: product.sku,
        quantity: item.quantity,
        unitPrice: product.price
      };
    });

    const subtotal = orderItems.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);
    const tax = parseFloat((subtotal * 0.1).toFixed(2));
    const total = parseFloat((subtotal + tax).toFixed(2));

    // Create Stripe PaymentIntent (amounts in cents)
    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(total * 100),
      currency: 'usd',
      metadata: { tenantId: req.tenantId.toString(), customerId: req.user._id.toString() }
    });

    const order = await Order.create({
      tenantId: req.tenantId,
      customerId: req.user._id,
      items: orderItems,
      subtotal,
      tax,
      total,
      paymentIntentId: paymentIntent.id,
      shippingAddress
    });

    res.status(201).json({
      order,
      clientSecret: paymentIntent.client_secret
    });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/orders/:id/status
const updateOrderStatus = async (req, res, next) => {
  try {
    const { status } = req.body;

    const order = await Order.findOneAndUpdate(
      { _id: req.params.id, tenantId: req.tenantId },
      { status },
      { new: true, runValidators: true }
    );

    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    res.json(order);
  } catch (err) {
    next(err);
  }
};

module.exports = { getOrders, getOrder, createOrder, updateOrderStatus };
