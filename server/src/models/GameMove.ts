import mongoose, { Schema, Document } from 'mongoose';

export interface IGameMove extends Document {
  gameId: mongoose.Types.ObjectId;
  moveNumber: number;
  color: 'w' | 'b';
  san: string;
  uci: string;
  fenAfter: string;
  playedAt: Date;
}

const GameMoveSchema = new Schema<IGameMove>({
  gameId: { type: Schema.Types.ObjectId, ref: 'Game', required: true, index: true },
  moveNumber: { type: Number, required: true },
  color: { type: String, enum: ['w', 'b'], required: true },
  san: { type: String, required: true },
  uci: { type: String, required: true },
  fenAfter: { type: String, required: true },
  playedAt: { type: Date, default: Date.now },
});

export const GameMove = mongoose.model<IGameMove>('GameMove', GameMoveSchema);
