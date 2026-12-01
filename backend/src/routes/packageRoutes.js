import { Router } from 'express';
import {
  listPackages,
  getPackageById,
  listAgencyPackages,
  createPackage,
  updatePackage,
  deletePackage,
} from '../controllers/packageController.js';
import {
  getPackageReviews,
  createReview,
} from '../controllers/reviewController.js';
import { protect, optionalAuth, authorize } from '../middleware/authMiddleware.js';

const router = Router();

router.get('/', listPackages);
router.get('/agency/mine', protect, authorize('agency', 'admin'), listAgencyPackages);
router.get('/:id', optionalAuth, getPackageById);
router.post('/', protect, authorize('agency', 'admin'), createPackage);
router.put('/:id', protect, authorize('agency', 'admin'), updatePackage);
router.delete('/:id', protect, authorize('agency', 'admin'), deletePackage);

// Nested package reviews
router.get('/:packageId/reviews', getPackageReviews);
router.post('/:packageId/reviews', protect, authorize('traveller', 'admin'), createReview);

export default router;
