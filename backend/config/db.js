import mongoose from "mongoose";

const database = async () => {
    const dbURL = process.env.MONGODB_URL;

    if (!dbURL) {
        throw new Error("MONGODB_URL is not defined in environment variables");
    }

    try {
        await mongoose.connect(dbURL);
        console.log("Database connected successfully");
    } catch (err) {
        console.error("Database connection failed:", err);
        throw err;
    }
};

export default database;


