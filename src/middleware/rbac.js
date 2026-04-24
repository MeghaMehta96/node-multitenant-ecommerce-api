/**
 * Role-based access control middleware.
 * Usage: authorize('admin') or authorize('admin', 'vendor')
 */
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        error: `Access denied. Required role(s): ${roles.join(', ')}`
      });
    }

    next();
  };
};

module.exports = { authorize };
