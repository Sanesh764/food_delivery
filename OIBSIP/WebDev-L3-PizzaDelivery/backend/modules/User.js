import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: [true, "Name is required"],
            trim: true,
        },
        email: {
            type: String,
            required: [true, "Email is required"],
            unique: true,
            lowercase: true,
            trim: true,
            match: [/^\S+@\S+\.\S+$/, "Please provide a valid email address"],
        },
        password: {
            type: String,
            required: [true, "Password is required"],
            minlength: [6, "Password must be at least 6 characters long"],
        },
        role: {
            type: String,
            enum: ["customer", "admin"],
            default: "customer",
        },
        emailVerified: {
            type: Boolean,
            default: false,
        },
        emailVerificationTokenHash: {
            type: String,
            default: null,
            select: false,
        },
        emailVerificationExpiresAt: {
            type: Date,
            default: null,
            select: false,
        },
        passwordResetTokenHash: {
            type: String,
            default: null,
            select: false,
        },
        passwordResetExpiresAt: {
            type: Date,
            default: null,
            select: false,
        },
    },
    {
        timestamps: true,
    }
);

const User = mongoose.models.User || mongoose.model("User", userSchema);

export default User;
