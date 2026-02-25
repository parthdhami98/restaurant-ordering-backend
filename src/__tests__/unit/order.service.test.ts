import { createOrder, updateOrderStatus } from "../../services/order.service";
import { OrderStatus } from "../../models/types";

jest.mock("../../repositories/menu.repository");
jest.mock("../../repositories/order.repository");
jest.mock("../../sockets", () => ({ getIO: () => ({ emit: jest.fn(), to: () => ({ emit: jest.fn() }) }) }));
jest.mock("mongoose", () => {
  const actual = jest.requireActual("mongoose");
  return {
    ...actual,
    startSession: jest.fn().mockResolvedValue({
      startTransaction: jest.fn(),
      commitTransaction: jest.fn(),
      abortTransaction: jest.fn(),
      endSession: jest.fn(),
    }),
  };
});

const menuRepository = require("../../repositories/menu.repository").menuRepository;
const orderRepository = require("../../repositories/order.repository").orderRepository;

describe("Order Service (unit)", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("createOrder", () => {
    it("throws when items is empty", async () => {
      await expect(createOrder({ items: [] })).rejects.toThrow(/items must be a non-empty array/i);
      expect(menuRepository.findById).not.toHaveBeenCalled();
    });

    it("throws when item has invalid quantity", async () => {
      await expect(
        createOrder({ items: [{ menuItemId: "some-id", quantity: 0 }] })
      ).rejects.toThrow(/menuItemId and quantity/i);
    });

    it("throws when item has non-numeric quantity", async () => {
      await expect(
        createOrder({ items: [{ menuItemId: "some-id", quantity: "2" as unknown as number }] })
      ).rejects.toThrow(/menuItemId and quantity/i);
    });
  });

  describe("updateOrderStatus", () => {
    it("throws when status is invalid", async () => {
      await expect(updateOrderStatus("order-id", "INVALID_STATUS")).rejects.toThrow(
        /Invalid status.*Must be one of/i
      );
      expect(orderRepository.findById).not.toHaveBeenCalled();
    });

    it("throws when order not found", async () => {
      orderRepository.findById.mockResolvedValue(null);
      await expect(updateOrderStatus("missing-id", OrderStatus.PREPARING)).rejects.toThrow(
        /Order not found/i
      );
    });

    it("throws when transition is invalid (PENDING -> COMPLETED)", async () => {
      orderRepository.findById.mockResolvedValue({
        _id: "oid",
        status: OrderStatus.PENDING,
        items: [],
        totalAmount: 0,
      });
      await expect(updateOrderStatus("oid", OrderStatus.COMPLETED)).rejects.toThrow(
        /Invalid status transition/i
      );
      expect(orderRepository.updateStatus).not.toHaveBeenCalled();
    });

    it("throws when transition is invalid (COMPLETED -> PREPARING)", async () => {
      orderRepository.findById.mockResolvedValue({
        _id: "oid",
        status: OrderStatus.COMPLETED,
        items: [],
        totalAmount: 0,
      });
      await expect(updateOrderStatus("oid", OrderStatus.PREPARING)).rejects.toThrow(
        /Invalid status transition/i
      );
    });

    it("calls repository when transition is valid", async () => {
      const order = {
        _id: "oid",
        status: OrderStatus.PENDING,
        items: [],
        totalAmount: 100,
      };
      orderRepository.findById.mockResolvedValue(order);
      orderRepository.updateStatus.mockResolvedValue({ ...order, status: OrderStatus.PREPARING });
      const result = await updateOrderStatus("oid", OrderStatus.PREPARING);
      expect(orderRepository.updateStatus).toHaveBeenCalledWith("oid", OrderStatus.PREPARING);
      expect(result?.status).toBe(OrderStatus.PREPARING);
    });
  });
});
