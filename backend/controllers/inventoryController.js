import mongoose from "mongoose";
import Inventory from "../modules/Inventory.js";

const ALLOWED_CATEGORIES = ["base", "sauce", "cheese", "vegetable"];

const isNonNegativeFiniteNumber = (val) => typeof val === "number" && Number.isFinite(val) && val >= 0;

export const getAllInventory = async (req, res) => {
    try {
        const inventory = await Inventory.find()
            .select("_id name category stockQuantity price lowStockThreshold isAvailable createdAt updatedAt")
            .sort({ category: 1, name: 1 })
            .lean();

        return res.status(200).json({
            success: true,
            count: inventory.length,
            inventory,
        });
    } catch (err) {
        console.error("Get all inventory error:", err);
        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};

export const updateInventoryStock = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid inventory ID",
            });
        }

        const { stockQuantity } = req.body || {};

        if (
            typeof stockQuantity !== "number" ||
            !Number.isFinite(stockQuantity) ||
            stockQuantity < 0
        ) {
            return res.status(400).json({
                success: false,
                message: "stockQuantity must be a non-negative finite number",
            });
        }

        const existingItem = await Inventory.findById(id)
            .select("_id lowStockThreshold")
            .lean();

        if (!existingItem) {
            return res.status(404).json({
                success: false,
                message: "Inventory item not found",
            });
        }

        const updateFields = { stockQuantity };
        if (stockQuantity >= existingItem.lowStockThreshold) {
            updateFields.lowStockAlertSent = false;
            updateFields.lowStockAlertSentAt = null;
        }

        const updatedItem = await Inventory.findByIdAndUpdate(
            id,
            { $set: updateFields },
            { returnDocument: "after", runValidators: true }
        ).select("_id name category stockQuantity price lowStockThreshold isAvailable");

        if (!updatedItem) {
            return res.status(404).json({
                success: false,
                message: "Inventory item not found",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Inventory stock updated successfully",
            inventory: updatedItem,
        });
    } catch (err) {
        if (err?.name === "ValidationError") {
            return res.status(400).json({
                success: false,
                message: "Invalid stock quantity",
            });
        }

        console.error("Update inventory stock error:", err);
        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};

export const createInventory = async (req, res) => {
    try {
        const { name, category, stockQuantity, price, lowStockThreshold, isAvailable } = req.body || {};

        if (typeof name !== "string" || !name.trim()) {
            return res.status(400).json({
                success: false,
                message: "Name is required",
            });
        }

        if (typeof category !== "string" || !category.trim()) {
            return res.status(400).json({
                success: false,
                message: "Category is required",
            });
        }

        const normalizedCategory = category.trim().toLowerCase();
        if (!ALLOWED_CATEGORIES.includes(normalizedCategory)) {
            return res.status(400).json({
                success: false,
                message: "Category must be one of: base, sauce, cheese, vegetable",
            });
        }

        if (stockQuantity !== undefined && !isNonNegativeFiniteNumber(stockQuantity)) {
            return res.status(400).json({
                success: false,
                message: "stockQuantity must be a non-negative finite number",
            });
        }

        if (price !== undefined && !isNonNegativeFiniteNumber(price)) {
            return res.status(400).json({
                success: false,
                message: "price must be a non-negative finite number",
            });
        }

        if (lowStockThreshold !== undefined && !isNonNegativeFiniteNumber(lowStockThreshold)) {
            return res.status(400).json({
                success: false,
                message: "lowStockThreshold must be a non-negative finite number",
            });
        }

        if (isAvailable !== undefined && typeof isAvailable !== "boolean") {
            return res.status(400).json({
                success: false,
                message: "isAvailable must be a boolean",
            });
        }

        const item = await Inventory.create({
            name: name.trim(),
            category: normalizedCategory,
            stockQuantity: stockQuantity !== undefined ? stockQuantity : 0,
            price: price !== undefined ? price : 0,
            lowStockThreshold: lowStockThreshold !== undefined ? lowStockThreshold : 20,
            isAvailable: isAvailable !== undefined ? isAvailable : true,
        });

        return res.status(201).json({
            success: true,
            message: "Inventory item created successfully",
            inventory: {
                _id: item._id,
                name: item.name,
                category: item.category,
                stockQuantity: item.stockQuantity,
                price: item.price,
                lowStockThreshold: item.lowStockThreshold,
                isAvailable: item.isAvailable,
            },
        });
    } catch (err) {
        if (err?.name === "ValidationError") {
            return res.status(400).json({
                success: false,
                message: "Invalid inventory data",
            });
        }

        console.error("Create inventory error:", err);
        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};

export const getPizzaBuilderOptions = async (req, res) => {
    try {
        const items = await Inventory.find({
            isAvailable: true,
            stockQuantity: { $gt: 0 },
        })
            .select("_id name category price")
            .sort({ name: 1 })
            .lean();

        const options = {
            base: [],
            sauce: [],
            cheese: [],
            vegetable: [],
        };

        for (const item of items) {
            if (Object.prototype.hasOwnProperty.call(options, item.category)) {
                options[item.category].push(item);
            }
        }

        return res.status(200).json({
            success: true,
            options,
        });
    } catch (err) {
        console.error("Get pizza builder options error:", err);
        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};

export const getLowStockInventory = async (req, res) => {
    try {
        const inventory = await Inventory.find({
            $expr: { $lt: ["$stockQuantity", "$lowStockThreshold"] },
        })
            .select("_id name category stockQuantity lowStockThreshold price isAvailable updatedAt")
            .sort({ category: 1, name: 1 })
            .lean();

        return res.status(200).json({
            success: true,
            count: inventory.length,
            inventory,
        });
    } catch (err) {
        console.error("Get low-stock inventory error:", err?.message || err);
        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};
