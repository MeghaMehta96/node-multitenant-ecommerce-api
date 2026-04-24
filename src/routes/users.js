const express = require('express');
const User = require('../models/User');
const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');
const { enforceTenantIsolation } = require('../middleware/tenantIsolation');

const router = express.Router();

router.use(authenticate, enforceTenantIsolation);

// GET /api/users — admin only
router.get('/', authorize('admin'), async (req, res, next) => {
  try {
    const { page = 1, limit = 20, role } = req.query;
    const filter = { tenantId: req.tenantId };
    if (role) filter.role = role;

    const skip = (Number(page) - 1) * Number(limit);
    const [users, total] = await Promise.all([
      User.find(filter).sort('-createdAt').skip(skip).limit(Number(limit)).lean(),
      User.countDocuments(filter)
    ]);

    res.json({ data: users, pagination: { page: Number(page), limit: Number(limit), total } });
  } catch (err) {
    next(err);
  }
});

// GET /api/users/me
router.get('/me', (req, res) => {
  const { _id, name, email, role, tenantId, createdAt } = req.user;
  res.json({ id: _id, name, email, role, tenantId, createdAt });
});

// PATCH /api/users/me
router.patch('/me', async (req, res, next) => {
  try {
    const allowedFields = ['name'];
    const updates = {};
    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) updates[field] = req.body[field];
    });

    const user = await User.findByIdAndUpdate(req.user._id, updates, { new: true, runValidators: true });
    res.json({ id: user._id, name: user.name, email: user.email, role: user.role });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
