const mongoose = require('mongoose');

// Each tenant maps to an independent store/website with its own DB namespace
const tenantSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true },
    domain: { type: String, trim: true },
    isActive: { type: Boolean, default: true },
    settings: {
      currency: { type: String, default: 'USD' },
      timezone: { type: String, default: 'UTC' }
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Tenant', tenantSchema);
