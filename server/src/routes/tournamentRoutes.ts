import { Router } from 'express';
import {
  listTournaments,
  getTournament,
  createTournament,
  joinTournament,
  startTournament,
  reportMatchResult,
} from '../controllers/tournamentController';
import { requireAuth } from '../middleware/auth';

const router = Router();

router.get('/', listTournaments);
router.get('/:id', getTournament);
router.post('/', requireAuth, createTournament);
router.post('/:id/join', requireAuth, joinTournament);
router.post('/:id/start', requireAuth, startTournament);
router.post('/:id/report', requireAuth, reportMatchResult);

export default router;
