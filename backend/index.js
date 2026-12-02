import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import mongoose from "mongoose";
import database from "./config/db.js";
import healthRoutes from "./routes/healthRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import pizzaRoutes from "./routes/pizzaRoutes.js";
import inventoryRoutes from "./routes/inventoryRoutes.js";
import orderRoutes from "./routes/orderRoutes.js";
import paymentRoutes from "./routes/paymentRoutes.js";
import { startLowStockScheduler, stopLowStockScheduler } from "./jobs/lowStockScheduler.js";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

app.use("/api/health", healthRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/pizzas", pizzaRoutes);
app.use("/api/inventory", inventoryRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/payments", paymentRoutes);

const port = process.env.PORT || 8080;

let server = null;
let isShuttingDown = false;

const shutdown = async (signal) => {
    if (isShuttingDown) {
        return;
    }
    isShuttingDown = true;

    console.log(`Received ${signal}. Shutting down gracefully...`);
    let hasError = false;

    try {
        stopLowStockScheduler();
    } catch (err) {
        hasError = true;
        console.error("Error stopping low-stock scheduler:", err?.message || err);
    }

    if (server) {
        try {
            await new Promise((resolve, reject) => {
                server.close((err) => (err ? reject(err) : resolve()));
            });
        } catch (err) {
            hasError = true;
            console.error("Error closing HTTP server:", err?.message || err);
        }
    }

    if (mongoose.connection.readyState !== 0) {
        try {
            await mongoose.connection.close();
        } catch (err) {
            hasError = true;
            console.error("Error closing MongoDB connection:", err?.message || err);
        }
    }

    process.exit(hasError ? 1 : 0);
};

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

const startServer = async () => {
    try {
        await database();
        startLowStockScheduler();
        server = app.listen(port, () => {
            console.log("Server is listening on port", port);
        });
    } catch (err) {
        console.error("Failed to start server:", err);
        process.exit(1);
    }
};

startServer();
