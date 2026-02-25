import type { Express } from "express";
import mongoose from "mongoose";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import request from "supertest";
import MenuItem from "../../models/MenuItem";
import Order from "../../models/Order";
import { MenuCategory } from "../../models/types";

jest.mock("../../sockets", () => ({
  getIO: () => ({
    emit: jest.fn(),
    to: () => ({ emit: jest.fn() }),
  }),
}));

describe("Orders API", () => {
  let mongoReplSet: MongoMemoryReplSet;
  let app: Express;
  let menuItemId: string;

  beforeAll(async () => {
    mongoReplSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
    const uri = mongoReplSet.getUri();
    await mongoose.connect(uri);
    const { default: expressApp } = await import("../../app");
    app = expressApp;
  });

  afterAll(async () => {
    await mongoose.disconnect();
    await mongoReplSet.stop();
  });

  beforeEach(async () => {
    await Order.deleteMany({});
    await MenuItem.deleteMany({});
    const item = await MenuItem.create({
      name: "Test Pizza",
      category: MenuCategory.MAIN_COURSE,
      price: 299,
      stock: 10,
    });
    menuItemId = String(item._id);
  });

  describe("GET /orders", () => {
    it("returns 200 and empty array when no orders exist", async () => {
      const res = await request(app).get("/orders");
      expect(res.status).toBe(200);
      expect(res.body).toEqual([]);
    });

    it("returns 200 and all orders newest first", async () => {
      await Order.create({
        items: [
          { menuItemId: new mongoose.Types.ObjectId(), name: "A", quantity: 1, priceSnapshot: 100 },
        ],
        totalAmount: 100,
        status: "PENDING",
      });
      await Order.create({
        items: [
          { menuItemId: new mongoose.Types.ObjectId(), name: "B", quantity: 1, priceSnapshot: 200 },
        ],
        totalAmount: 200,
        status: "PENDING",
      });
      const res = await request(app).get("/orders");
      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(2);
      expect(res.body[0].totalAmount).toBe(200);
      expect(res.body[1].totalAmount).toBe(100);
    });
  });

  describe("POST /orders", () => {
    it("returns 201 and creates order with price snapshot and decrements stock", async () => {
      const res = await request(app)
        .post("/orders")
        .send({ items: [{ menuItemId, quantity: 2 }] });
      expect(res.status).toBe(201);
      expect(res.body).toHaveProperty("_id");
      expect(res.body.status).toBe("PENDING");
      expect(res.body.totalAmount).toBe(299 * 2);
      expect(res.body.items).toHaveLength(1);
      expect(res.body.items[0]).toMatchObject({
        name: "Test Pizza",
        quantity: 2,
        priceSnapshot: 299,
      });
      const menu = await MenuItem.findById(menuItemId);
      expect(menu?.stock).toBe(8);
    });

    it("returns 400 when items is empty", async () => {
      const res = await request(app).post("/orders").send({ items: [] });
      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toMatch(/items must be a non-empty array/i);
    });

    it("returns 400 when items is not an array", async () => {
      const res = await request(app).post("/orders").send({ items: "invalid" });
      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it("returns 400 when quantity is less than 1", async () => {
      const res = await request(app)
        .post("/orders")
        .send({ items: [{ menuItemId, quantity: 0 }] });
      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it("returns 404 when menu item does not exist", async () => {
      const fakeId = new mongoose.Types.ObjectId();
      const res = await request(app)
        .post("/orders")
        .send({ items: [{ menuItemId: String(fakeId), quantity: 1 }] });
      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toMatch(/not found/i);
    });

    it("returns 400 when quantity exceeds stock", async () => {
      const res = await request(app)
        .post("/orders")
        .send({ items: [{ menuItemId, quantity: 20 }] });
      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toMatch(/Insufficient stock/i);
      const menu = await MenuItem.findById(menuItemId);
      expect(menu?.stock).toBe(10);
    });

    it("returns 400 when one of multiple items has insufficient stock", async () => {
      const item2 = await MenuItem.create({
        name: "Low Stock",
        category: MenuCategory.APPETIZERS,
        price: 50,
        stock: 1,
      });
      const res = await request(app).post("/orders").send({
        items: [
          { menuItemId, quantity: 2 },
          { menuItemId: String(item2._id), quantity: 5 },
        ],
      });
      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(/Insufficient stock/i);
      const menu1 = await MenuItem.findById(menuItemId);
      const menu2 = await MenuItem.findById(item2._id);
      expect(menu1?.stock).toBe(10);
      expect(menu2?.stock).toBe(1);
    });

    it("concurrent orders for same item: no over-sell (stock never goes negative)", async () => {
      await MenuItem.deleteMany({});
      const limited = await MenuItem.create({
        name: "Limited Item",
        category: MenuCategory.MAIN_COURSE,
        price: 100,
        stock: 3,
      });
      const limitedId = String(limited._id);
      const concurrentRequests = Array(5)
        .fill(null)
        .map(() =>
          request(app).post("/orders").send({ items: [{ menuItemId: limitedId, quantity: 1 }] })
        );
      const results = await Promise.all(concurrentRequests);
      const succeeded = results.filter((r) => r.status === 201);
      const failedInsufficientStock = results.filter(
        (r) => r.status === 400 && /Insufficient stock/i.test(r.body?.message)
      );
      const failedOther = results.filter((r) => r.status !== 201 && r.status !== 400);
      expect(succeeded.length + failedInsufficientStock.length + failedOther.length).toBe(5);
      expect(succeeded.length).toBeLessThanOrEqual(3);
      expect(succeeded.length + failedOther.length).toBeGreaterThanOrEqual(2);
      const menu = await MenuItem.findById(limitedId);
      expect(menu?.stock).toBeGreaterThanOrEqual(0);
      const orders = await Order.find({});
      expect(orders.length).toBe(succeeded.length);
      expect(orders.length).toBeLessThanOrEqual(3);
    });
  });

  describe("PATCH /orders/:id/status", () => {
    it("returns 200 and updates status through valid transitions", async () => {
      const order = await Order.create({
        items: [
          { menuItemId: new mongoose.Types.ObjectId(), name: "Pizza", quantity: 1, priceSnapshot: 299 },
        ],
        totalAmount: 299,
        status: "PENDING",
      });
      const orderId = String(order._id);

      let res = await request(app).patch(`/orders/${orderId}/status`).send({ status: "PREPARING" });
      expect(res.status).toBe(200);
      expect(res.body.status).toBe("PREPARING");

      res = await request(app).patch(`/orders/${orderId}/status`).send({ status: "READY" });
      expect(res.status).toBe(200);
      expect(res.body.status).toBe("READY");

      res = await request(app).patch(`/orders/${orderId}/status`).send({ status: "COMPLETED" });
      expect(res.status).toBe(200);
      expect(res.body.status).toBe("COMPLETED");
    });

    it("returns 404 when order does not exist", async () => {
      const fakeId = new mongoose.Types.ObjectId();
      const res = await request(app)
        .patch(`/orders/${fakeId}/status`)
        .send({ status: "PREPARING" });
      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toMatch(/not found/i);
    });

    it("returns 400 for invalid status transition PENDING -> COMPLETED", async () => {
      const order = await Order.create({
        items: [
          { menuItemId: new mongoose.Types.ObjectId(), name: "Pizza", quantity: 1, priceSnapshot: 299 },
        ],
        totalAmount: 299,
        status: "PENDING",
      });
      const res = await request(app)
        .patch(`/orders/${order._id}/status`)
        .send({ status: "COMPLETED" });
      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toMatch(/Invalid status transition/i);
    });

    it("returns 400 for invalid status transition COMPLETED -> PREPARING", async () => {
      const order = await Order.create({
        items: [
          { menuItemId: new mongoose.Types.ObjectId(), name: "Pizza", quantity: 1, priceSnapshot: 299 },
        ],
        totalAmount: 299,
        status: "COMPLETED",
      });
      const res = await request(app)
        .patch(`/orders/${order._id}/status`)
        .send({ status: "PREPARING" });
      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(/Invalid status transition|Allowed/i);
    });

    it("returns 400 for invalid status value", async () => {
      const order = await Order.create({
        items: [
          { menuItemId: new mongoose.Types.ObjectId(), name: "Pizza", quantity: 1, priceSnapshot: 299 },
        ],
        totalAmount: 299,
        status: "PENDING",
      });
      const res = await request(app)
        .patch(`/orders/${order._id}/status`)
        .send({ status: "INVALID" });
      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toMatch(/Invalid status/i);
    });
  });
});
