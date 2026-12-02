import Pizza from "../modules/Pizza.js";

export const getAllPizzas = async (req, res) => {
    try {
        const pizzas = await Pizza.find({ isAvailable: true })
            .select("_id name description price imageUrl category isAvailable")
            .sort({ createdAt: -1 })
            .lean();

        return res.status(200).json({
            success: true,
            count: pizzas.length,
            pizzas,
        });
    } catch (err) {
        console.error("Get all pizzas error:", err);
        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};

export const createPizza = async (req, res) => {
    try {
        const { name, description, price, imageUrl, category, isAvailable } = req.body || {};

        if (typeof name !== "string" || !name.trim()) {
            return res.status(400).json({
                success: false,
                message: "Name is required",
            });
        }

        if (typeof description !== "string" || !description.trim()) {
            return res.status(400).json({
                success: false,
                message: "Description is required",
            });
        }

        if (typeof price !== "number" || !Number.isFinite(price) || price < 1) {
            return res.status(400).json({
                success: false,
                message: "Price must be a valid number of at least 1",
            });
        }

        if (imageUrl !== undefined && typeof imageUrl !== "string") {
            return res.status(400).json({
                success: false,
                message: "Image URL must be a string",
            });
        }

        if (category !== undefined && (typeof category !== "string" || !category.trim())) {
            return res.status(400).json({
                success: false,
                message: "Category must be a non-empty string",
            });
        }

        if (isAvailable !== undefined && typeof isAvailable !== "boolean") {
            return res.status(400).json({
                success: false,
                message: "isAvailable must be a boolean",
            });
        }

        const pizzaData = {
            name: name.trim(),
            description: description.trim(),
            price,
            imageUrl: imageUrl !== undefined ? imageUrl.trim() : "",
            category: category !== undefined ? category.trim() : "Regular",
            isAvailable: isAvailable !== undefined ? isAvailable : true,
        };

        const pizza = await Pizza.create(pizzaData);

        return res.status(201).json({
            success: true,
            message: "Pizza created successfully",
            pizza: {
                _id: pizza._id,
                name: pizza.name,
                description: pizza.description,
                price: pizza.price,
                imageUrl: pizza.imageUrl,
                category: pizza.category,
                isAvailable: pizza.isAvailable,
            },
        });
    } catch (err) {
        if (err?.name === "ValidationError") {
            return res.status(400).json({
                success: false,
                message: "Invalid pizza data",
            });
        }

        console.error("Create pizza error:", err);
        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};
