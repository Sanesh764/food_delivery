import express from "express";
import {
    createInventory,
    getAllInventory,
    getLowStockInventory,
    getPizzaBuilderOptions,
    updateInventoryStock,
} from "../controllers/inventoryController.js";
import { adminOnly, protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/options", getPizzaBuilderOptions);
router.get("/low-stock", protect, adminOnly, getLowStockInventory);
router.get("/", protect, adminOnly, getAllInventory);
router.post("/", protect, adminOnly, createInventory);
router.patch("/:id/stock", protect, adminOnly, updateInventoryStock);

export default router;
