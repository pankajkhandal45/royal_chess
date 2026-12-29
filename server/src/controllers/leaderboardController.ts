import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { User } from '../models/User';
import { MatchHistory } from '../models/Achievement';

export async function getLeaderboard(req: AuthRequest, res: Response): Promise<void> {
  try {
    const tab = String(req.query.tab || 'global').toLowerCase();

    if (tab === 'friends') {
      if (!req.user) {
        res.json({ players: [], tab });
        return;
      }
      const friendIds = [...req.user.friends, req.user._id];
      const users = await User.find({ _id: { $in: friendIds } })
        .sort({ elo: -1 })
        .limit(50)
        .select('username avatar elo wins losses draws title')
        .lean();
      res.json({
        tab,
        players: users.map((u, idx) => {
          const total = u.wins + u.losses + u.draws;
          return {
            rank: idx + 1,
            id: u._id.toString(),
            username: u.username,
            avatar: u.avatar,
            title: u.title,
            elo: u.elo,
            wins: u.wins,
            losses: u.losses,
            draws: u.draws,
            winRate: total > 0 ? Math.round((u.wins / total) * 100) : 0,
          };
        }),
      });
      return;
    }

    if (tab === 'weekly' || tab === 'monthly') {
      const days = tab === 'weekly' ? 7 : 30;
      const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
      const agg = await MatchHistory.aggregate([
        { $match: { playedAt: { $gte: since } } },
        {
          $group: {
            _id: '$userId',
            wins: { $sum: { $cond: [{ $eq: ['$result', 'win'] }, 1, 0] } },
            losses: { $sum: { $cond: [{ $eq: ['$result', 'loss'] }, 1, 0] } },
            draws: { $sum: { $cond: [{ $eq: ['$result', 'draw'] }, 1, 0] } },
          },
        },
        { $sort: { wins: -1 } },
        { $limit: 50 },
      ]);

      const userIds = agg.map((a) => a._id);
      const users = await User.find({ _id: { $in: userIds } })
        .select('username avatar elo title')
        .lean();
      const map = new Map(users.map((u) => [u._id.toString(), u]));

      const players = agg
        .map((row, idx) => {
          const u = map.get(row._id.toString());
          if (!u) return null;
          const total = row.wins + row.losses + row.draws;
          return {
            rank: idx + 1,
            id: u._id.toString(),
            username: u.username,
            avatar: u.avatar,
            title: u.title,
            elo: u.elo,
            wins: row.wins,
            losses: row.losses,
            draws: row.draws,
            winRate: total > 0 ? Math.round((row.wins / total) * 100) : 0,
          };
        })
        .filter(Boolean);

      res.json({ tab, players });
      return;
    }

    // global / all-time
    const users = await User.find()
      .sort({ elo: -1, wins: -1 })
      .limit(50)
      .select('username avatar elo wins losses draws title')
      .lean();

    res.json({
      tab,
      players: users.map((u, idx) => {
        const total = u.wins + u.losses + u.draws;
        return {
          rank: idx + 1,
          id: u._id.toString(),
          username: u.username,
          avatar: u.avatar,
          title: u.title,
          elo: u.elo,
          wins: u.wins,
          losses: u.losses,
          draws: u.draws,
          winRate: total > 0 ? Math.round((u.wins / total) * 100) : 0,
        };
      }),
    });
  } catch (err) {
    console.error('[Leaderboard] Error:', err);
    res.status(500).json({ error: 'Unable to load leaderboard.' });
  }
}
