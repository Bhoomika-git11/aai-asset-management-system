import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import {
  getReplacements,
  getPriorityScore,
  getFairDistribution,
  getHealthScore,
  getFailureProbabilityCtrl,
  getPredictiveMaintenanceCtrl,
  getBudgetPredictionCtrl,
  getDuplicates,
  getGhostAssetsCtrl,
  getInsights,
  chatbot,
} from '../controllers/aiController.js';

const router = Router();

router.use(authenticate);

router.get('/replacement-recommendations', getReplacements);
router.get('/priority-scores', getPriorityScore);
router.get('/fair-distribution', getFairDistribution);
router.get('/asset/:id/health', getHealthScore);
router.get('/asset/:id/failure-probability', getFailureProbabilityCtrl);
router.get('/predictive-maintenance', getPredictiveMaintenanceCtrl);
router.get('/budget-prediction', getBudgetPredictionCtrl);
router.get('/duplicates', getDuplicates);
router.get('/ghost-assets', getGhostAssetsCtrl);
router.get('/insights', getInsights);
router.post('/chat', chatbot);

export default router;
