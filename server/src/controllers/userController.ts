import { Response } from 'express';
import { z } from 'zod';
import { AuthRequest } from '../middleware/auth';
import { User } from '../models/User';
import { Achievement, MatchHistory } from '../models/Achievement';
import { Transaction } from '../models/Transaction';

const updateProfileSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3)
    .max(24)
    .regex(/^[a-zA-Z0-9_]+$/)
    .optional(),
  avatar: z.string().trim().max(40).optional(),
  bio: z.string().trim().max(180).optional(),
});

const updateSettingsSchema = z.object({
  sound: z.boolean().optional(),
  music: z.boolean().optional(),
  volume: z.number().min(0).max(1).optional(),
  language: z.enum(['en', 'hi', 'sa']).optional(),
  animations: z.boolean().optional(),
  moveHighlighting: z.boolean().optional(),
  legalMoveIndicators: z.boolean().optional(),
  boardCoordinates: z.boolean().optional(),
  autoQueenPromotion: z.boolean().optional(),
  showCapturedPieces: z.boolean().optional(),
  showMoveHistory: z.boolean().optional(),
  darkMode: z.boolean().optional(),
});

export async function getProfile(req: AuthRequest, res: Response): Promise<void> {
  const user = req.user!;
  const recentMatches = await MatchHistory.find({ userId: user._id })
    .sort({ playedAt: -1 })
    .limit(15)
    .lean();
  const achievements = await Achievement.find().lean();
  const rankAbove = await User.countDocuments({ elo: { $gt: user.elo } });

  res.json({
    user: (user as any).toPublicProfile(),
    globalRank: rankAbove + 1,
    recentMatches,
    achievements: achievements.map((a) => ({
      ...a,
      unlocked: user.achievements.includes(a.achievementId),
    })),
  });
}

export async function updateProfile(req: AuthRequest, res: Response): Promise<void> {
  try {
    const parsed = updateProfileSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0].message });
      return;
    }

    const user = req.user!;
    if (parsed.data.username && parsed.data.username !== user.username) {
      const taken = await User.findOne({
        username: { $regex: new RegExp(`^${parsed.data.username}$`, 'i') },
        _id: { $ne: user._id },
      });
      if (taken) {
        res.status(409).json({ error: 'Username is already taken.' });
        return;
      }
      user.username = parsed.data.username;
    }
    if (parsed.data.avatar !== undefined) user.avatar = parsed.data.avatar;
    if (parsed.data.bio !== undefined) user.bio = parsed.data.bio;

    await user.save();
    res.json({ user: (user as any).toPublicProfile() });
  } catch (err) {
    console.error('[User] Update profile error:', err);
    res.status(500).json({ error: 'Failed to update profile.' });
  }
}

export async function updateSettings(req: AuthRequest, res: Response): Promise<void> {
  try {
    const parsed = updateSettingsSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0].message });
      return;
    }
    const user = req.user!;
    user.settings = { ...user.settings, ...parsed.data } as any;
    user.markModified('settings');
    await user.save();
    res.json({ settings: user.settings, user: (user as any).toPublicProfile() });
  } catch (err) {
    console.error('[User] Update settings error:', err);
    res.status(500).json({ error: 'Failed to save settings.' });
  }
}

export async function claimDailyReward(req: AuthRequest, res: Response): Promise<void> {
  try {
    const user = req.user!;
    const now = new Date();
    if (user.lastDailyReward) {
      const diffMs = now.getTime() - user.lastDailyReward.getTime();
      const cooldownMs = 24 * 60 * 60 * 1000;
      if (diffMs < cooldownMs) {
        const remainingHrs = Math.ceil((cooldownMs - diffMs) / (1000 * 60 * 60));
        res.status(429).json({
          error: `Next daily royal reward available in ${remainingHrs} hour(s).`,
        });
        return;
      }
    }

    const reward = 200;
    user.royalCoins += reward;
    user.lastDailyReward = now;
    await user.save();

    await Transaction.create({
      userId: user._id,
      type: 'daily_reward',
      amount: reward,
      balanceAfter: user.royalCoins,
      description: 'Daily Royal Treasury Tribute',
    });

    res.json({
      reward,
      royalCoins: user.royalCoins,
      user: (user as any).toPublicProfile(),
    });
  } catch (err) {
    console.error('[User] Daily reward error:', err);
    res.status(500).json({ error: 'Failed to claim daily reward.' });
  }
}

export async function getAchievements(req: AuthRequest, res: Response): Promise<void> {
  const user = req.user!;
  const all = await Achievement.find().lean();
  res.json({
    achievements: all.map((a) => ({
      ...a,
      unlocked: user.achievements.includes(a.achievementId),
    })),
  });
}

export async function addFriend(req: AuthRequest, res: Response): Promise<void> {
  const username = String(req.body?.username || '').trim();
  if (!username) {
    res.status(400).json({ error: 'Username is required.' });
    return;
  }
  const friend = await User.findOne({ username: { $regex: new RegExp(`^${username}$`, 'i') } });
  if (!friend) {
    res.status(404).json({ error: 'Player not found.' });
    return;
  }
  if (friend._id.equals(req.user!._id)) {
    res.status(400).json({ error: 'You cannot add yourself.' });
    return;
  }
  const user = req.user!;
  if (!user.friends.some((id) => id.equals(friend._id))) {
    user.friends.push(friend._id as any);
    await user.save();
  }
  res.json({ message: `Added ${friend.username} to your Royal Circle.` });
}
