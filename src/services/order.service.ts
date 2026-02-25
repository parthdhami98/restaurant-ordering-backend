import mongoose from "mongoose";
import { menuRepository } from "../repositories/menu.repository";
import { orderRepository } from "../repositories/order.repository";
import { ORDER_STATUSES, ORDER_STATUS_TRANSITIONS, OrderStatus } from "../models/types";
import type { IOrder } from "../models/Order";
import { getIO } from "../sockets";

export async function getOrders(): Promise<IOrder[]> {
  return orderRepository.findAll();
}
import { logger } from "../utils/logger";
import { validationError } from "../utils/validation";

export interface CreateOrderItemInput {
  menuItemId: string;
  quantity: number;
  customizations?: Record<string, unknown>;
}

export interface CreateOrderInput {
  items: CreateOrderItemInput[];
}

/**
 * Create order with atomic stock decrement and price snapshot.
 * Uses a transaction so either all items are reserved and order created, or none.
 * Prices are taken from current menu (stale-data safe): we never trust client price.
 */
export async function createOrder(input: CreateOrderInput): Promise<IOrder> {
  const { items } = input;
  if (!Array.isArray(items) || items.length === 0) {
    throw validationError("items must be a non-empty array");
  }

  for (const it of items) {
    if (!it.menuItemId || typeof it.quantity !== "number" || it.quantity < 1) {
      throw validationError("Each item must have menuItemId and quantity >= 1");
    }
  }

  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    const orderItems: IOrder["items"] = [];
    let totalAmount = 0;

    for (const it of items) {
      const menuItem = await menuRepository.findById(it.menuItemId);
      if (!menuItem) {
        throw validationError(`Menu item not found: ${it.menuItemId}`, 404);
      }

      const updated = await menuRepository.decrementStockIfAvailable(
        it.menuItemId,
        it.quantity,
        session
      );
      if (!updated) {
        throw validationError(
          `Insufficient stock for item: ${menuItem.name} (id: ${it.menuItemId})`,
          400
        );
      }

      const price = menuItem.price ?? 0;
      const lineTotal = price * it.quantity;
      totalAmount += lineTotal;

      orderItems.push({
        menuItemId: menuItem._id!,
        name: menuItem.name,
        quantity: it.quantity,
        priceSnapshot: price,
        customizations: it.customizations,
      });

      logger.info("Stock updated", {
        menuItemId: it.menuItemId,
        quantity: it.quantity,
        remainingStock: updated.stock,
      });
    }

    const order = await orderRepository.create({ items: orderItems, totalAmount }, session);
    await session.commitTransaction();

    logger.info("Order created", { orderId: order._id, totalAmount: order.totalAmount });

    getIO().emit("order_created", order);
    return order;
  } catch (err) {
    await session.abortTransaction();
    throw err;
  } finally {
    session.endSession();
  }
}

/**
 * Update order status with valid transition check.
 * PENDING → PREPARING → READY → COMPLETED
 */
export async function updateOrderStatus(orderId: string, newStatus: string): Promise<IOrder | null> {
  if (!ORDER_STATUSES.includes(newStatus)) {
    throw validationError(`Invalid status: ${newStatus}. Must be one of: ${ORDER_STATUSES.join(", ")}`);
  }

  const order = await orderRepository.findById(orderId);
  if (!order) {
    throw validationError("Order not found", 404);
  }

  const current = order.status as OrderStatus;
  if (current === newStatus) {
    return order as IOrder;
  }
  const allowed = ORDER_STATUS_TRANSITIONS[current];
  if (!allowed || !allowed.includes(newStatus as OrderStatus)) {
    throw validationError(
      `Invalid status transition: ${current} → ${newStatus}. Allowed: ${allowed?.join(", ") ?? "none"}`,
      400
    );
  }

  const updated = await orderRepository.updateStatus(orderId, newStatus as OrderStatus);
  if (!updated) {
    throw validationError("Failed to update order status", 500);
  }
  logger.info("Order status changed", { orderId, from: current, to: newStatus });
  getIO().emit("order_status_updated", updated);
  getIO().to(String(updated._id)).emit("order_status_updated", updated);
  return updated;
}
