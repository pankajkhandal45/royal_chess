import mongoose, { Schema, Document } from 'mongoose';

export interface IUserSettings {
  sound: boolean;
  music: boolean;
  volume: number;
  language: 'en' | 'hi' | 'sa';
  animations: boolean;
  moveHighlighting: boolean;
  legalMoveIndicators: boolean;
  boardCoordinates: boolean;
  autoQueenPromotion: boolean;
  showCapturedPieces: boolean;
  showMoveHistory: boolean;
  darkMode: boolean;
}

export interface IUser extends Document {
  username: string;
  email: string;
  passwordHash?: string;
  googleId?: string;
  avatar: string;
  bio: string;
  title: string;
  role: 'user' | 'admin';
  elo: number;
  highestElo: number;
  royalCoins: number;
  wins: number;
  losses: number;
  draws: number;
  currentStreak: number;
  bestStreak: number;
  equippedPieceSet: string;
  equippedBoardTheme: string;
  ownedPieces: string[];
  ownedBoardThemes: string[];
  achievements: string[];
  friends: mongoose.Types.ObjectId[];
  settings: IUserSettings;
  lastDailyReward?: Date;
  resetPasswordToken?: string;
  resetPasswordExpires?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const UserSettingsSchema = new Schema<IUserSettings>(
  {
    sound: { type: Boolean, default: true },
    music: { type: Boolean, default: true },
    volume: { type: Number, default: 0.7, min: 0, max: 1 },
    language: { type: String, enum: ['en', 'hi', 'sa'], default: 'en' },
    animations: { type: Boolean, default: true },
    moveHighlighting: { type: Boolean, default: true },
    legalMoveIndicators: { type: Boolean, default: true },
    boardCoordinates: { type: Boolean, default: true },
    autoQueenPromotion: { type: Boolean, default: true },
    showCapturedPieces: { type: Boolean, default: true },
    showMoveHistory: { type: Boolean, default: true },
    darkMode: { type: Boolean, default: true },
  },
  { _id: false }
);

const UserSchema = new Schema<IUser>(
  {
    username: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      minlength: 3,
      maxlength: 24,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: { type: String },
    googleId: { type: String, sparse: true, unique: true },
    avatar: { type: String, default: 'maharaja' },
    bio: { type: String, default: 'Royal strategist of Shatranj.', maxlength: 180 },
    title: { type: String, default: 'Courtier' },
    role: { type: String, enum: ['user', 'admin'], default: 'user' },
    elo: { type: Number, default: 1200, index: true },
    highestElo: { type: Number, default: 1200 },
    royalCoins: { type: Number, default: 1000, min: 0 },
    wins: { type: Number, default: 0 },
    losses: { type: Number, default: 0 },
    draws: { type: Number, default: 0 },
    currentStreak: { type: Number, default: 0 },
    bestStreak: { type: Number, default: 0 },
    equippedPieceSet: { type: String, default: 'royal-gold' },
    equippedBoardTheme: { type: String, default: 'royal-wooden' },
    ownedPieces: { type: [String], default: ['royal-gold'] },
    ownedBoardThemes: { type: [String], default: ['royal-wooden'] },
    achievements: { type: [String], default: [] },
    friends: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    settings: { type: UserSettingsSchema, default: () => ({}) },
    lastDailyReward: { type: Date },
    resetPasswordToken: { type: String },
    resetPasswordExpires: { type: Date },
  },
  { timestamps: true }
);

UserSchema.methods.toPublicProfile = function () {
  return {
    id: this._id.toString(),
    username: this.username,
    email: this.email,
    avatar: this.avatar,
    bio: this.bio,
    title: this.title,
    role: this.role || 'user',
    elo: this.elo,
    highestElo: this.highestElo,
    royalCoins: this.royalCoins,
    wins: this.wins,
    losses: this.losses,
    draws: this.draws,
    totalGames: this.wins + this.losses + this.draws,
    currentStreak: this.currentStreak,
    bestStreak: this.bestStreak,
    equippedPieceSet: this.equippedPieceSet,
    equippedBoardTheme: this.equippedBoardTheme,
    ownedPieces: this.ownedPieces,
    ownedBoardThemes: this.ownedBoardThemes,
    achievements: this.achievements,
    settings: this.settings,
    lastDailyReward: this.lastDailyReward,
    createdAt: this.createdAt,
  };
};

export const User = mongoose.model<IUser>('User', UserSchema);
