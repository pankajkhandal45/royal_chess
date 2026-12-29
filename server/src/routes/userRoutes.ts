import { Router } from 'express';
import {
  getProfile,
  updateProfile,
  updateSettings,
  claimDailyReward,
  getAchievements,
  addFriend,
} from '../controllers/userController';
import { requireAuth } from '../middleware/auth';

const router = Router();

router.get('/profile', requireAuth, getProfile);
router.put('/profile', requireAuth, updateProfile);
router.put('/settings', requireAuth, updateSettings);
router.post('/daily-reward', requireAuth, claimDailyReward);
router.get('/achievements', requireAuth, getAchievements);
router.post('/friends', requireAuth, addFriend);

export default router;
