import { Router } from 'express';
import * as reportController from '../controllers/reportController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth);

router.get('/daily', reportController.daily);
router.get('/month-to-date', reportController.monthToDate);
router.get('/monthly', reportController.monthly);
router.get('/chart', reportController.chart);

export default router;
