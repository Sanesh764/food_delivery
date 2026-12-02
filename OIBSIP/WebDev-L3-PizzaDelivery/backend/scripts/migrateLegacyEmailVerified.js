import dotenv from "dotenv";
import mongoose from "mongoose";
import database from "../config/db.js";
import User from "../modules/User.js";

dotenv.config();

async function run() {
    await database();
    try {
        const result = await User.updateMany(
            { emailVerified: { $exists: false } },
            { $set: { emailVerified: true } }
        );
        console.log(
            `Legacy emailVerified migration complete: matched=${result.matchedCount}, modified=${result.modifiedCount}`
        );
    } finally {
        await mongoose.connection.close();
    }
}

run().catch((err) => {
    console.error("Legacy migration failed:", err?.message || err);
    process.exit(1);
});
