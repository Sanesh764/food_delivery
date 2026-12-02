import mongoose from "mongoose";

const inventorySchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: [true, "Name is required"],
            trim: true,
        },
        category: {
            type: String,
            required: [true, "Category is required"],
            enum: ["base", "sauce", "cheese", "vegetable"],
            lowercase: true,
            trim: true,
        },
        stockQuantity: {
            type: Number,
            required: [true, "Stock quantity is required"],
            min: [0, "Stock quantity cannot be negative"],
            default: 0,
        },
        price: {
            type: Number,
            min: [0, "Price cannot be negative"],
            default: 0,
        },
        lowStockThreshold: {
            type: Number,
            min: [0, "Low stock threshold cannot be negative"],
            default: 20,
        },
        isAvailable: {
            type: Boolean,
            default: true,
        },
        lowStockAlertSent: {
            type: Boolean,
            default: false,
        },
        lowStockAlertSentAt: {
            type: Date,
            default: null,
        },
    },
    {
        timestamps: true,
    }
);

const Inventory = mongoose.models.Inventory || mongoose.model("Inventory", inventorySchema);

export default Inventory;
