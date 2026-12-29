import mongoose, { Schema, Document } from 'mongoose';

export interface IBracketMatch {
  matchId: string;
  round: number;
  player1Id?: mongoose.Types.ObjectId;
  player1Name?: string;
  player2Id?: mongoose.Types.ObjectId;
  player2Name?: string;
  winnerId?: mongoose.Types.ObjectId;
  winnerName?: string;
  result?: '1-0' | '0-1' | '1/2-1/2';
  status: 'pending' | 'active' | 'completed' | 'bye';
  gameId?: mongoose.Types.ObjectId;
}

export interface ITournament extends Document {
  name: string;
  description: string;
  type: 'knockout' | 'round-robin' | 'arena';
  entryFee: number;
  prizePool: number;
  playerLimit: number;
  timeControl: {
    minutes: number;
    increment: number;
  };
  startTime: Date;
  status: 'upcoming' | 'active' | 'completed';
  creatorId: mongoose.Types.ObjectId;
  creatorName: string;
  participants: {
    userId: mongoose.Types.ObjectId;
    username: string;
    avatar: string;
    elo: number;
    score: number;
    wins: number;
    losses: number;
    draws: number;
  }[];
  bracket: IBracketMatch[];
  winnerId?: mongoose.Types.ObjectId;
  winnerName?: string;
  rewards: {
    first: number;
    second: number;
    third: number;
  };
  createdAt: Date;
}

const BracketMatchSchema = new Schema<IBracketMatch>(
  {
    matchId: { type: String, required: true },
    round: { type: Number, required: true },
    player1Id: { type: Schema.Types.ObjectId, ref: 'User' },
    player1Name: { type: String },
    player2Id: { type: Schema.Types.ObjectId, ref: 'User' },
    player2Name: { type: String },
    winnerId: { type: Schema.Types.ObjectId, ref: 'User' },
    winnerName: { type: String },
    result: { type: String, enum: ['1-0', '0-1', '1/2-1/2'] },
    status: {
      type: String,
      enum: ['pending', 'active', 'completed', 'bye'],
      default: 'pending',
    },
    gameId: { type: Schema.Types.ObjectId, ref: 'Game' },
  },
  { _id: false }
);

const TournamentSchema = new Schema<ITournament>(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 },
    description: { type: String, default: 'A royal Indian chess championship.', maxlength: 240 },
    type: {
      type: String,
      enum: ['knockout', 'round-robin', 'arena'],
      default: 'knockout',
    },
    entryFee: { type: Number, default: 100, min: 0 },
    prizePool: { type: Number, default: 800 },
    playerLimit: { type: Number, default: 8, min: 2, max: 64 },
    timeControl: {
      minutes: { type: Number, default: 10 },
      increment: { type: Number, default: 0 },
    },
    startTime: { type: Date, required: true },
    status: {
      type: String,
      enum: ['upcoming', 'active', 'completed'],
      default: 'upcoming',
    },
    creatorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    creatorName: { type: String, required: true },
    participants: [
      {
        userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
        username: { type: String, required: true },
        avatar: { type: String, default: 'maharaja' },
        elo: { type: Number, default: 1200 },
        score: { type: Number, default: 0 },
        wins: { type: Number, default: 0 },
        losses: { type: Number, default: 0 },
        draws: { type: Number, default: 0 },
      },
    ],
    bracket: { type: [BracketMatchSchema], default: [] },
    winnerId: { type: Schema.Types.ObjectId, ref: 'User' },
    winnerName: { type: String },
    rewards: {
      first: { type: Number, default: 500 },
      second: { type: Number, default: 250 },
      third: { type: Number, default: 100 },
    },
  },
  { timestamps: true }
);

export const Tournament = mongoose.model<ITournament>('Tournament', TournamentSchema);

export interface ITournamentParticipant extends Document {
  tournamentId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  joinedAt: Date;
}

const TournamentParticipantSchema = new Schema<ITournamentParticipant>({
  tournamentId: { type: Schema.Types.ObjectId, ref: 'Tournament', required: true, index: true },
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  joinedAt: { type: Date, default: Date.now },
});
TournamentParticipantSchema.index({ tournamentId: 1, userId: 1 }, { unique: true });

export const TournamentParticipant = mongoose.model<ITournamentParticipant>(
  'TournamentParticipant',
  TournamentParticipantSchema
);
