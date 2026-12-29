import mongoose, { Schema, Document } from 'mongoose';

export interface ITransaction extends Document {
  userId: mongoose.Types.ObjectId;
  type: 'purchase' | 'victory_reward' | 'daily_reward' | 'achievement_reward' | 'tournament_entry' | 'tournament_prize' | 'draw_reward';
  amount: number;
  balanceAfter: number;
  description: string;
  itemId?: string;
  createdAt: Date;
}

const TransactionSchema = new Schema<ITransaction>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: {
      type: String,
      enum: [
        'purchase',
        'victory_reward',
        'daily_reward',
        'achievement_reward',
        'tournament_entry',
        'tournament_prize',
        'draw_reward',
      ],
      required: true,
    },
    amount: { type: Number, required: true },
    balanceAfter: { type: Number, required: true },
    description: { type: String, required: true },
    itemId: { type: String },
  },
  { timestamps: true }
);

export const Transaction = mongoose.model<ITransaction>('Transaction', TransactionSchema);
