import { Router } from 'express';
import {
  createBooking,
  getMyBookings,
  getAgencyBookings,
  cancelBooking,
  getAgencyAnalytics,
} from '../controllers/bookingController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = Router();

router.post('/', protect, authorize('traveller', 'admin'), createBooking);
router.get('/my', protect, getMyBookings);
router.get('/agency', protect, authorize('agency', 'admin'), getAgencyBookings);
router.get('/agency/analytics', protect, authorize('agency', 'admin'), getAgencyAnalytics);
router.patch('/:id/cancel', protect, cancelBooking);

export default router;
