import { Router } from 'express';
import {
  getRequests,
  getRequest,
  createRequest,
  updateRequest,
  managerApprove,
  managerReject,
  itApprove,
  itReject,
  fulfillRequest
} from '../controllers/requestController.js';
import { authenticate } from '../middleware/auth.js';
import { authorize } from '../middleware/rbac.js';
import { auditLog } from '../middleware/auditLogger.js';

const router = Router();

const adminRoles = ['admin', 'manager'];

router.get('/', authenticate, getRequests);
router.get('/:id', authenticate, getRequest);
router.post('/', authenticate, auditLog('CREATE', 'REQUEST'), createRequest);
router.put('/:id', authenticate, auditLog('UPDATE', 'REQUEST'), updateRequest);
router.post('/:id/manager-approve', authenticate, authorize('admin', 'manager'), auditLog('MANAGER_APPROVE', 'REQUEST'), managerApprove);
router.post('/:id/manager-reject', authenticate, authorize('admin', 'manager'), auditLog('MANAGER_REJECT', 'REQUEST'), managerReject);
router.post('/:id/it-approve', authenticate, authorize('admin'), auditLog('IT_APPROVE', 'REQUEST'), itApprove);
router.post('/:id/it-reject', authenticate, authorize('admin'), auditLog('IT_REJECT', 'REQUEST'), itReject);
router.post('/:id/fulfill', authenticate, authorize(...adminRoles), auditLog('FULFILL', 'REQUEST'), fulfillRequest);

export default router;
