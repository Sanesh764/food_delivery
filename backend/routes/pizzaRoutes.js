import express from "express";
import { createPizza, getAllPizzas } from "../controllers/pizzaController.js";
import { adminOnly, protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/", getAllPizzas);
router.post("/", protect, adminOnly, createPizza);

export default router;
