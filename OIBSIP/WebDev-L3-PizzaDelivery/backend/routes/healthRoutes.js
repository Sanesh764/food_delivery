import express from "express";
import mongoose from "mongoose";

const router = express.Router();

const CONNECTION_STATES = {
    0: "Disconnected",
    1: "Connected",
    2: "Connecting",
    3: "Disconnecting",
};

router.get("/", (req, res) => {
    const readyState = mongoose.connection.readyState;
    const isConnected = readyState === 1;
    const dbStatus = CONNECTION_STATES[readyState] || "Unknown";

    res.status(isConnected ? 200 : 503).json({
        success: isConnected,
        message: "Pizza Delivery API is running",
        server: "OK",
        database: dbStatus,
    });
});

export default router;
