import { Router } from 'express';
import {
  getEmployees,
  getEmployee,
  createEmployee,
  updateEmployee,
  deleteEmployee,
  getEmployeeAssets,
  getEmployeeHistory
} from '../controllers/employeeController.js';
import { authenticate } from '../middleware/auth.js';
import { authorize } from '../middleware/rbac.js';
import { auditLog } from '../middleware/auditLogger.js';

const router = Router();

const adminRoles = ['admin', 'manager'];

router.get('/', authenticate, getEmployees);
router.get('/:id', authenticate, getEmployee);
router.post('/', authenticate, authorize(...adminRoles), auditLog('CREATE', 'EMPLOYEE'), createEmployee);
router.put('/:id', authenticate, authorize(...adminRoles), auditLog('UPDATE', 'EMPLOYEE'), updateEmployee);
router.delete('/:id', authenticate, authorize(...adminRoles), auditLog('DELETE', 'EMPLOYEE'), deleteEmployee);
router.get('/:id/assets', authenticate, getEmployeeAssets);
router.get('/:id/history', authenticate, getEmployeeHistory);

export default router;
