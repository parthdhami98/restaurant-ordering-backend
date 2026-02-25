import { Router } from "express";
import { asyncHandler } from "../utils/asyncHandler";
import { getCart, putCart } from "../controllers/cart.controller";

const router = Router();

router.get("/", asyncHandler(getCart));
router.put("/", asyncHandler(putCart));

export default router;
