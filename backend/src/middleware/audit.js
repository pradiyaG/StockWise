const AuditLog = require('../models/AuditLog');

const audit = (action, entity) => {
  return async (req, res, next) => {
    // Store original json method
    const originalJson = res.json.bind(res);
    res.json = function (data) {
      // Only log successful mutations
      if (res.statusCode < 400 && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
        const log = {
          action,
          entity,
          entityId: data?.data?._id || data?.data?.id || req.params.id,
          user: req.user?._id,
          store: req.store?._id,
          changes: req.body,
          ipAddress: req.ip || req.connection?.remoteAddress,
          userAgent: req.get('user-agent'),
          severity: action.includes('DELETE') || action.includes('APPROVE') ? 'warning' : 'info',
        };
        AuditLog.create(log).catch((err) => console.error('Audit log error:', err));
      }
      return originalJson(data);
    };
    next();
  };
};

module.exports = audit;
