export function calculateEloChange(
  playerElo: number,
  opponentElo: number,
  score: 1 | 0.5 | 0,
  kFactor = 28
): number {
  const expected = 1 / (1 + Math.pow(10, (opponentElo - playerElo) / 400));
  return Math.round(kFactor * (score - expected));
}

export function getRankTitle(elo: number): string {
  if (elo >= 2200) return 'Chakravartin';
  if (elo >= 1900) return 'Grand Vizier';
  if (elo >= 1650) return 'Maharaja';
  if (elo >= 1450) return 'Senapati';
  if (elo >= 1300) return 'Royal Scholar';
  if (elo >= 1150) return 'Courtier';
  return 'Apprentice';
}

export const AI_DIFFICULTY_ELO: Record<string, number> = {
  beginner: 700,
  easy: 950,
  medium: 1200,
  hard: 1450,
  expert: 1700,
  grandmaster: 2050,
};

export function calculateCoinReward(
  result: 'win' | 'loss' | 'draw',
  gameType: 'online' | 'computer' | 'two-player' | 'tournament',
  aiDifficulty?: string
): number {
  if (result === 'loss') return gameType === 'online' ? 15 : 5;
  if (result === 'draw') return gameType === 'online' ? 40 : 20;
  if (gameType === 'tournament') return 200;
  if (gameType === 'online') return 100;
  if (gameType === 'two-player') return 35;
  switch (aiDifficulty) {
    case 'beginner':
      return 40;
    case 'easy':
      return 55;
    case 'medium':
      return 75;
    case 'hard':
      return 110;
    case 'expert':
      return 150;
    case 'grandmaster':
      return 220;
    default:
      return 60;
  }
}
