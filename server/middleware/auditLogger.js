import { runQuery, saveDb } from '../config/database.js';

export const auditLog = (action, entityType) => {
  return (req, res, next) => {
    const originalJson = res.json.bind(res);
    res.json = (body) => {
      try {
        if (req.user) {
          const details = req.body ? JSON.stringify(req.body).substring(0, 500) : null;
          runQuery(
            `INSERT INTO audit_logs (user_id, user_email, action, entity_type, entity_id, details, ip_address, user_agent, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))`,
            [
              req.user.id,
              req.user.email,
              action,
              entityType,
              req.params.id || (body && body.data && body.data.id) || null,
              details,
              req.ip || req.connection?.remoteAddress || 'unknown',
              req.headers['user-agent'] || 'unknown'
            ]
          );
          saveDb();
        }
      } catch (err) {
        console.error('Audit log error:', err.message);
      }
      return originalJson(body);
    };
    next();
  };
};
