const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');

const authRoutes = require('./routes/auth');
const productRoutes = require('./routes/products');
const orderRoutes = require('./routes/orders');
const userRoutes = require('./routes/users');
const errorHandler = require('./middleware/errorHandler');

const app = express();

// Security middleware
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

// Rate limiting — 100 requests per 15 minutes per IP
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: { error: 'Too many requests, please try again later.' }
});
app.use('/api', limiter);

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/users', userRoutes);

// Health check
app.get('/health', (req, res) => res.json({ status: 'ok' }));

// One-time setup route — creates default tenant + admin user
// Protected by a setup secret; disable after first use
app.get('/setup', async (req, res) => {
  const setupSecret = process.env.SETUP_SECRET;
  if (!setupSecret || req.query.secret !== setupSecret) {
    return res.status(403).json({ error: 'Forbidden' });
  }

  try {
    const Tenant = require('./models/Tenant');
    const User = require('./models/User');

    let tenant = await Tenant.findOne({ slug: 'store-a' });
    if (!tenant) {
      tenant = await Tenant.create({ name: 'Store A', slug: 'store-a' });
    }

    const existing = await User.findOne({ email: 'admin@store-a.com', tenantId: tenant._id });
    if (existing) {
      return res.json({ message: 'Admin already exists', email: 'admin@store-a.com' });
    }

    await User.create({
      tenantId: tenant._id,
      name: 'Admin',
      email: 'admin@store-a.com',
      password: 'Admin@1234',
      role: 'admin'
    });

    res.json({ message: 'Setup complete', email: 'admin@store-a.com', password: 'Admin@1234' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Global error handler
app.use(errorHandler);

module.exports = app;
