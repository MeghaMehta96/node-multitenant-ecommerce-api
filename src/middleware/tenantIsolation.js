/**
 * Tenant isolation middleware.
 * Ensures that all data access is scoped to the authenticated user's tenantId.
 * This prevents cross-tenant data leakage in multi-tenant environments.
 */
const enforceTenantIsolation = (req, res, next) => {
  if (!req.tenantId) {
    return res.status(400).json({ error: 'Tenant context missing' });
  }

  // If a tenantId is explicitly provided in params/body, verify it matches
  const requestedTenantId =
    req.params.tenantId || req.body.tenantId || req.query.tenantId;

  if (requestedTenantId && requestedTenantId !== req.tenantId.toString()) {
    return res.status(403).json({ error: 'Cross-tenant access denied' });
  }

  next();
};

module.exports = { enforceTenantIsolation };
