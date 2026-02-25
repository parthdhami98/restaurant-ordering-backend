import type { Express } from "express";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import request from "supertest";

describe("Cart API (session)", () => {
  let mongoServer: MongoMemoryServer;
  let app: Express;

  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());
    const { default: expressApp } = await import("../../app");
    app = expressApp;
  });

  afterAll(async () => {
    await mongoose.disconnect();
    await mongoServer.stop();
  });

  it("GET /cart returns empty items when no session cart", async () => {
    const res = await request(app).get("/cart");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ items: [] });
  });

  it("PUT /cart then GET /cart maintains cart in session (same agent)", async () => {
    const agent = request.agent(app);
    const items = [
      { menuItemId: new mongoose.Types.ObjectId().toString(), quantity: 2 },
    ];
    const putRes = await agent.put("/cart").send({ items });
    expect(putRes.status).toBe(200);
    expect(putRes.body.items).toEqual(items);
    const getRes = await agent.get("/cart");
    expect(getRes.status).toBe(200);
    expect(getRes.body.items).toEqual(items);
  });

  it("PUT /cart with invalid body returns 400", async () => {
    const res = await request(app).put("/cart").send({ items: "not-array" });
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/items must be an array/i);
  });

  it("PUT /cart filters out zero quantity", async () => {
    const agent = request.agent(app);
    await agent.put("/cart").send({
      items: [
        { menuItemId: "id1", quantity: 1 },
        { menuItemId: "id2", quantity: 0 },
      ],
    });
    const res = await agent.get("/cart");
    expect(res.body.items).toHaveLength(1);
    expect(res.body.items[0]).toMatchObject({ menuItemId: "id1", quantity: 1 });
  });
});
