import { menuRepository } from "../repositories/menu.repository";
import type { IMenuItem } from "../models/MenuItem";

export const menuService = {
  async getMenu(): Promise<IMenuItem[]> {
    return menuRepository.findAll();
  },

  /**
   * Returns current prices for given menu item IDs.
   * Use before checkout to detect stale cart data (prices changed since cart was built).
   */
  async getCurrentPrices(
    ids: string[]
  ): Promise<{ id: string; price: number }[]> {
    const rows = await menuRepository.findPricesByIds(ids);
    return rows.map((r) => ({ id: String(r._id), price: r.price }));
  },
};
