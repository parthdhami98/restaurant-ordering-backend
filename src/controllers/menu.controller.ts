import { Request, Response } from "express";
import { menuService } from "../services/menu.service";

export async function getMenu(_req: Request, res: Response): Promise<void> {
  const menu = await menuService.getMenu();
  res.json(menu);
}

export async function getCurrentPrices(req: Request, res: Response): Promise<void> {
  const ids = Array.isArray(req.body?.ids) ? req.body.ids : [];
  if (ids.length === 0) {
    res.json([]);
    return;
  }
  const validIds = ids.filter((id: unknown) => typeof id === "string" && id);
  const prices = await menuService.getCurrentPrices(validIds);
  res.json(prices);
}
