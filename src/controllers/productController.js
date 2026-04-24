const { validationResult } = require('express-validator');
const Product = require('../models/Product');

// GET /api/products
const getProducts = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, category, search, sort = '-createdAt' } = req.query;

    const filter = { tenantId: req.tenantId, isActive: true };
    if (category) filter.category = category;
    if (search) filter.$text = { $search: search };

    const skip = (Number(page) - 1) * Number(limit);

    const [products, total] = await Promise.all([
      Product.find(filter)
        .populate('vendorId', 'name email')
        .sort(sort)
        .skip(skip)
        .limit(Number(limit))
        .lean(),
      Product.countDocuments(filter)
    ]);

    res.json({
      data: products,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        pages: Math.ceil(total / Number(limit))
      }
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/products/:id
const getProduct = async (req, res, next) => {
  try {
    const product = await Product.findOne({
      _id: req.params.id,
      tenantId: req.tenantId
    }).populate('vendorId', 'name email');

    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    res.json(product);
  } catch (err) {
    next(err);
  }
};

// POST /api/products
const createProduct = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const product = await Product.create({
      ...req.body,
      tenantId: req.tenantId,
      vendorId: req.user._id
    });

    res.status(201).json(product);
  } catch (err) {
    next(err);
  }
};

// PATCH /api/products/:id
const updateProduct = async (req, res, next) => {
  try {
    // Vendors can only update their own products; admins can update all
    const filter = { _id: req.params.id, tenantId: req.tenantId };
    if (req.user.role === 'vendor') filter.vendorId = req.user._id;

    const product = await Product.findOneAndUpdate(filter, req.body, {
      new: true,
      runValidators: true
    });

    if (!product) {
      return res.status(404).json({ error: 'Product not found or access denied' });
    }

    res.json(product);
  } catch (err) {
    next(err);
  }
};

// DELETE /api/products/:id
const deleteProduct = async (req, res, next) => {
  try {
    const product = await Product.findOneAndUpdate(
      { _id: req.params.id, tenantId: req.tenantId },
      { isActive: false },
      { new: true }
    );

    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    res.json({ message: 'Product deleted' });
  } catch (err) {
    next(err);
  }
};

module.exports = { getProducts, getProduct, createProduct, updateProduct, deleteProduct };
