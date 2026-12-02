import bcrypt from "bcryptjs";
import dotenv from "dotenv";
import mongoose from "mongoose";
import database from "../config/db.js";
import Inventory from "../modules/Inventory.js";
import Pizza from "../modules/Pizza.js";
import User from "../modules/User.js";

dotenv.config();

const SALT_ROUNDS = 10;
const EMAIL_REGEX = /^\S+@\S+\.\S+$/;

const PIZZAS = [
    {
        name: "Margherita",
        description: "Crushed San Marzano tomatoes, fior di latte mozzarella, fresh sweet basil, and extra-virgin olive oil.",
        category: "Classic",
        price: 349,
        imageUrl: "/images/pizzas/margherita.webp",
        isAvailable: true,
    },
    {
        name: "Pepperoni",
        description: "Crisp cup-and-char pepperoni slices over house tomato sauce and golden mozzarella.",
        category: "Non-Veg",
        price: 529,
        imageUrl: "/images/pizzas/pepperoni.webp",
        isAvailable: true,
    },
    {
        name: "Garden Veg",
        description: "Baby spinach, roasted zucchini, sweet corn, and fresh basil on a light sourdough crust.",
        category: "Veg",
        price: 399,
        imageUrl: "/images/pizzas/garden-veg.webp",
        isAvailable: true,
    },
    {
        name: "Mushroom Delight",
        description: "Wood-roasted cremini mushrooms, garlic herb butter, thyme, and creamy fior di latte.",
        category: "Veg",
        price: 439,
        imageUrl: "/images/pizzas/mushroom-delight.webp",
        isAvailable: true,
    },
    {
        name: "Roasted Garlic & Tomato",
        description: "Slow-confit garlic cloves, blistered cherry tomatoes, oregano, and sea salt.",
        category: "Classic",
        price: 379,
        imageUrl: "/images/pizzas/roasted-garlic-tomato.webp",
        isAvailable: true,
    },
    {
        name: "Truffle Funghi Bianca",
        description: "Wild forest mushrooms, roasted garlic cream, thyme, and aged parmesan.",
        category: "Chef Special",
        price: 569,
        imageUrl: "/images/pizzas/pizza_1.webp",
        isAvailable: true,
    },
    {
        name: "Calabrese Chili & Honey",
        description: "Crisp pepperoni cups, crushed Calabrian chilies, mozzarella, and hot honey drizzle.",
        category: "Non-Veg",
        price: 549,
        imageUrl: "/images/pizzas/pizza_2.jpg",
        isAvailable: true,
    },
    {
        name: "Burrata & Heirloom Tomato",
        description: "Creamy burrata, sweet cherry tomatoes, fresh basil leaves, and Tuscan olive oil.",
        category: "Chef Special",
        price: 589,
        imageUrl: "/images/pizzas/pizza_3.avif",
        isAvailable: true,
    },
    {
        name: "Sicilian Caponata Veg",
        description: "Charred eggplant, sweet bell peppers, capers, and tangy tomato passata.",
        category: "Veg",
        price: 459,
        imageUrl: "/images/pizzas/pizza_4.jpg",
        isAvailable: true,
    },
    {
        name: "Smoked Chicken Pesto",
        description: "Wood-roasted chicken, Genovese basil pesto, pine nuts, and fior di latte.",
        category: "Non-Veg",
        price: 539,
        imageUrl: "/images/pizzas/pizza_6.avif",
        isAvailable: true,
    },
    {
        name: "Artichoke & Spinach Florentine",
        description: "Marinated artichoke hearts, baby spinach, garlic confit, and ricotta-mozzarella blend.",
        category: "Veg",
        price: 469,
        imageUrl: "/images/pizzas/pizza_7.jpg",
        isAvailable: true,
    },
    {
        name: "Rustica Sausage & Peppers",
        description: "Spiced Italian-style chicken sausage, roasted bell peppers, and caramelized onions.",
        category: "Non-Veg",
        price: 559,
        imageUrl: "/images/pizzas/pizza_8.jpg",
        isAvailable: true,
    },
    {
        name: "Caramelized Onion & Gorgonzola",
        description: "Sweet balsamic-glazed onions, tangy blue cheese, mozzarella, and fresh rosemary.",
        category: "Chef Special",
        price: 529,
        imageUrl: "/images/pizzas/pizza_9.avif",
        isAvailable: true,
    },
    {
        name: "Tandoori Paneer Supreme",
        description: "Smoky tandoori paneer, pickled red onions, crisp capsicum, and coriander.",
        category: "Chef Special",
        price: 499,
        imageUrl: "/images/pizzas/pizza_10.avif",
        isAvailable: true,
    },
    {
        name: "Napoli Marinara Classica",
        description: "Crushed San Marzano tomatoes, sliced garlic, wild oregano, and cold-pressed olive oil.",
        category: "Classic",
        price: 329,
        imageUrl: "/images/pizzas/pizza_11.avif",
        isAvailable: true,
    },
];

const INVENTORY_ITEMS = [
    // 5 Bases
    { name: "72-Hour Sourdough Base", category: "base", price: 140, stockQuantity: 120, lowStockThreshold: 20 },
    { name: "Classic Hand-Tossed Base", category: "base", price: 110, stockQuantity: 150, lowStockThreshold: 20 },
    { name: "Thin Roman Crisp Base", category: "base", price: 120, stockQuantity: 130, lowStockThreshold: 20 },
    { name: "Whole Wheat Artisanal Base", category: "base", price: 130, stockQuantity: 100, lowStockThreshold: 20 },
    { name: "Cheese-Stuffed Crust Base", category: "base", price: 170, stockQuantity: 90, lowStockThreshold: 20 },

    // 5 Sauces
    { name: "San Marzano Tomato Sauce", category: "sauce", price: 55, stockQuantity: 140, lowStockThreshold: 20 },
    { name: "Spicy Arrabbiata Sauce", category: "sauce", price: 65, stockQuantity: 110, lowStockThreshold: 20 },
    { name: "Roasted Garlic Alfredo Sauce", category: "sauce", price: 70, stockQuantity: 100, lowStockThreshold: 20 },
    { name: "Basil Pesto Sauce", category: "sauce", price: 80, stockQuantity: 95, lowStockThreshold: 20 },
    { name: "Smoky BBQ Sauce", category: "sauce", price: 65, stockQuantity: 105, lowStockThreshold: 20 },

    // 5 Cheeses
    { name: "Fior di Latte Mozzarella", category: "cheese", price: 95, stockQuantity: 130, lowStockThreshold: 20 },
    { name: "Aged Cheddar Blend", category: "cheese", price: 85, stockQuantity: 120, lowStockThreshold: 20 },
    { name: "Parmigiano Reggiano", category: "cheese", price: 110, stockQuantity: 100, lowStockThreshold: 20 },
    { name: "Smoked Scamorza", category: "cheese", price: 105, stockQuantity: 90, lowStockThreshold: 20 },
    { name: "Creamy Bocconcini", category: "cheese", price: 120, stockQuantity: 95, lowStockThreshold: 20 },

    // 10 Vegetables
    { name: "Sweet Basil Leaves", category: "vegetable", price: 30, stockQuantity: 150, lowStockThreshold: 20 },
    { name: "Kalamata Black Olives", category: "vegetable", price: 50, stockQuantity: 120, lowStockThreshold: 20 },
    { name: "Charred Bell Peppers", category: "vegetable", price: 45, stockQuantity: 130, lowStockThreshold: 20 },
    { name: "Cremini Mushrooms", category: "vegetable", price: 60, stockQuantity: 110, lowStockThreshold: 20 },
    { name: "Pickled Jalapeños", category: "vegetable", price: 40, stockQuantity: 140, lowStockThreshold: 20 },
    { name: "Golden Sweet Corn", category: "vegetable", price: 35, stockQuantity: 150, lowStockThreshold: 20 },
    { name: "Caramelized Red Onions", category: "vegetable", price: 35, stockQuantity: 140, lowStockThreshold: 20 },
    { name: "Sun-Dried Tomatoes", category: "vegetable", price: 65, stockQuantity: 100, lowStockThreshold: 20 },
    { name: "Baby Spinach", category: "vegetable", price: 40, stockQuantity: 120, lowStockThreshold: 20 },
    { name: "Roasted Zucchini", category: "vegetable", price: 45, stockQuantity: 110, lowStockThreshold: 20 },
];

async function upsertPizzas() {
    let created = 0;
    let updated = 0;

    for (const pizza of PIZZAS) {
        const result = await Pizza.updateOne(
            { name: pizza.name },
            { $set: pizza },
            { upsert: true, runValidators: true }
        );
        if (result.upsertedCount > 0) {
            created += 1;
        } else if (result.matchedCount > 0) {
            updated += 1;
        }
    }

    return { created, updated };
}

async function upsertInventory() {
    let created = 0;
    let updated = 0;

    for (const item of INVENTORY_ITEMS) {
        const doc = {
            ...item,
            isAvailable: true,
            lowStockAlertSent: false,
            lowStockAlertSentAt: null,
        };

        const result = await Inventory.updateOne(
            { name: item.name, category: item.category },
            { $set: doc },
            { upsert: true, runValidators: true }
        );
        if (result.upsertedCount > 0) {
            created += 1;
        } else if (result.matchedCount > 0) {
            updated += 1;
        }
    }

    return { created, updated };
}

async function seedOptionalAdmin() {
    const rawEmail = process.env.SEED_ADMIN_EMAIL?.trim();
    const rawPassword = process.env.SEED_ADMIN_PASSWORD;

    if (!rawEmail || !rawPassword) {
        return "skipped (SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD not supplied)";
    }

    const email = rawEmail.toLowerCase();
    if (!EMAIL_REGEX.test(email)) {
        throw new Error("SEED_ADMIN_EMAIL is not a valid email address");
    }
    if (typeof rawPassword !== "string" || rawPassword.length < 6) {
        throw new Error("SEED_ADMIN_PASSWORD must be at least 6 characters long");
    }

    const existingUser = await User.findOne({ email }).select("_id role").lean();
    if (existingUser) {
        if (existingUser.role !== "admin") {
            throw new Error(
                "Refusing to promote an existing non-admin user to admin. Use a different SEED_ADMIN_EMAIL."
            );
        }
        return "unchanged (admin account already exists)";
    }

    const hashedPassword = await bcrypt.hash(rawPassword, SALT_ROUNDS);
    await User.create({
        name: "Forno & Foglia Admin",
        email,
        password: hashedPassword,
        role: "admin",
        emailVerified: true,
    });

    return "created";
}

async function run() {
    if (process.env.NODE_ENV === "production") {
        console.error("Refusing to run demo seed script in production (NODE_ENV=production).");
        process.exit(1);
    }

    if (process.env.SEED_DEMO_DATA !== "true") {
        console.error("Refusing to seed: set SEED_DEMO_DATA=true to execute seedDemoData.");
        process.exit(1);
    }

    await database();

    try {
        const pizzaCounts = await upsertPizzas();
        const inventoryCounts = await upsertInventory();
        const adminStatus = await seedOptionalAdmin();

        console.log("Demo seed completed:");
        console.log(`- Pizzas: ${pizzaCounts.created} created, ${pizzaCounts.updated} updated`);
        console.log(
            `- Inventory: ${inventoryCounts.created} created, ${inventoryCounts.updated} updated`
        );
        console.log(`- Optional Admin: ${adminStatus}`);
    } finally {
        await mongoose.connection.close();
    }
}

run().catch((err) => {
    console.error("Demo seed failed:", err?.message || "Unexpected error");
    process.exit(1);
});
