import mongoose from "mongoose";

const pizzaSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: [true, "Name is required"],
            trim: true,
        },
        description: {
            type: String,
            required: [true, "Description is required"],
            trim: true,
        },
        price: {
            type: Number,
            required: [true, "Price is required"],
            min: [1, "Price must be at least 1"],
        },
        imageUrl: {
            type: String,
            trim: true,
            default: "",
        },
        category: {
            type: String,
            required: [true, "Category is required"],
            trim: true,
            default: "Regular",
        },
        isAvailable: {
            type: Boolean,
            default: true,
        },
    },
    {
        timestamps: true,
    }
);

const Pizza = mongoose.models.Pizza || mongoose.model("Pizza", pizzaSchema);

export default Pizza;
