import { Router } from 'express';
import {
  getCategories,
  getCategory,
  createCategory,
  updateCategory,
  deleteCategory
} from '../controllers/categoryController.js';
import { authenticate } from '../middleware/auth.js';
import { authorize } from '../middleware/rbac.js';
import { auditLog } from '../middleware/auditLogger.js';

const router = Router();

const adminRoles = ['admin', 'manager'];

router.get('/', authenticate, getCategories);
router.get('/:id', authenticate, getCategory);
router.post('/', authenticate, authorize(...adminRoles), auditLog('CREATE', 'CATEGORY'), createCategory);
router.put('/:id', authenticate, authorize(...adminRoles), auditLog('UPDATE', 'CATEGORY'), updateCategory);
router.delete('/:id', authenticate, authorize(...adminRoles), auditLog('DELETE', 'CATEGORY'), deleteCategory);

export default router;
