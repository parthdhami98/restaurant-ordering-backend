import mongoose from "mongoose";
import { MENU_CATEGORIES } from "./types";

export interface IMenuItem {
  _id?: mongoose.Types.ObjectId;
  name: string;
  category: string;
  price: number;
  description?: string;
  image?: string;
  dietaryTags?: string[];
  preparationTime?: number;
  available: boolean;
  stock: number;
  version: number;
  createdAt?: Date;
  updatedAt?: Date;
}

const menuItemSchema = new mongoose.Schema<IMenuItem>(
  {
    name: { type: String, required: true },
    category: { type: String, required: true, enum: MENU_CATEGORIES },
    price: { type: Number, required: true, min: 0 },
    description: String,
    image: String,
    dietaryTags: [String],
    preparationTime: { type: Number, min: 0 },
    available: { type: Boolean, default: true },
    stock: { type: Number, default: 10, min: 0 },
    version: { type: Number, default: 1 },
  },
  { timestamps: true, collection: "menu_items" }
);

menuItemSchema.index({ category: 1 });

export default mongoose.model<IMenuItem>("MenuItem", menuItemSchema);
