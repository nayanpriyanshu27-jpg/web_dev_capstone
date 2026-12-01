import { Router } from 'express';
import { updateReview, deleteReview } from '../controllers/reviewController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = Router();

router.put('/:id', protect, updateReview);
router.delete('/:id', protect, deleteReview);

export default router;
