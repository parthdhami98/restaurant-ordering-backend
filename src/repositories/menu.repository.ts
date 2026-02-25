import mongoose from "mongoose";
import MenuItem, { IMenuItem } from "../models/MenuItem";

export const menuRepository = {
  findAll(): Promise<IMenuItem[]> {
    return MenuItem.find().lean<IMenuItem[]>().exec();
  },

  findById(id: string) {
    return MenuItem.findById(id).lean<IMenuItem | null>().exec();
  },

  findPricesByIds(ids: string[]): Promise<{ _id: mongoose.Types.ObjectId; price: number }[]> {
    if (ids.length === 0) return Promise.resolve([]);
    return MenuItem.find({ _id: { $in: ids } })
      .select("_id price")
      .lean()
      .exec() as Promise<{ _id: mongoose.Types.ObjectId; price: number }[]>;
  },

  /**
   * Atomic decrement stock only if current stock >= quantity.
   * Returns the updated document or null if insufficient stock.
   */
  decrementStockIfAvailable(
    menuItemId: string,
    quantity: number,
    session?: mongoose.mongo.ClientSession
  ) {
    return MenuItem.findOneAndUpdate(
      { _id: menuItemId, stock: { $gte: quantity } },
      { $inc: { stock: -quantity } },
      { new: true, session }
    )
      .lean<IMenuItem | null>()
      .exec();
  },
};
