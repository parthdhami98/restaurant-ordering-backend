import { Router } from "express";
import { asyncHandler } from "../utils/asyncHandler";
import { getOrdersList, postOrder, patchOrderStatus } from "../controllers/order.controller";

const router = Router();

router.get("/", asyncHandler(getOrdersList));
router.post("/", asyncHandler(postOrder));
router.patch("/:id/status", asyncHandler(patchOrderStatus));

export default router;
