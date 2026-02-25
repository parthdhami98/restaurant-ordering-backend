import { Request, Response } from "express";

/** Session shape with cart (express-session SessionData augmentation may not load in all ts setups) */
interface SessionWithCart {
  cart?: { menuItemId: string; quantity: number; customizations?: Record<string, unknown> }[];
}

function getSessionCart(req: Request): SessionWithCart["cart"] {
  return (req.session as unknown as SessionWithCart)?.cart;
}

function setSessionCart(req: Request, items: SessionWithCart["cart"]): void {
  (req.session as unknown as SessionWithCart).cart = items ?? [];
}

export async function getCart(req: Request, res: Response): Promise<void> {
  const cart = getSessionCart(req) ?? [];
  res.json({ items: cart });
}

export async function putCart(req: Request, res: Response): Promise<void> {
  const { items } = req.body;
  if (!Array.isArray(items)) {
    res.status(400).json({ success: false, message: "items must be an array" });
    return;
  }
  const valid = items.every(
    (it: unknown) =>
      it &&
      typeof it === "object" &&
      "menuItemId" in it &&
      "quantity" in it &&
      typeof (it as { quantity: unknown }).quantity === "number" &&
      (it as { quantity: number }).quantity >= 0
  );
  if (!valid) {
    res.status(400).json({
      success: false,
      message: "Each item must have menuItemId and quantity (number >= 0)",
    });
    return;
  }
  if (!req.session) {
    res.status(500).json({ success: false, message: "Session not available" });
    return;
  }
  const saved = items.filter((it: { quantity: number }) => it.quantity > 0);
  setSessionCart(req, saved);
  res.json({ items: saved });
}
