import express from 'express';
import { authenticate } from '../middleware/auth.js';
import { createApproval, getApprovals, reviewApproval, realtimeSSE } from '../controllers/approvalController.js';

const router = express.Router();

// SSE realtime updates (unauthenticated / query token)
router.get('/realtime', realtimeSSE);

router.post('/', authenticate, createApproval);
router.get('/', authenticate, getApprovals);
router.put('/:id/review', authenticate, reviewApproval);

export default router;
