import mongoose from "mongoose";

const orderItemSchema = new mongoose.Schema({
    pizza: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Pizza",
    },
    name: {
        type: String,
        required: [true, "Item name is required"],
        trim: true,
    },
    type: {
        type: String,
        enum: ["menu", "custom"],
        required: [true, "Item type is required"],
    },
    base: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Inventory",
    },
    sauce: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Inventory",
    },
    cheese: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Inventory",
    },
    vegetables: {
        type: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: "Inventory",
            },
        ],
        default: [],
    },
    quantity: {
        type: Number,
        required: [true, "Quantity is required"],
        min: [1, "Quantity must be at least 1"],
    },
    unitPrice: {
        type: Number,
        required: [true, "Unit price is required"],
        min: [0, "Unit price cannot be negative"],
    },
    lineTotal: {
        type: Number,
        required: [true, "Line total is required"],
        min: [0, "Line total cannot be negative"],
    },
});

const pricingSchema = new mongoose.Schema(
    {
        subtotal: {
            type: Number,
            required: [true, "Subtotal is required"],
            min: [0, "Subtotal cannot be negative"],
        },
        deliveryFee: {
            type: Number,
            default: 0,
            min: [0, "Delivery fee cannot be negative"],
        },
        totalAmount: {
            type: Number,
            required: [true, "Total amount is required"],
            min: [0, "Total amount cannot be negative"],
        },
    },
    { _id: false }
);

const paymentSchema = new mongoose.Schema(
    {
        method: {
            type: String,
            enum: ["razorpay", "demo"],
            default: "razorpay",
        },
        status: {
            type: String,
            enum: ["pending", "paid", "failed"],
            default: "pending",
        },
        razorpayOrderId: {
            type: String,
            trim: true,
        },
        razorpayPaymentId: {
            type: String,
            trim: true,
        },
    },
    { _id: false }
);

const orderSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: [true, "User is required"],
        },
        items: {
            type: [orderItemSchema],
            required: [true, "Order items are required"],
            validate: {
                validator: (arr) => Array.isArray(arr) && arr.length > 0,
                message: "Order must contain at least one item",
            },
        },
        deliveryAddress: {
            type: String,
            required: [true, "Delivery address is required"],
            trim: true,
        },
        pricing: {
            type: pricingSchema,
            required: [true, "Pricing is required"],
        },
        payment: {
            type: paymentSchema,
            default: () => ({}),
        },
        orderStatus: {
            type: String,
            enum: ["Order Received", "In Kitchen", "Sent to Delivery"],
            default: "Order Received",
        },
        stockDeducted: {
            type: Boolean,
            default: false,
        },
    },
    {
        timestamps: true,
    }
);

const Order = mongoose.models.Order || mongoose.model("Order", orderSchema);

export default Order;
