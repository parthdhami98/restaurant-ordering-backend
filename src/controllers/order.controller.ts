import { Request, Response } from "express";
import { createOrder, updateOrderStatus, getOrders } from "../services/order.service";

export async function getOrdersList(_req: Request, res: Response): Promise<void> {
  const orders = await getOrders();
  res.json(orders);
}

export async function postOrder(req: Request, res: Response): Promise<void> {
  const order = await createOrder(req.body);
  res.status(201).json(order);
}

export async function patchOrderStatus(req: Request, res: Response): Promise<void> {
  const id = typeof req.params.id === "string" ? req.params.id : req.params.id?.[0] ?? "";
  const status = typeof req.body?.status === "string" ? req.body.status : "";
  const order = await updateOrderStatus(id, status);
  res.json(order);
}
