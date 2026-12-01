import { Router } from 'express';
import {
  getAdminOverview,
  listUsers,
  updateUserStatus,
  listAllPackagesAdmin,
  updatePackageStatusAdmin,
  listAllBookingsAdmin,
} from '../controllers/adminController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = Router();

router.use(protect, authorize('admin'));

router.get('/overview', getAdminOverview);
router.get('/users', listUsers);
router.patch('/users/:id/status', updateUserStatus);
router.get('/packages', listAllPackagesAdmin);
router.patch('/packages/:id/status', updatePackageStatusAdmin);
router.get('/bookings', listAllBookingsAdmin);

export default router;
