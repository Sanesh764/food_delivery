import jwt from "jsonwebtoken";
import mongoose from "mongoose";

const ALLOWED_ROLES = ["customer", "admin"];

export const protect = (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || typeof authHeader !== "string") {
            return res.status(401).json({
                success: false,
                message: "Authorization token is missing",
            });
        }

        const parts = authHeader.trim().split(/\s+/);
        if (parts.length !== 2 || parts[0] !== "Bearer" || !parts[1]) {
            return res.status(401).json({
                success: false,
                message: "Malformed authorization header",
            });
        }

        const token = parts[1];
        const jwtSecret = process.env.JWT_SECRET;

        if (!jwtSecret) {
            console.error("Auth middleware error: JWT_SECRET is not configured");
            return res.status(500).json({
                success: false,
                message: "Internal server error",
            });
        }

        const decoded = jwt.verify(token, jwtSecret);

        if (
            !decoded ||
            typeof decoded !== "object" ||
            !decoded.userId ||
            !mongoose.Types.ObjectId.isValid(decoded.userId) ||
            !ALLOWED_ROLES.includes(decoded.role)
        ) {
            return res.status(401).json({
                success: false,
                message: "Invalid token",
            });
        }

        req.user = {
            userId: decoded.userId,
            role: decoded.role,
        };

        return next();
    } catch (err) {
        if (err?.name === "TokenExpiredError") {
            return res.status(401).json({
                success: false,
                message: "Token has expired",
            });
        }

        if (err?.name === "JsonWebTokenError" || err?.name === "NotBeforeError") {
            return res.status(401).json({
                success: false,
                message: "Invalid token",
            });
        }

        console.error("Auth middleware error:", err);
        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};

export const adminOnly = (req, res, next) => {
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

    return next();
};
