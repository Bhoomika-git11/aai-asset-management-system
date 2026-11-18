import jwt from 'jsonwebtoken';
import { getOne } from '../config/database.js';

const JWT_SECRET = process.env.JWT_SECRET || 'aai-asset-mgmt-secret-key-2024';

export const authenticate = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ success: false, message: 'Access token required' });
    }
    
    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, JWT_SECRET);
    
    const user = getOne('SELECT id, email, role, full_name, is_locked FROM users WHERE id = ?', [decoded.id]);
    if (!user) {
      return res.status(401).json({ success: false, message: 'User not found' });
    }
    
    req.user = { id: user.id, email: user.email, role: user.role, full_name: user.full_name };
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ success: false, message: 'Token expired' });
    }
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({ success: false, message: 'Invalid token' });
    }
    return res.status(401).json({ success: false, message: 'Authentication failed' });
  }
};

export { JWT_SECRET };
