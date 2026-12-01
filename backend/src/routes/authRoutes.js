import { Router } from 'express';
import {
  register,
  login,
  getMe,
  updateMe,
  getDemoAccounts,
} from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = Router();

router.post('/register', register);
router.post('/login', login);
router.get('/demo-accounts', getDemoAccounts);
router.get('/me', protect, getMe);
router.patch('/me', protect, updateMe);

export default router;
