import { Router } from 'express';
import {
  getStats,
  getCategoryDistribution,
  getDepartmentDistribution,
  getYearlyPurchases,
  getStatusDistribution,
  getDepartmentHeatmap,
  getRecentActivity,
  getWarrantyCalendar,
  getMonthlyTrend,
  getHealthDistribution,
  getCostByDepartment,
  getAgeDistribution,
  getTopVendors,
  getAuditLogs
} from '../controllers/dashboardController.js';
import { authenticate } from '../middleware/auth.js';
import { authorize } from '../middleware/rbac.js';

const router = Router();

router.get('/stats', authenticate, getStats);
router.get('/category-distribution', authenticate, getCategoryDistribution);
router.get('/department-distribution', authenticate, getDepartmentDistribution);
router.get('/yearly-purchases', authenticate, getYearlyPurchases);
router.get('/status-distribution', authenticate, getStatusDistribution);
router.get('/department-heatmap', authenticate, getDepartmentHeatmap);
router.get('/recent-activity', authenticate, getRecentActivity);
router.get('/warranty-calendar', authenticate, getWarrantyCalendar);
router.get('/monthly-trend', authenticate, getMonthlyTrend);
router.get('/health-distribution', authenticate, getHealthDistribution);
router.get('/cost-by-department', authenticate, getCostByDepartment);
router.get('/age-distribution', authenticate, getAgeDistribution);
router.get('/top-vendors', authenticate, getTopVendors);
router.get('/audit-logs', authenticate, authorize('admin'), getAuditLogs);

export default router;
