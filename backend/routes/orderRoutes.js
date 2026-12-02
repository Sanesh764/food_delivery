import express from "express";
import {
    createOrder,
    getAllOrders,
    getMyOrderById,
    getMyOrders,
    updateOrderStatus,
} from "../controllers/orderController.js";
import { adminOnly, protect } from "../middleware/authMiddleware.js";

const router = express.Router();

const customerOnly = (req, res, next) => {
    if (!req.user) {
        return res.status(401).json({
            success: false,
            message: "Authentication required",
        });
    }
    if (req.user.role !== "customer") {
        return res.status(403).json({
            success: false,
            message: "Only customers can access this resource",
        });
    }
    return next();
};

router.post("/", protect, createOrder);
router.get("/my-orders", protect, customerOnly, getMyOrders);
router.get("/my-orders/:id", protect, customerOnly, getMyOrderById);
router.get("/admin/all", protect, adminOnly, getAllOrders);
router.patch("/admin/:id/status", protect, adminOnly, updateOrderStatus);

export default router;
