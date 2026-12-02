import crypto from "crypto";
import mongoose from "mongoose";
import Inventory from "../modules/Inventory.js";
import Order from "../modules/Order.js";
import {
    getRazorpayClient,
    getRazorpayCredentials,
    RazorpayConfigError,
} from "../config/razorpay.js";

export const createRazorpayOrderHandler = (clientFactory = getRazorpayClient) => async (req, res) => {
    try {
        if (!req.user) {
            return res.status(401).json({
                success: false,
                message: "Authentication required",
            });
        }

        if (req.user.role !== "customer") {
            return res.status(403).json({
                success: false,
                message: "Only customers can initiate payments",
            });
        }

        const { orderId } = req.body || {};

        if (typeof orderId !== "string" || !mongoose.Types.ObjectId.isValid(orderId)) {
            return res.status(400).json({
                success: false,
                message: "Valid orderId is required",
            });
        }

        const order = await Order.findOne({ _id: orderId, user: req.user.userId });
        if (!order) {
            return res.status(404).json({
                success: false,
                message: "Order not found",
            });
        }

        if (order.payment?.status === "paid") {
            return res.status(409).json({
                success: false,
                message: "Order is already paid",
            });
        }

        if (order.payment?.status !== "pending") {
            return res.status(409).json({
                success: false,
                message: "Order payment is not in pending state",
            });
        }

        if (order.payment?.method !== "razorpay") {
            return res.status(400).json({
                success: false,
                message: "Order payment method is not Razorpay",
            });
        }

        const totalAmount = order.pricing?.totalAmount;
        if (typeof totalAmount !== "number" || !Number.isFinite(totalAmount)) {
            return res.status(400).json({
                success: false,
                message: "Invalid order amount",
            });
        }

        const amountInPaise = Math.round(totalAmount * 100);
        if (!Number.isSafeInteger(amountInPaise) || amountInPaise <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid order amount",
            });
        }

        const { keyId } = getRazorpayCredentials();

        if (order.payment.razorpayOrderId) {
            return res.status(200).json({
                success: true,
                message: "Razorpay order retrieved successfully",
                payment: {
                    keyId,
                    razorpayOrderId: order.payment.razorpayOrderId,
                    appOrderId: order._id,
                    amount: amountInPaise,
                    currency: "INR",
                },
            });
        }

        const razorpay = clientFactory();
        let gatewayOrder;
        try {
            gatewayOrder = await razorpay.orders.create({
                amount: amountInPaise,
                currency: "INR",
                receipt: `order_${order._id}`,
                notes: {
                    appOrderId: String(order._id),
                },
            });
        } catch (gwErr) {
            console.error("Razorpay order creation failed:", gwErr?.message || "Gateway error");
            return res.status(502).json({
                success: false,
                message: "Failed to create payment gateway order",
            });
        }

        order.payment.razorpayOrderId = gatewayOrder.id;
        order.payment.status = "pending";
        await order.save();

        return res.status(201).json({
            success: true,
            message: "Razorpay order created successfully",
            payment: {
                keyId,
                razorpayOrderId: gatewayOrder.id,
                appOrderId: order._id,
                amount: amountInPaise,
                currency: "INR",
            },
        });
    } catch (err) {
        if (err instanceof RazorpayConfigError) {
            return res.status(err.status).json({
                success: false,
                message: err.message,
            });
        }

        console.error("Payment controller error:", err?.message || err);
        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};

export const createRazorpayOrder = createRazorpayOrderHandler();

const HEX_SHA256_REGEX = /^[a-f0-9]{64}$/i;

export const verifyRazorpayPayment = async (req, res) => {
    try {
        if (!req.user) {
            return res.status(401).json({
                success: false,
                message: "Authentication required",
            });
        }

        if (req.user.role !== "customer") {
            return res.status(403).json({
                success: false,
                message: "Only customers can verify payments",
            });
        }

        const { orderId, razorpay_payment_id, razorpay_signature } = req.body || {};

        if (typeof orderId !== "string" || !mongoose.Types.ObjectId.isValid(orderId)) {
            return res.status(400).json({
                success: false,
                message: "Valid orderId is required",
            });
        }

        if (typeof razorpay_payment_id !== "string" || !razorpay_payment_id.trim()) {
            return res.status(400).json({
                success: false,
                message: "razorpay_payment_id is required",
            });
        }

        if (typeof razorpay_signature !== "string" || !razorpay_signature.trim()) {
            return res.status(400).json({
                success: false,
                message: "razorpay_signature is required",
            });
        }

        const normalizedPaymentId = razorpay_payment_id.trim();
        const normalizedSignature = razorpay_signature.trim().toLowerCase();

        if (!HEX_SHA256_REGEX.test(normalizedSignature)) {
            return res.status(400).json({
                success: false,
                message: "Malformed payment signature",
            });
        }

        const order = await Order.findOne({ _id: orderId, user: req.user.userId });
        if (!order) {
            return res.status(404).json({
                success: false,
                message: "Order not found",
            });
        }

        if (order.payment?.method !== "razorpay") {
            return res.status(400).json({
                success: false,
                message: "Order payment method is not Razorpay",
            });
        }

        if (order.payment?.status === "paid") {
            return res.status(409).json({
                success: false,
                message: "Order is already paid",
            });
        }

        if (order.payment?.status !== "pending") {
            return res.status(409).json({
                success: false,
                message: "Order payment is not in pending state",
            });
        }

        const razorpayOrderId = order.payment?.razorpayOrderId;
        if (!razorpayOrderId) {
            return res.status(400).json({
                success: false,
                message: "Razorpay order has not been created for this order",
            });
        }

        const { keySecret } = getRazorpayCredentials();

        const expectedSignature = crypto
            .createHmac("sha256", keySecret)
            .update(`${razorpayOrderId}|${normalizedPaymentId}`)
            .digest("hex");

        const expectedBuf = Buffer.from(expectedSignature, "hex");
        const receivedBuf = Buffer.from(normalizedSignature, "hex");

        if (
            expectedBuf.length !== receivedBuf.length ||
            !crypto.timingSafeEqual(expectedBuf, receivedBuf)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid payment signature",
            });
        }

        if (order.payment.razorpayPaymentId) {
            if (order.payment.razorpayPaymentId !== normalizedPaymentId) {
                return res.status(409).json({
                    success: false,
                    message: "A different payment ID is already verified for this order",
                });
            }

            return res.status(200).json({
                success: true,
                message: "Payment signature verified successfully",
                payment: {
                    appOrderId: order._id,
                    razorpayOrderId,
                    razorpayPaymentId: order.payment.razorpayPaymentId,
                    signatureVerified: true,
                    paymentStatus: order.payment.status,
                },
            });
        }

        order.payment.razorpayPaymentId = normalizedPaymentId;
        order.payment.status = "pending";
        await order.save();

        return res.status(200).json({
            success: true,
            message: "Payment signature verified successfully",
            payment: {
                appOrderId: order._id,
                razorpayOrderId,
                razorpayPaymentId: order.payment.razorpayPaymentId,
                signatureVerified: true,
                paymentStatus: order.payment.status,
            },
        });
    } catch (err) {
        if (err instanceof RazorpayConfigError) {
            return res.status(err.status).json({
                success: false,
                message: err.message,
            });
        }

        console.error("Payment verification error:", err?.message || err);
        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};

export const confirmRazorpayPaymentHandler = (clientFactory = getRazorpayClient) => async (req, res) => {
    try {
        if (!req.user) {
            return res.status(401).json({
                success: false,
                message: "Authentication required",
            });
        }

        if (req.user.role !== "customer") {
            return res.status(403).json({
                success: false,
                message: "Only customers can confirm payments",
            });
        }

        const { orderId } = req.body || {};

        if (typeof orderId !== "string" || !mongoose.Types.ObjectId.isValid(orderId)) {
            return res.status(400).json({
                success: false,
                message: "Valid orderId is required",
            });
        }

        const order = await Order.findOne({ _id: orderId, user: req.user.userId }).lean();
        if (!order) {
            return res.status(404).json({
                success: false,
                message: "Order not found",
            });
        }

        if (order.payment?.method !== "razorpay") {
            return res.status(400).json({
                success: false,
                message: "Order payment method is not Razorpay",
            });
        }

        if (order.payment?.status === "paid") {
            return res.status(409).json({
                success: false,
                message: "Order is already paid",
            });
        }

        if (order.payment?.status !== "pending") {
            return res.status(409).json({
                success: false,
                message: "Order payment is not in pending state",
            });
        }

        const savedOrderId = order.payment?.razorpayOrderId;
        const savedPaymentId = order.payment?.razorpayPaymentId;

        if (!savedPaymentId || !savedOrderId) {
            return res.status(409).json({
                success: false,
                message: "Payment signature has not been verified for this order",
            });
        }

        const expectedAmount = Math.round((order.pricing?.totalAmount ?? 0) * 100);
        if (!Number.isSafeInteger(expectedAmount) || expectedAmount <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid order amount",
            });
        }

        const razorpay = clientFactory();
        let gwPayment;
        try {
            gwPayment = await razorpay.payments.fetch(savedPaymentId);
        } catch (gwErr) {
            console.error("Razorpay payment fetch failed:", gwErr?.message || "Gateway error");
            return res.status(502).json({
                success: false,
                message: "Failed to fetch payment status from gateway",
            });
        }

        if (
            !gwPayment ||
            gwPayment.id !== savedPaymentId ||
            gwPayment.order_id !== savedOrderId ||
            gwPayment.amount !== expectedAmount ||
            gwPayment.currency !== "INR"
        ) {
            return res.status(409).json({
                success: false,
                message: "Gateway payment details do not match the order",
            });
        }

        if (gwPayment.status !== "captured" || gwPayment.captured !== true) {
            return res.status(409).json({
                success: false,
                message: "Payment has not been captured yet",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Razorpay payment captured and verified",
            payment: {
                appOrderId: order._id,
                razorpayPaymentId: gwPayment.id,
                razorpayOrderId: gwPayment.order_id,
                amount: gwPayment.amount,
                currency: gwPayment.currency,
                status: gwPayment.status,
            },
            readyForOrderConfirmation: true,
        });
    } catch (err) {
        if (err instanceof RazorpayConfigError) {
            return res.status(err.status).json({
                success: false,
                message: err.message,
            });
        }

        console.error("Payment confirmation error:", err?.message || err);
        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};

export const confirmRazorpayPayment = confirmRazorpayPaymentHandler();

class HttpPaymentError extends Error {
    constructor(status, message) {
        super(message);
        this.status = status;
    }
}

const isTransactionUnsupportedError = (err) => {
    const msg = err?.message || "";
    return (
        err?.code === 20 ||
        /Transaction numbers are only allowed/i.test(msg) ||
        /Sessions are not supported/i.test(msg)
    );
};

const isTransientTransactionError = (err) =>
    err?.code === 112 ||
    err?.errorLabelSet?.has?.("TransientTransactionError") ||
    err?.errorLabels?.includes?.("TransientTransactionError") ||
    err?.hasErrorLabel?.("TransientTransactionError");

const computeCustomOrderStockRequirements = (items = []) => {
    const requiredStock = new Map();
    const addReq = (id, qty) => {
        if (!id) return;
        const key = String(id);
        requiredStock.set(key, (requiredStock.get(key) || 0) + qty);
    };

    for (const item of items) {
        if (item.type !== "custom") continue;
        const qty = item.quantity;
        addReq(item.base, qty);
        addReq(item.sauce, qty);
        addReq(item.cheese, qty);
        for (const vegId of item.vegetables || []) {
            addReq(vegId, qty);
        }
    }

    return requiredStock;
};

const buildFinalizedOrderPayload = (order) => ({
    _id: order._id,
    payment: {
        method: order.payment.method,
        status: order.payment.status,
    },
    orderStatus: order.orderStatus,
    stockDeducted: order.stockDeducted,
});

export const finalizeRazorpayPaymentHandler = (clientFactory = getRazorpayClient) => async (req, res) => {
    try {
        if (!req.user) {
            return res.status(401).json({
                success: false,
                message: "Authentication required",
            });
        }

        if (req.user.role !== "customer") {
            return res.status(403).json({
                success: false,
                message: "Only customers can finalize payments",
            });
        }

        const { orderId } = req.body || {};

        if (typeof orderId !== "string" || !mongoose.Types.ObjectId.isValid(orderId)) {
            return res.status(400).json({
                success: false,
                message: "Valid orderId is required",
            });
        }

        const order = await Order.findOne({ _id: orderId, user: req.user.userId }).lean();
        if (!order) {
            return res.status(404).json({
                success: false,
                message: "Order not found",
            });
        }

        if (order.payment?.method !== "razorpay") {
            return res.status(400).json({
                success: false,
                message: "Order payment method is not Razorpay",
            });
        }

        if (order.payment?.status === "paid" && order.stockDeducted === true) {
            return res.status(200).json({
                success: true,
                message: "Payment confirmed and inventory updated successfully",
                order: buildFinalizedOrderPayload(order),
            });
        }

        if (order.payment?.status === "paid" && order.stockDeducted === false) {
            return res.status(409).json({
                success: false,
                message: "Order is already marked paid without stock deduction",
            });
        }

        if (order.payment?.status !== "pending") {
            return res.status(409).json({
                success: false,
                message: "Order payment is not in pending state",
            });
        }

        const savedOrderId = order.payment?.razorpayOrderId;
        const savedPaymentId = order.payment?.razorpayPaymentId;

        if (!savedOrderId || !savedPaymentId) {
            return res.status(409).json({
                success: false,
                message: "Payment verification details are missing for this order",
            });
        }

        const expectedAmount = Math.round((order.pricing?.totalAmount ?? 0) * 100);
        if (!Number.isSafeInteger(expectedAmount) || expectedAmount <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid order amount",
            });
        }

        const razorpay = clientFactory();
        let gwPayment;
        try {
            gwPayment = await razorpay.payments.fetch(savedPaymentId);
        } catch (gwErr) {
            console.error("Razorpay payment fetch failed:", gwErr?.message || "Gateway error");
            return res.status(502).json({
                success: false,
                message: "Failed to fetch payment status from gateway",
            });
        }

        if (
            !gwPayment ||
            gwPayment.id !== savedPaymentId ||
            gwPayment.order_id !== savedOrderId ||
            gwPayment.amount !== expectedAmount ||
            gwPayment.currency !== "INR"
        ) {
            return res.status(409).json({
                success: false,
                message: "Gateway payment details do not match the order",
            });
        }

        if (gwPayment.status !== "captured" || gwPayment.captured !== true) {
            return res.status(409).json({
                success: false,
                message: "Payment has not been captured yet",
            });
        }

        const requiredStock = computeCustomOrderStockRequirements(order.items);
        const sortedEntries = [...requiredStock.entries()].sort(([a], [b]) => a.localeCompare(b));

        const MAX_TX_RETRIES = 3;
        for (let attempt = 1; attempt <= MAX_TX_RETRIES; attempt++) {
            const session = await mongoose.startSession();
            try {
                session.startTransaction();

                const txOrder = await Order.findOne({ _id: orderId, user: req.user.userId }).session(session);
                if (!txOrder) {
                    throw new HttpPaymentError(404, "Order not found");
                }

                if (txOrder.payment?.status === "paid" && txOrder.stockDeducted === true) {
                    await session.abortTransaction();
                    return res.status(200).json({
                        success: true,
                        message: "Payment confirmed and inventory updated successfully",
                        order: buildFinalizedOrderPayload(txOrder),
                    });
                }

                if (txOrder.payment?.status === "paid" && txOrder.stockDeducted === false) {
                    throw new HttpPaymentError(409, "Order is already marked paid without stock deduction");
                }

                if (txOrder.payment?.status !== "pending" || txOrder.stockDeducted !== false) {
                    throw new HttpPaymentError(409, "Order cannot be finalized in its current state");
                }

                for (const [ingId, requiredQty] of sortedEntries) {
                    const updated = await Inventory.findOneAndUpdate(
                        {
                            _id: ingId,
                            isAvailable: true,
                            stockQuantity: { $gte: requiredQty },
                        },
                        { $inc: { stockQuantity: -requiredQty } },
                        { new: true, session }
                    );

                    if (!updated) {
                        throw new HttpPaymentError(409, "Insufficient ingredient stock or ingredient unavailable");
                    }
                }

                txOrder.payment.status = "paid";
                txOrder.stockDeducted = true;
                txOrder.orderStatus = "Order Received";
                await txOrder.save({ session });

                await session.commitTransaction();

                return res.status(200).json({
                    success: true,
                    message: "Payment confirmed and inventory updated successfully",
                    order: buildFinalizedOrderPayload(txOrder),
                });
            } catch (txErr) {
                if (session.inTransaction()) {
                    await session.abortTransaction();
                }

                if (txErr instanceof HttpPaymentError) {
                    return res.status(txErr.status).json({
                        success: false,
                        message: txErr.message,
                    });
                }

                if (isTransactionUnsupportedError(txErr)) {
                    console.error("MongoDB transaction unsupported:", txErr?.message);
                    return res.status(503).json({
                        success: false,
                        message: "Database transactions are not supported on the current MongoDB deployment",
                    });
                }

                if (isTransientTransactionError(txErr)) {
                    if (attempt < MAX_TX_RETRIES) {
                        continue;
                    }
                    return res.status(409).json({
                        success: false,
                        message: "Order finalization conflict, please retry",
                    });
                }

                throw txErr;
            } finally {
                await session.endSession();
            }
        }
    } catch (err) {
        if (err instanceof RazorpayConfigError) {
            return res.status(err.status).json({
                success: false,
                message: err.message,
            });
        }

        console.error("Payment finalization error:", err?.message || err);
        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};

export const finalizeRazorpayPayment = finalizeRazorpayPaymentHandler();
