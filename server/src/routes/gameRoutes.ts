import { Router } from 'express';
import { recordLocalGame, getGameHistory, getGameById } from '../controllers/gameController';
import { requireAuth } from '../middleware/auth';

const router = Router();

router.post('/record', requireAuth, recordLocalGame);
router.get('/history', requireAuth, getGameHistory);
router.get('/:id', requireAuth, getGameById);

export default router;
