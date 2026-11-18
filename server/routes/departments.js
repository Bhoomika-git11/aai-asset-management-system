import { Router } from 'express';
import {
  getDepartments,
  getDepartment,
  createDepartment,
  updateDepartment,
  deleteDepartment
} from '../controllers/departmentController.js';
import { authenticate } from '../middleware/auth.js';
import { authorize } from '../middleware/rbac.js';
import { auditLog } from '../middleware/auditLogger.js';

const router = Router();

const adminRoles = ['admin', 'manager'];

router.get('/', authenticate, getDepartments);
router.get('/:id', authenticate, getDepartment);
router.post('/', authenticate, authorize(...adminRoles), auditLog('CREATE', 'DEPARTMENT'), createDepartment);
router.put('/:id', authenticate, authorize(...adminRoles), auditLog('UPDATE', 'DEPARTMENT'), updateDepartment);
router.delete('/:id', authenticate, authorize(...adminRoles), auditLog('DELETE', 'DEPARTMENT'), deleteDepartment);

export default router;
