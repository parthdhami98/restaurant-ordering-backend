import mongoose from "mongoose";
import Order, { IOrder } from "../models/Order";
import { OrderStatus } from "../models/types";

export const orderRepository = {
  async create(
    data: { items: IOrder["items"]; totalAmount: number },
    session?: mongoose.mongo.ClientSession
  ): Promise<IOrder> {
    const opts = session ? { session } : {};
    const doc = await Order.create([data], opts);
    const created = Array.isArray(doc) ? doc[0] : doc;
    return created.toObject ? created.toObject() : (created as unknown as IOrder);
  },

  findAll(): Promise<IOrder[]> {
    return Order.find().sort({ createdAt: -1 }).lean<IOrder[]>().exec();
  },

  findById(id: string) {
    return Order.findById(id).lean<IOrder | null>().exec();
  },

  updateStatus(orderId: string, status: OrderStatus): Promise<IOrder | null> {
    return Order.findByIdAndUpdate(orderId, { status }, { new: true })
      .lean<IOrder | null>()
      .exec();
  },
};
