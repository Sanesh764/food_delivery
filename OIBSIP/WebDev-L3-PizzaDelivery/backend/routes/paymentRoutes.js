import express from "express";
import {
    confirmRazorpayPayment,
    createRazorpayOrder,
    finalizeRazorpayPayment,
    verifyRazorpayPayment,
} from "../controllers/paymentController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/razorpay/order", protect, createRazorpayOrder);
router.post("/razorpay/verify", protect, verifyRazorpayPayment);
router.post("/razorpay/confirm", protect, confirmRazorpayPayment);
router.post("/razorpay/finalize", protect, finalizeRazorpayPayment);

export default router;
