import { Router } from 'express';
import * as readingController from '../controllers/readingController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth);

router.get('/', readingController.list);
router.post('/', readingController.create);
router.put('/:id', readingController.update);
router.delete('/:id', readingController.remove);

export default router;
