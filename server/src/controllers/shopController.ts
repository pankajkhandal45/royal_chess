import { Request, Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { ChessPieceSet, BoardTheme } from '../models/ShopItem';
import { Transaction } from '../models/Transaction';
import { UserInventory } from '../models/Achievement';
import { checkAndAwardAchievements } from '../services/achievementService';

export async function getShopCatalog(_req: Request, res: Response): Promise<void> {
  const [pieces, boards] = await Promise.all([
    ChessPieceSet.find().sort({ price: 1 }).lean(),
    BoardTheme.find().sort({ price: 1 }).lean(),
  ]);
  res.json({ pieces, boards });
}

export async function buyShopItem(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { itemId, category } = req.body as { itemId?: string; category?: 'pieces' | 'board' };
    if (!itemId || (category !== 'pieces' && category !== 'board')) {
      res.status(400).json({ error: 'Valid itemId and category are required.' });
      return;
    }

    const user = req.user!;
    const Model = category === 'pieces' ? ChessPieceSet : BoardTheme;
    const item = await Model.findOne({ itemId });
    if (!item) {
      res.status(404).json({ error: 'Royal item not found in treasury.' });
      return;
    }

    const ownedList = category === 'pieces' ? user.ownedPieces : user.ownedBoardThemes;
    if (ownedList.includes(item.itemId)) {
      res.status(409).json({ error: 'You already own this royal item.' });
      return;
    }

    if (user.royalCoins < item.price) {
      res.status(400).json({
        error: `Insufficient Royal Coins. You need ${item.price - user.royalCoins} more coins.`,
      });
      return;
    }

    user.royalCoins -= item.price;
    if (category === 'pieces') {
      user.ownedPieces.push(item.itemId);
      user.equippedPieceSet = item.itemId;
    } else {
      user.ownedBoardThemes.push(item.itemId);
      user.equippedBoardTheme = item.itemId;
    }
    await user.save();

    await UserInventory.findOneAndUpdate(
      { userId: user._id, itemId: item.itemId },
      { userId: user._id, itemId: item.itemId, category },
      { upsert: true }
    );

    await Transaction.create({
      userId: user._id,
      type: 'purchase',
      amount: -item.price,
      balanceAfter: user.royalCoins,
      description: `Unlocked ${item.name}`,
      itemId: item.itemId,
    });

    const newlyUnlocked = await checkAndAwardAchievements(user);

    res.json({
      message: `${item.name} unlocked and equipped!`,
      royalCoins: user.royalCoins,
      newlyUnlocked,
      user: (user as any).toPublicProfile(),
    });
  } catch (err) {
    console.error('[Shop] Buy error:', err);
    res.status(500).json({ error: 'Purchase failed. Please try again.' });
  }
}

export async function equipShopItem(req: AuthRequest, res: Response): Promise<void> {
  const { itemId, category } = req.body as { itemId?: string; category?: 'pieces' | 'board' };
  const user = req.user!;

  if (category === 'pieces') {
    if (!itemId || !user.ownedPieces.includes(itemId)) {
      res.status(403).json({ error: 'You must unlock this piece collection first.' });
      return;
    }
    user.equippedPieceSet = itemId;
  } else if (category === 'board') {
    if (!itemId || !user.ownedBoardThemes.includes(itemId)) {
      res.status(403).json({ error: 'You must unlock this board theme first.' });
      return;
    }
    user.equippedBoardTheme = itemId;
  } else {
    res.status(400).json({ error: 'Invalid category.' });
    return;
  }

  await user.save();
  res.json({ user: (user as any).toPublicProfile() });
}

export async function getTransactions(req: AuthRequest, res: Response): Promise<void> {
  const transactions = await Transaction.find({ userId: req.user!._id })
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();
  res.json({ transactions });
}
