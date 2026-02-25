import type { Express } from "express";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import request from "supertest";
import MenuItem from "../../models/MenuItem";
import { MenuCategory } from "../../models/types";

describe("Menu API", () => {
  let mongoServer: MongoMemoryServer;
  let app: Express;

  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    const uri = mongoServer.getUri();
    await mongoose.connect(uri);
    const { default: expressApp } = await import("../../app");
    app = expressApp;
  });

  afterAll(async () => {
    await mongoose.disconnect();
    await mongoServer.stop();
  });

  beforeEach(async () => {
    await MenuItem.deleteMany({});
  });

  describe("GET /menu", () => {
    it("returns 200 and empty array when no menu items exist", async () => {
      const res = await request(app).get("/menu");
      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body).toHaveLength(0);
    });

    it("returns 404 for unknown route", async () => {
      const res = await request(app).get("/unknown-route");
      expect(res.status).toBe(404);
      expect(res.body).toEqual({ success: false, message: "Not found" });
    });

    it("returns 200 and all menu items when items exist", async () => {
      await MenuItem.create([
        { name: "Pizza", category: MenuCategory.MAIN_COURSE, price: 299, stock: 10 },
        { name: "Fries", category: MenuCategory.APPETIZERS, price: 99, stock: 20 },
      ]);
      const res = await request(app).get("/menu");
      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(2);
      expect(res.body.map((i: { name: string }) => i.name).sort()).toEqual(["Fries", "Pizza"]);
      res.body.forEach((item: Record<string, unknown>) => {
        expect(item).toHaveProperty("_id");
        expect(item).toHaveProperty("name");
        expect(item).toHaveProperty("category");
        expect(item).toHaveProperty("price");
        expect(item).toHaveProperty("stock");
      });
    });
  });

  describe("POST /menu/prices (stale-data check)", () => {
    it("returns empty array when ids empty or missing", async () => {
      const res = await request(app).post("/menu/prices").send({});
      expect(res.status).toBe(200);
      expect(res.body).toEqual([]);
    });

    it("returns current prices for given menu item ids", async () => {
      const a = await MenuItem.create({
        name: "A",
        category: MenuCategory.MAIN_COURSE,
        price: 100,
        stock: 5,
      });
      const b = await MenuItem.create({
        name: "B",
        category: MenuCategory.APPETIZERS,
        price: 200,
        stock: 10,
      });
      const res = await request(app)
        .post("/menu/prices")
        .send({ ids: [String(a._id), String(b._id)] });
      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(2);
      const byId = Object.fromEntries(res.body.map((r: { id: string; price: number }) => [r.id, r.price]));
      expect(byId[String(a._id)]).toBe(100);
      expect(byId[String(b._id)]).toBe(200);
    });
  });
});
