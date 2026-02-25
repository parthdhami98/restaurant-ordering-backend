/**
 * Shared enums and types for models.
 */

import mongoose from "mongoose";

export enum MenuCategory {
  MAIN_COURSE = "Main Course",
  APPETIZERS = "Appetizers",
  DESSERTS = "Desserts",
  BEVERAGES = "Beverages",
}

export const MENU_CATEGORIES = Object.values(MenuCategory) as string[];

export enum OrderStatus {
  PENDING = "PENDING",
  PREPARING = "PREPARING",
  READY = "READY",
  COMPLETED = "COMPLETED",
}

export const ORDER_STATUSES = Object.values(OrderStatus) as string[];

/** Valid status transitions: from -> allowed to */
export const ORDER_STATUS_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  [OrderStatus.PENDING]: [OrderStatus.PREPARING],
  [OrderStatus.PREPARING]: [OrderStatus.READY],
  [OrderStatus.READY]: [OrderStatus.COMPLETED],
  [OrderStatus.COMPLETED]: [],
};

export interface IOrderItem {
  menuItemId: mongoose.Types.ObjectId;
  name: string;
  quantity: number;
  priceSnapshot: number;
  customizations?: Record<string, unknown>;
}
