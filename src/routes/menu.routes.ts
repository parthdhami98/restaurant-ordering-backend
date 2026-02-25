import { Router } from "express";
import { asyncHandler } from "../utils/asyncHandler";
import { getMenu, getCurrentPrices } from "../controllers/menu.controller";

const router = Router();

router.get("/", asyncHandler(getMenu));
router.post("/prices", asyncHandler(getCurrentPrices));

export default router;
