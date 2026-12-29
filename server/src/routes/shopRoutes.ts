import { Router } from 'express';
import {
  getShopCatalog,
  buyShopItem,
  equipShopItem,
  getTransactions,
} from '../controllers/shopController';
import { requireAuth } from '../middleware/auth';

const router = Router();

router.get('/catalog', getShopCatalog);
router.post('/buy', requireAuth, buyShopItem);
router.post('/equip', requireAuth, equipShopItem);
router.get('/transactions', requireAuth, getTransactions);

export default router;
