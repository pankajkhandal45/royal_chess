import mongoose, { Schema, Document } from 'mongoose';

export interface IGamePlayerInfo {
  userId?: mongoose.Types.ObjectId;
  username: string;
  elo: number;
  avatar: string;
  isAI?: boolean;
  aiDifficulty?: string;
}

export interface IGame extends Document {
  roomCode?: string;
  whitePlayer: IGamePlayerInfo;
  blackPlayer: IGamePlayerInfo;
  gameType: 'online' | 'computer' | 'two-player' | 'tournament';
  tournamentId?: mongoose.Types.ObjectId;
  timeControl: {
    minutes: number;
    increment: number;
  };
  currentFen: string;
  pgn: string;
  moveHistory: string[];
  result: '1-0' | '0-1' | '1/2-1/2' | 'ongoing';
  endReason?: string;
  whiteEloChange: number;
  blackEloChange: number;
  whiteCoinsEarned: number;
  blackCoinsEarned: number;
  status: 'waiting' | 'active' | 'completed' | 'aborted';
  startedAt: Date;
  endedAt?: Date;
}

const PlayerInfoSchema = new Schema<IGamePlayerInfo>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User' },
    username: { type: String, required: true },
    elo: { type: Number, default: 1200 },
    avatar: { type: String, default: 'maharaja' },
    isAI: { type: Boolean, default: false },
    aiDifficulty: { type: String },
  },
  { _id: false }
);

const GameSchema = new Schema<IGame>(
  {
    roomCode: { type: String, sparse: true, index: true },
    whitePlayer: { type: PlayerInfoSchema, required: true },
    blackPlayer: { type: PlayerInfoSchema, required: true },
    gameType: {
      type: String,
      enum: ['online', 'computer', 'two-player', 'tournament'],
      required: true,
    },
    tournamentId: { type: Schema.Types.ObjectId, ref: 'Tournament' },
    timeControl: {
      minutes: { type: Number, default: 10 },
      increment: { type: Number, default: 0 },
    },
    currentFen: {
      type: String,
      default: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
    },
    pgn: { type: String, default: '' },
    moveHistory: { type: [String], default: [] },
    result: {
      type: String,
      enum: ['1-0', '0-1', '1/2-1/2', 'ongoing'],
      default: 'ongoing',
    },
    endReason: { type: String },
    whiteEloChange: { type: Number, default: 0 },
    blackEloChange: { type: Number, default: 0 },
    whiteCoinsEarned: { type: Number, default: 0 },
    blackCoinsEarned: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ['waiting', 'active', 'completed', 'aborted'],
      default: 'active',
    },
    startedAt: { type: Date, default: Date.now },
    endedAt: { type: Date },
  },
  { timestamps: true }
);

export const Game = mongoose.model<IGame>('Game', GameSchema);
