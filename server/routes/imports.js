import express from 'express';
import multer from 'multer';
import { authenticate } from '../middleware/auth.js';
import { authorize } from '../middleware/rbac.js';
import {
  previewImport,
  startImport,
  getJobStatus,
  getJobSummary,
  getJobReport,
  resolveConflict
} from '../controllers/importController.js';

const router = express.Router();

// Configure multer for file upload
const upload = multer({ dest: 'server/data/uploads/' });
const adminRoles = ['admin', 'manager'];

router.post('/preview', authenticate, authorize(...adminRoles), upload.single('file'), previewImport);
router.post('/start', authenticate, authorize(...adminRoles), startImport);
router.get('/:jobId/status', authenticate, authorize(...adminRoles), getJobStatus);
router.get('/:jobId/summary', authenticate, authorize(...adminRoles), getJobSummary);
router.get('/:jobId/report', authenticate, authorize(...adminRoles), getJobReport);
router.post('/conflicts/:conflictId/resolve', authenticate, authorize(...adminRoles), resolveConflict);

export default router;
