import { Response } from 'express';
import { z } from 'zod';
import { AuthRequest } from '../middleware/auth';
import { User } from '../models/User';
import { Game } from '../models/Game';
import { Tournament } from '../models/Tournament';
import { Transaction } from '../models/Transaction';
import { ChessPieceSet, BoardTheme } from '../models/ShopItem';
import { MatchHistory, UserInventory } from '../models/Achievement';
import { getRankTitle } from '../chess/elo';

export async function getOverview(_req: AuthRequest, res: Response): Promise<void> {
  try {
    const [
      totalUsers,
      totalAdmins,
      totalGames,
      completedGames,
      totalTournaments,
      activeTournaments,
      totalTransactions,
      pieceCount,
      boardCount,
      coinAgg,
      recentGames,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ role: 'admin' }),
      Game.countDocuments(),
      Game.countDocuments({ status: 'completed' }),
      Tournament.countDocuments(),
      Tournament.countDocuments({ status: { $in: ['upcoming', 'active'] } }),
      Transaction.countDocuments(),
      ChessPieceSet.countDocuments(),
      BoardTheme.countDocuments(),
      User.aggregate([{ $group: { _id: null, total: { $sum: '$royalCoins' } } }]),
      Game.find().sort({ createdAt: -1 }).limit(12).lean(),
    ]);

    res.json({
      stats: {
        totalUsers,
        totalAdmins,
        totalGames,
        completedGames,
        totalTournaments,
        activeTournaments,
        totalTransactions,
        shopItemsCount: pieceCount + boardCount,
        totalCoins: coinAgg[0]?.total || 0,
      },
      recentGames,
    });
  } catch (err) {
    console.error('[Admin] Overview error:', err);
    res.status(500).json({ error: 'Unable to load admin overview.' });
  }
}

export async function listUsers(req: AuthRequest, res: Response): Promise<void> {
  const search = String(req.query.search || '').trim();
  const query = search
    ? {
        $or: [
          { username: { $regex: search, $options: 'i' } },
          { email: { $regex: search, $options: 'i' } },
        ],
      }
    : {};

  const users = await User.find(query)
    .sort({ createdAt: -1 })
    .limit(100)
    .select('-passwordHash -resetPasswordToken -resetPasswordExpires')
    .lean();

  res.json({
    users: users.map((u: any) => ({
      ...u,
      id: u._id.toString(),
      totalGames: (u.wins || 0) + (u.losses || 0) + (u.draws || 0),
    })),
  });
}

const updateUserSchema = z.object({
  role: z.enum(['user', 'admin']).optional(),
  elo: z.number().min(100).max(4000).optional(),
  royalCoins: z.number().min(0).max(10000000).optional(),
  coinDelta: z.number().min(-1000000).max(1000000).optional(),
  title: z.string().trim().max(40).optional(),
});

export async function updateUser(req: AuthRequest, res: Response): Promise<void> {
  try {
    const parsed = updateUserSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0].message });
      return;
    }

    const user = await User.findById(req.params.id);
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }

    const { role, elo, royalCoins, coinDelta, title } = parsed.data;

    if (role && role !== user.role) {
      if (user._id.toString() === req.user!._id.toString() && role !== 'admin') {
        res.status(400).json({ error: 'You cannot remove your own admin privileges.' });
        return;
      }
      user.role = role;
    }

    if (typeof elo === 'number') {
      user.elo = Math.round(elo);
      if (user.elo > user.highestElo) user.highestElo = user.elo;
      if (!title) user.title = getRankTitle(user.elo);
    }

    if (title) user.title = title;

    if (typeof coinDelta === 'number' && coinDelta !== 0) {
      const next = Math.max(0, user.royalCoins + Math.round(coinDelta));
      const actualDiff = next - user.royalCoins;
      user.royalCoins = next;
      await Transaction.create({
        userId: user._id,
        type: 'achievement_reward',
        amount: actualDiff,
        balanceAfter: user.royalCoins,
        description: `Admin adjustment by ${req.user!.username}`,
      });
    } else if (typeof royalCoins === 'number') {
      const diff = Math.round(royalCoins) - user.royalCoins;
      user.royalCoins = Math.max(0, Math.round(royalCoins));
      if (diff !== 0) {
        await Transaction.create({
          userId: user._id,
          type: 'achievement_reward',
          amount: diff,
          balanceAfter: user.royalCoins,
          description: `Admin balance set by ${req.user!.username}`,
        });
      }
    }

    await user.save();
    res.json({
      message: `Updated ${user.username}.`,
      user: (user as any).toPublicProfile(),
    });
  } catch (err) {
    console.error('[Admin] Update user error:', err);
    res.status(500).json({ error: 'Failed to update user.' });
  }
}

export async function deleteUser(req: AuthRequest, res: Response): Promise<void> {
  try {
    if (req.params.id === req.user!._id.toString()) {
      res.status(400).json({ error: 'You cannot delete your own admin account.' });
      return;
    }
    const target = await User.findById(req.params.id);
    if (!target) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    await Promise.all([
      Transaction.deleteMany({ userId: target._id }),
      UserInventory.deleteMany({ userId: target._id }),
      MatchHistory.deleteMany({ userId: target._id }),
      User.deleteOne({ _id: target._id }),
    ]);
    res.json({ message: `Deleted account ${target.username}.` });
  } catch (err) {
    console.error('[Admin] Delete user error:', err);
    res.status(500).json({ error: 'Unable to delete user.' });
  }
}

export async function listAllTournaments(_req: AuthRequest, res: Response): Promise<void> {
  const tournaments = await Tournament.find().sort({ createdAt: -1 }).limit(100).lean();
  res.json({ tournaments });
}

export async function deleteTournament(req: AuthRequest, res: Response): Promise<void> {
  const deleted = await Tournament.findByIdAndDelete(req.params.id);
  if (!deleted) {
    res.status(404).json({ error: 'Tournament not found.' });
    return;
  }
  res.json({ message: `Deleted tournament "${deleted.name}".` });
}

export async function listShopItems(_req: AuthRequest, res: Response): Promise<void> {
  const [pieces, boards] = await Promise.all([
    ChessPieceSet.find().sort({ price: 1 }).lean(),
    BoardTheme.find().sort({ price: 1 }).lean(),
  ]);
  res.json({ pieces, boards });
}

const updateShopSchema = z.object({
  category: z.enum(['pieces', 'board']),
  price: z.number().min(0).max(1000000).optional(),
  rarity: z.enum(['common', 'rare', 'epic', 'legendary', 'mythic']).optional(),
});

export async function updateShopItem(req: AuthRequest, res: Response): Promise<void> {
  try {
    const parsed = updateShopSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0].message });
      return;
    }
    const Model = parsed.data.category === 'pieces' ? ChessPieceSet : BoardTheme;
    const item = await Model.findOne({ itemId: req.params.itemId });
    if (!item) {
      res.status(404).json({ error: 'Shop item not found.' });
      return;
    }
    if (typeof parsed.data.price === 'number') item.price = Math.round(parsed.data.price);
    if (parsed.data.rarity) item.rarity = parsed.data.rarity;
    await item.save();
    res.json({ message: `Updated ${item.name}.`, item });
  } catch (err) {
    console.error('[Admin] Update shop error:', err);
    res.status(500).json({ error: 'Unable to update shop item.' });
  }
}
