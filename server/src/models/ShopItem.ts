import mongoose, { Schema, Document } from 'mongoose';

export interface IShopItem extends Document {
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

const ShopItemSchema = new Schema<IShopItem>(
  {
    itemId: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true },
    description: { type: String, required: true },
    category: { type: String, enum: ['pieces', 'board'], required: true },
    price: { type: Number, required: true, min: 0 },
    rarity: {
      type: String,
      enum: ['common', 'rare', 'epic', 'legendary', 'mythic'],
      default: 'common',
    },
    previewColors: {
      primary: String,
      secondary: String,
      accent: String,
      highlight: String,
    },
    assetPath: { type: String, default: '' },
    isDefault: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const ChessPieceSet = mongoose.model<IShopItem>('ChessPiece', ShopItemSchema, 'chess_pieces');
export const BoardTheme = mongoose.model<IShopItem>('BoardTheme', ShopItemSchema, 'board_themes');
