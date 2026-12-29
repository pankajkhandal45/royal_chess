import mongoose, { Schema, Document } from 'mongoose';

export interface IAchievement extends Document {
  achievementId: string;
  name: string;
  description: string;
  icon: string;
  coinReward: number;
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
  category: 'victory' | 'elo' | 'collection' | 'tournament' | 'streak';
}

const AchievementSchema = new Schema<IAchievement>({
  achievementId: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  description: { type: String, required: true },
  icon: { type: String, required: true },
  coinReward: { type: Number, default: 100 },
  rarity: {
    type: String,
    enum: ['common', 'rare', 'epic', 'legendary'],
    default: 'common',
  },
  category: {
    type: String,
    enum: ['victory', 'elo', 'collection', 'tournament', 'streak'],
    default: 'victory',
  },
});

export const Achievement = mongoose.model<IAchievement>('Achievement', AchievementSchema);

export interface IUserInventory extends Document {
  userId: mongoose.Types.ObjectId;
  itemId: string;
  category: 'pieces' | 'board';
  purchasedAt: Date;
}

const UserInventorySchema = new Schema<IUserInventory>({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  itemId: { type: String, required: true },
  category: { type: String, enum: ['pieces', 'board'], required: true },
  purchasedAt: { type: Date, default: Date.now },
});
UserInventorySchema.index({ userId: 1, itemId: 1 }, { unique: true });

export const UserInventory = mongoose.model<IUserInventory>('UserInventory', UserInventorySchema);

export interface IMatchHistory extends Document {
  userId: mongoose.Types.ObjectId;
  gameId: mongoose.Types.ObjectId;
  opponentName: string;
  opponentElo: number;
  playerColor: 'w' | 'b';
  result: 'win' | 'loss' | 'draw';
  eloChange: number;
  coinsEarned: number;
  gameType: string;
  movesCount: number;
  endReason?: string;
  playedAt: Date;
}

const MatchHistorySchema = new Schema<IMatchHistory>({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  gameId: { type: Schema.Types.ObjectId, ref: 'Game', required: true },
  opponentName: { type: String, required: true },
  opponentElo: { type: Number, default: 1200 },
  playerColor: { type: String, enum: ['w', 'b'], required: true },
  result: { type: String, enum: ['win', 'loss', 'draw'], required: true },
  eloChange: { type: Number, default: 0 },
  coinsEarned: { type: Number, default: 0 },
  gameType: { type: String, required: true },
  movesCount: { type: Number, default: 0 },
  endReason: { type: String },
  playedAt: { type: Date, default: Date.now },
});

export const MatchHistory = mongoose.model<IMatchHistory>('MatchHistory', MatchHistorySchema);
