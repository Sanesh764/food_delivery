import mongoose from "mongoose";
import Order from "../modules/Order.js";
import Pizza from "../modules/Pizza.js";
import Inventory from "../modules/Inventory.js";

const FORBIDDEN_TOP_FIELDS = [
    "user",
    "pricing",
    "subtotal",
    "deliveryFee",
    "totalAmount",
    "price",
    "payment",
    "orderStatus",
    "stockDeducted",
    "_id",
];

const FORBIDDEN_ITEM_FIELDS = ["unitPrice", "lineTotal", "price", "subtotal", "totalAmount", "_id"];

class HttpError extends Error {
    constructor(status, message) {
        super(message);
        this.status = status;
    }
}

const isValidId = (id) => typeof id === "string" && mongoose.Types.ObjectId.isValid(id);

const validateIngredient = (ing, expectedCategory, requestedQty) => {
    if (!ing) {
        throw new HttpError(404, "Selected ingredient not found");
    }
    if (ing.category !== expectedCategory) {
        throw new HttpError(400, `Selected ingredient does not belong to category '${expectedCategory}'`);
    }
    if (ing.isAvailable !== true) {
        throw new HttpError(409, `${ing.name} is currently unavailable`);
    }
    if (ing.stockQuantity < requestedQty) {
        throw new HttpError(409, `Insufficient stock for ${ing.name}`);
    }
};

export const createOrder = async (req, res) => {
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
                message: "Only customers can place orders",
            });
        }

        const body = req.body || {};

        for (const field of FORBIDDEN_TOP_FIELDS) {
            if (Object.prototype.hasOwnProperty.call(body, field)) {
                return res.status(400).json({
                    success: false,
                    message: `Field '${field}' cannot be supplied by client`,
                });
            }
        }

        const { deliveryAddress, items } = body;

        if (typeof deliveryAddress !== "string" || !deliveryAddress.trim()) {
            return res.status(400).json({
                success: false,
                message: "Delivery address is required",
            });
        }

        if (!Array.isArray(items) || items.length === 0) {
            return res.status(400).json({
                success: false,
                message: "Order must contain at least one item",
            });
        }

        const validatedItems = [];
        const cumulativeIngredientQty = new Map();

        for (const item of items) {
            if (!item || typeof item !== "object" || Array.isArray(item)) {
                throw new HttpError(400, "Invalid order item format");
            }

            for (const field of FORBIDDEN_ITEM_FIELDS) {
                if (Object.prototype.hasOwnProperty.call(item, field)) {
                    throw new HttpError(400, `Item field '${field}' cannot be supplied by client`);
                }
            }

            if (!Number.isInteger(item.quantity) || item.quantity < 1) {
                throw new HttpError(400, "Item quantity must be a positive integer");
            }

            if (item.type === "menu") {
                if (!isValidId(item.pizza)) {
                    throw new HttpError(400, "Invalid pizza ID");
                }

                const pizza = await Pizza.findById(item.pizza).lean();
                if (!pizza) {
                    throw new HttpError(404, "Pizza not found");
                }
                if (pizza.isAvailable !== true) {
                    throw new HttpError(409, `${pizza.name} is currently unavailable`);
                }

                const unitPrice = pizza.price;
                const lineTotal = unitPrice * item.quantity;

                validatedItems.push({
                    pizza: pizza._id,
                    name: pizza.name,
                    type: "menu",
                    quantity: item.quantity,
                    unitPrice,
                    lineTotal,
                });
            } else if (item.type === "custom") {
                if (!isValidId(item.base) || !isValidId(item.sauce) || !isValidId(item.cheese)) {
                    throw new HttpError(400, "Valid base, sauce, and cheese IDs are required for custom pizza");
                }

                const vegetables = item.vegetables === undefined ? [] : item.vegetables;
                if (!Array.isArray(vegetables)) {
                    throw new HttpError(400, "Vegetables must be an array of ingredient IDs");
                }
                for (const vegId of vegetables) {
                    if (!isValidId(vegId)) {
                        throw new HttpError(400, "Invalid vegetable ingredient ID");
                    }
                }

                const allIds = [item.base, item.sauce, item.cheese, ...vegetables];
                const uniqueIds = [...new Set(allIds)];
                const ingredients = await Inventory.find({ _id: { $in: uniqueIds } }).lean();
                const ingMap = new Map(ingredients.map((ing) => [String(ing._id), ing]));

                const addQtyAndValidate = (id, expectedCategory) => {
                    const ing = ingMap.get(id);
                    const totalNeeded = (cumulativeIngredientQty.get(id) || 0) + item.quantity;
                    validateIngredient(ing, expectedCategory, totalNeeded);
                    cumulativeIngredientQty.set(id, totalNeeded);
                    return ing;
                };

                const baseIng = addQtyAndValidate(item.base, "base");
                const sauceIng = addQtyAndValidate(item.sauce, "sauce");
                const cheeseIng = addQtyAndValidate(item.cheese, "cheese");
                const vegIngs = vegetables.map((vegId) => addQtyAndValidate(vegId, "vegetable"));

                const unitPrice =
                    baseIng.price +
                    sauceIng.price +
                    cheeseIng.price +
                    vegIngs.reduce((sum, v) => sum + v.price, 0);
                const lineTotal = unitPrice * item.quantity;

                validatedItems.push({
                    name: `Custom Pizza (${baseIng.name})`,
                    type: "custom",
                    base: baseIng._id,
                    sauce: sauceIng._id,
                    cheese: cheeseIng._id,
                    vegetables: vegIngs.map((v) => v._id),
                    quantity: item.quantity,
                    unitPrice,
                    lineTotal,
                });
            } else {
                throw new HttpError(400, "Unsupported item type. Must be 'menu' or 'custom'");
            }
        }

        const subtotal = validatedItems.reduce((sum, i) => sum + i.lineTotal, 0);
        const deliveryFee = 0;
        const totalAmount = subtotal + deliveryFee;

        const order = await Order.create({
            user: req.user.userId,
            items: validatedItems,
            deliveryAddress: deliveryAddress.trim(),
            pricing: {
                subtotal,
                deliveryFee,
                totalAmount,
            },
            payment: {
                method: "razorpay",
                status: "pending",
            },
            orderStatus: "Order Received",
            stockDeducted: false,
        });

        return res.status(201).json({
            success: true,
            message: "Order created successfully",
            order: {
                _id: order._id,
                items: order.items,
                deliveryAddress: order.deliveryAddress,
                pricing: order.pricing,
                payment: order.payment,
                orderStatus: order.orderStatus,
                stockDeducted: order.stockDeducted,
            },
        });
    } catch (err) {
        if (err instanceof HttpError) {
            return res.status(err.status).json({
                success: false,
                message: err.message,
            });
        }

        if (err?.name === "ValidationError") {
            return res.status(400).json({
                success: false,
                message: "Invalid order data",
            });
        }

        console.error("Create order error:", err);
        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};

const parsePositiveInt = (raw) => {
    if (typeof raw !== "string" && typeof raw !== "number") return null;
    const str = String(raw).trim();
    if (!/^\d+$/.test(str)) return null;
    const num = Number(str);
    return Number.isSafeInteger(num) && num >= 1 ? num : null;
};

export const getMyOrders = async (req, res) => {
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
                message: "Only customers can view their order history",
            });
        }

        const page = req.query.page === undefined ? 1 : parsePositiveInt(req.query.page);
        if (page === null) {
            return res.status(400).json({
                success: false,
                message: "page must be a positive integer",
            });
        }

        const rawLimit = req.query.limit === undefined ? 10 : parsePositiveInt(req.query.limit);
        if (rawLimit === null) {
            return res.status(400).json({
                success: false,
                message: "limit must be a positive integer",
            });
        }

        const limit = Math.min(rawLimit, 20);
        const filter = { user: req.user.userId };

        const totalOrders = await Order.countDocuments(filter);
        const totalPages = Math.ceil(totalOrders / limit);

        const rawOrders = await Order.find(filter)
            .select("_id items deliveryAddress pricing payment.method payment.status orderStatus createdAt updatedAt")
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(limit)
            .populate("items.pizza", "name")
            .populate("items.base", "name")
            .populate("items.sauce", "name")
            .populate("items.cheese", "name")
            .populate("items.vegetables", "name")
            .lean();

        const orders = rawOrders.map((o) => ({
            _id: o._id,
            items: o.items,
            deliveryAddress: o.deliveryAddress,
            pricing: o.pricing,
            payment: {
                method: o.payment?.method,
                status: o.payment?.status,
            },
            orderStatus: o.orderStatus,
            createdAt: o.createdAt,
            updatedAt: o.updatedAt,
        }));

        return res.status(200).json({
            success: true,
            count: orders.length,
            pagination: {
                currentPage: page,
                totalPages,
                totalOrders,
                limit,
            },
            orders,
        });
    } catch (err) {
        console.error("Get my orders error:", err?.message || err);
        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};

export const getMyOrderById = async (req, res) => {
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
                message: "Only customers can access this resource",
            });
        }

        const { id } = req.params;
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid order ID",
            });
        }

        const order = await Order.findOne({ _id: id, user: req.user.userId })
            .select(
                "_id items deliveryAddress pricing payment.method payment.status orderStatus stockDeducted createdAt updatedAt"
            )
            .populate("items.pizza", "name category price imageUrl")
            .populate("items.base", "name category price")
            .populate("items.sauce", "name category price")
            .populate("items.cheese", "name category price")
            .populate("items.vegetables", "name category price")
            .lean();

        if (!order) {
            return res.status(404).json({
                success: false,
                message: "Order not found",
            });
        }

        return res.status(200).json({
            success: true,
            order: {
                _id: order._id,
                items: order.items,
                deliveryAddress: order.deliveryAddress,
                pricing: order.pricing,
                payment: {
                    method: order.payment?.method,
                    status: order.payment?.status,
                },
                orderStatus: order.orderStatus,
                stockDeducted: order.stockDeducted,
                createdAt: order.createdAt,
                updatedAt: order.updatedAt,
            },
        });
    } catch (err) {
        console.error("Get my order by ID error:", err?.message || err);
        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};

const ALLOWED_ORDER_STATUSES = ["Order Received", "In Kitchen", "Sent to Delivery"];
const ALLOWED_PAYMENT_STATUSES = ["pending", "paid", "failed"];

export const getAllOrders = async (req, res) => {
    try {
        if (!req.user) {
            return res.status(401).json({
                success: false,
                message: "Authentication required",
            });
        }

        if (req.user.role !== "admin") {
            return res.status(403).json({
                success: false,
                message: "Access denied. Admin privileges required.",
            });
        }

        const page = req.query.page === undefined ? 1 : parsePositiveInt(req.query.page);
        if (page === null) {
            return res.status(400).json({
                success: false,
                message: "page must be a positive integer",
            });
        }

        const rawLimit = req.query.limit === undefined ? 20 : parsePositiveInt(req.query.limit);
        if (rawLimit === null) {
            return res.status(400).json({
                success: false,
                message: "limit must be a positive integer",
            });
        }

        const limit = Math.min(rawLimit, 50);
        const filter = {};

        if (req.query.orderStatus !== undefined) {
            if (
                typeof req.query.orderStatus !== "string" ||
                !ALLOWED_ORDER_STATUSES.includes(req.query.orderStatus)
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid orderStatus filter",
                });
            }
            filter.orderStatus = req.query.orderStatus;
        }

        if (req.query.paymentStatus !== undefined) {
            if (
                typeof req.query.paymentStatus !== "string" ||
                !ALLOWED_PAYMENT_STATUSES.includes(req.query.paymentStatus)
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid paymentStatus filter",
                });
            }
            filter["payment.status"] = req.query.paymentStatus;
        }

        const totalOrders = await Order.countDocuments(filter);
        const totalPages = Math.ceil(totalOrders / limit);

        const rawOrders = await Order.find(filter)
            .select("_id user items deliveryAddress pricing payment.method payment.status orderStatus stockDeducted createdAt updatedAt")
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(limit)
            .populate("user", "_id name email")
            .populate("items.pizza", "name")
            .populate("items.base", "name")
            .populate("items.sauce", "name")
            .populate("items.cheese", "name")
            .populate("items.vegetables", "name")
            .lean();

        const orders = rawOrders.map((o) => ({
            _id: o._id,
            user: o.user
                ? {
                      _id: o.user._id,
                      name: o.user.name,
                      email: o.user.email,
                  }
                : null,
            items: o.items,
            deliveryAddress: o.deliveryAddress,
            pricing: o.pricing,
            payment: {
                method: o.payment?.method,
                status: o.payment?.status,
            },
            orderStatus: o.orderStatus,
            stockDeducted: o.stockDeducted,
            createdAt: o.createdAt,
            updatedAt: o.updatedAt,
        }));

        return res.status(200).json({
            success: true,
            count: orders.length,
            pagination: {
                currentPage: page,
                totalPages,
                totalOrders,
                limit,
            },
            orders,
        });
    } catch (err) {
        console.error("Get all orders error:", err?.message || err);
        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};

const ALLOWED_PREVIOUS_STATUS = {
    "In Kitchen": "Order Received",
    "Sent to Delivery": "In Kitchen",
};

const formatStatusOrder = (order) => ({
    _id: order._id,
    orderStatus: order.orderStatus,
    payment: {
        method: order.payment?.method,
        status: order.payment?.status,
    },
    updatedAt: order.updatedAt,
});

export const updateOrderStatus = async (req, res) => {
    try {
        if (!req.user) {
            return res.status(401).json({
                success: false,
                message: "Authentication required",
            });
        }

        if (req.user.role !== "admin") {
            return res.status(403).json({
                success: false,
                message: "Access denied. Admin privileges required.",
            });
        }

        const { id } = req.params;
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid order ID",
            });
        }

        const { orderStatus: nextStatus } = req.body || {};
        if (typeof nextStatus !== "string" || !ALLOWED_ORDER_STATUSES.includes(nextStatus)) {
            return res.status(400).json({
                success: false,
                message: "orderStatus must be one of: Order Received, In Kitchen, Sent to Delivery",
            });
        }

        const existingOrder = await Order.findById(id)
            .select("_id orderStatus payment.method payment.status updatedAt")
            .lean();

        if (!existingOrder) {
            return res.status(404).json({
                success: false,
                message: "Order not found",
            });
        }

        if (existingOrder.payment?.status !== "paid") {
            return res.status(409).json({
                success: false,
                message: "Cannot update status for an unpaid order",
            });
        }

        if (existingOrder.orderStatus === nextStatus) {
            return res.status(200).json({
                success: true,
                message: "Order status updated successfully",
                order: formatStatusOrder(existingOrder),
            });
        }

        const requiredCurrentStatus = ALLOWED_PREVIOUS_STATUS[nextStatus];
        if (!requiredCurrentStatus || existingOrder.orderStatus !== requiredCurrentStatus) {
            return res.status(409).json({
                success: false,
                message: `Invalid status transition from '${existingOrder.orderStatus}' to '${nextStatus}'`,
            });
        }

        const updatedOrder = await Order.findOneAndUpdate(
            {
                _id: id,
                orderStatus: requiredCurrentStatus,
                "payment.status": "paid",
            },
            { $set: { orderStatus: nextStatus } },
            { returnDocument: "after" }
        )
            .select("_id orderStatus payment.method payment.status updatedAt")
            .lean();

        if (!updatedOrder) {
            return res.status(409).json({
                success: false,
                message: "Order status has changed concurrently; please refresh and retry",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Order status updated successfully",
            order: formatStatusOrder(updatedOrder),
        });
    } catch (err) {
        console.error("Update order status error:", err?.message || err);
        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};
