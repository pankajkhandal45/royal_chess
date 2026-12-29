export type Language = 'en' | 'hi' | 'sa';

export interface UserSettings {
  sound: boolean;
  music: boolean;
  volume: number;
  language: Language;
  animations: boolean;
  moveHighlighting: boolean;
  legalMoveIndicators: boolean;
  boardCoordinates: boolean;
  autoQueenPromotion: boolean;
  showCapturedPieces: boolean;
  showMoveHistory: boolean;
  darkMode: boolean;
}

export interface UserProfile {
  id: string;
  username: string;
  email: string;
  avatar: string;
  bio: string;
  title: string;
  role?: 'user' | 'admin';
  elo: number;
  highestElo: number;
  royalCoins: number;
  wins: number;
  losses: number;
  draws: number;
  totalGames: number;
  currentStreak: number;
  bestStreak: number;
  equippedPieceSet: string;
  equippedBoardTheme: string;
  ownedPieces: string[];
  ownedBoardThemes: string[];
  achievements: string[];
  settings: UserSettings;
  lastDailyReward?: string;
  createdAt?: string;
}

export interface ShopItem {
  itemId: string;
  name: string;
  description: string;
  category: 'pieces' | 'board';
  price: number;
  rarity: 'common' | 'rare' | 'epic' | 'legendary' | 'mythic';
  previewColors: {
    primary: string;
    secondary: string;
    accent: string;
    highlight: string;
  };
  assetPath: string;
  isDefault: boolean;
}

export interface AchievementItem {
  achievementId: string;
  name: string;
  description: string;
  icon: string;
  coinReward: number;
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
  category: string;
  unlocked?: boolean;
}

export interface MatchRecord {
  _id: string;
  gameId: string;
  opponentName: string;
  opponentElo: number;
  playerColor: 'w' | 'b';
  result: 'win' | 'loss' | 'draw';
  eloChange: number;
  coinsEarned: number;
  gameType: string;
  movesCount: number;
  endReason?: string;
  playedAt: string;
}

export interface LeaderboardEntry {
  rank: number;
  id: string;
  username: string;
  avatar: string;
  title: string;
  elo: number;
  wins: number;
  losses: number;
  draws: number;
  winRate: number;
}

export interface TournamentMatch {
  matchId: string;
  round: number;
  player1Id?: string;
  player1Name?: string;
  player2Id?: string;
  player2Name?: string;
  winnerId?: string;
  winnerName?: string;
  result?: '1-0' | '0-1' | '1/2-1/2';
  status: 'pending' | 'active' | 'completed' | 'bye';
}

export interface TournamentItem {
  _id: string;
  name: string;
  description: string;
  type: 'knockout' | 'round-robin' | 'arena';
  entryFee: number;
  prizePool: number;
  playerLimit: number;
  timeControl: { minutes: number; increment: number };
  startTime: string;
  status: 'upcoming' | 'active' | 'completed';
  creatorId: string;
  creatorName: string;
  participants: {
    userId: string;
    username: string;
    avatar: string;
    elo: number;
    score: number;
    wins: number;
    losses: number;
    draws: number;
  }[];
  bracket: TournamentMatch[];
  winnerName?: string;
  rewards: { first: number; second: number; third: number };
}

export type AIDifficulty =
  | 'beginner'
  | 'easy'
  | 'medium'
  | 'hard'
  | 'expert'
  | 'grandmaster';

export const DEFAULT_SETTINGS: UserSettings = {
  sound: true,
  music: false,
  volume: 0.7,
  language: 'en',
  animations: true,
  moveHighlighting: true,
  legalMoveIndicators: true,
  boardCoordinates: true,
  autoQueenPromotion: true,
  showCapturedPieces: true,
  showMoveHistory: true,
  darkMode: true,
};
