import mongoose from "mongoose";
import { OrderStatus, ORDER_STATUSES } from "./types";
import type { IOrderItem } from "./types";

export type { IOrderItem };

export interface IOrder {
  _id?: mongoose.Types.ObjectId;
  items: IOrderItem[];
  totalAmount: number;
  status: OrderStatus;
  createdAt?: Date;
  updatedAt?: Date;
}

const orderItemSchema = new mongoose.Schema<IOrderItem>(
  {
    menuItemId: { type: mongoose.Schema.Types.ObjectId, ref: "MenuItem", required: true },
    name: { type: String, required: true },
    quantity: { type: Number, required: true, min: 1 },
    priceSnapshot: { type: Number, required: true, min: 0 },
    customizations: { type: mongoose.Schema.Types.Mixed },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema<IOrder>(
  {
    items: { type: [orderItemSchema], required: true, validate: (v: unknown[]) => Array.isArray(v) && v.length > 0 },
    totalAmount: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: ORDER_STATUSES,
      default: OrderStatus.PENDING,
    },
  },
  { timestamps: true }
);

orderSchema.index({ status: 1 });

export default mongoose.model<IOrder>("Order", orderSchema);
