import { User, IUser } from '../models/User';
import { Achievement } from '../models/Achievement';
import { Transaction } from '../models/Transaction';

export async function checkAndAwardAchievements(
  user: IUser,
  extra?: { joinedTournament?: boolean; wonTournament?: boolean }
): Promise<{ achievementId: string; name: string; coinReward: number }[]> {
  const candidates: string[] = [];

  if (user.wins >= 1) candidates.push('first-victory');
  if (user.wins >= 5) candidates.push('five-wins');
  if (user.wins >= 20) candidates.push('twenty-wins');
  if (user.bestStreak >= 3) candidates.push('streak-three');
  if (user.bestStreak >= 5) candidates.push('streak-five');
  if (user.highestElo >= 1300) candidates.push('elo-1300');
  if (user.highestElo >= 1500) candidates.push('elo-1500');
  if (user.highestElo >= 1800) candidates.push('elo-1800');

  const ownedTotal = user.ownedPieces.length + user.ownedBoardThemes.length;
  if (ownedTotal >= 3) candidates.push('collector-2');
  if (ownedTotal >= 5) candidates.push('collector-5');

  if (extra?.joinedTournament) candidates.push('tournament-join');
  if (extra?.wonTournament) candidates.push('tournament-win');

  const freshIds = candidates.filter((id) => !user.achievements.includes(id));
  if (freshIds.length === 0) return [];

  const docs = await Achievement.find({ achievementId: { $in: freshIds } });
  const unlocked: { achievementId: string; name: string; coinReward: number }[] = [];

  for (const ach of docs) {
    user.achievements.push(ach.achievementId);
    user.royalCoins += ach.coinReward;
    await Transaction.create({
      userId: user._id,
      type: 'achievement_reward',
      amount: ach.coinReward,
      balanceAfter: user.royalCoins,
      description: `Achievement Unlocked: ${ach.name}`,
    });
    unlocked.push({
      achievementId: ach.achievementId,
      name: ach.name,
      coinReward: ach.coinReward,
    });
  }

  if (unlocked.length > 0) {
    await user.save();
  }
  return unlocked;
}

export async function refreshUserTitleAndStats(userId: string) {
  return User.findById(userId);
}
