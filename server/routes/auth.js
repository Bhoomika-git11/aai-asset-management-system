import { Router } from 'express';
import { register, login, refreshToken, logout, getMe, changePassword, getUsers, deleteUser, resetDatabase, resetPassword } from '../controllers/authController.js';
import { authenticate } from '../middleware/auth.js';
import { authorize } from '../middleware/rbac.js';
import { authLimiter } from '../middleware/rateLimiter.js';

const router = Router();

router.post('/login', authLimiter, login);
router.post('/refresh-token', refreshToken);
router.post('/register', authenticate, authorize('admin'), register);
router.post('/logout', authenticate, logout);
router.get('/me', authenticate, getMe);
router.put('/change-password', authenticate, changePassword);

// User Management (Admins & Managers)
router.get('/users', authenticate, authorize('admin', 'manager'), getUsers);
router.delete('/users/:id', authenticate, authorize('admin'), deleteUser);
router.post('/users/:id/reset-password', authenticate, authorize('admin'), resetPassword);
router.post('/reset-database', authenticate, authorize('admin'), resetDatabase);

export default router;
