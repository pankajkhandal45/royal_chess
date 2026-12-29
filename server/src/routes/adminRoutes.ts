import { Router } from 'express';
import { requireAuth, requireAdmin } from '../middleware/auth';
import {
  getOverview,
  listUsers,
  updateUser,
  deleteUser,
  listAllTournaments,
  deleteTournament,
  listShopItems,
  updateShopItem,
} from '../controllers/adminController';

const router = Router();

router.use(requireAuth, requireAdmin);

router.get('/overview', getOverview);
router.get('/users', listUsers);
router.put('/users/:id', updateUser);
router.delete('/users/:id', deleteUser);
router.get('/tournaments', listAllTournaments);
router.delete('/tournaments/:id', deleteTournament);
router.get('/shop', listShopItems);
router.put('/shop/:itemId', updateShopItem);

export default router;
