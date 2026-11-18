import { Router } from 'express';
import {
  getAssets,
  getAsset,
  getAssetStats,
  createAsset,
  updateAsset,
  deleteAsset,
  deleteAllAssets,
  importBatchAssets,
  getAssetHistory,
  assignAsset,
  unassignAsset,
  logMaintenance
} from '../controllers/assetController.js';
import { authenticate } from '../middleware/auth.js';
import { authorize } from '../middleware/rbac.js';
import { auditLog } from '../middleware/auditLogger.js';

const router = Router();

const adminRoles = ['admin', 'manager'];

router.get('/', authenticate, getAssets);
router.get('/stats', authenticate, getAssetStats);
router.get('/:id', authenticate, getAsset);
router.post('/', authenticate, authorize(...adminRoles), auditLog('CREATE', 'ASSET'), createAsset);
router.put('/:id', authenticate, authorize(...adminRoles), auditLog('UPDATE', 'ASSET'), updateAsset);
router.delete('/:id', authenticate, authorize(...adminRoles), auditLog('DELETE', 'ASSET'), deleteAsset);
router.delete('/', authenticate, authorize('admin'), auditLog('DELETE_ALL', 'ASSET'), deleteAllAssets);
router.post('/import-batch', authenticate, authorize(...adminRoles), importBatchAssets);
router.get('/:id/history', authenticate, getAssetHistory);
router.post('/:id/assign', authenticate, authorize(...adminRoles), auditLog('ASSIGN', 'ASSET'), assignAsset);
router.post('/:id/unassign', authenticate, authorize(...adminRoles), auditLog('UNASSIGN', 'ASSET'), unassignAsset);
router.post('/:id/maintenance', authenticate, authorize(...adminRoles), auditLog('MAINTENANCE', 'ASSET'), logMaintenance);

export default router;
