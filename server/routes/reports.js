import { Router } from 'express';
import {
  getAssetsSummary,
  generatePDF,
  generateExcel
} from '../controllers/reportController.js';
import { authenticate } from '../middleware/auth.js';
import { authorize } from '../middleware/rbac.js';

const router = Router();

router.get('/summary', authenticate, getAssetsSummary);
router.get('/pdf', authenticate, authorize('admin', 'employee'), generatePDF);
router.get('/excel', authenticate, authorize('admin', 'employee'), generateExcel);

export default router;
