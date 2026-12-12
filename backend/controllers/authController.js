import bcrypt from "bcryptjs";
import crypto from "crypto";
import jwt from "jsonwebtoken";
import { getMailerConfig, getMailerTransporter } from "../config/mailer.js";
import User from "../modules/User.js";
import { buildEmailVerificationEmail } from "../services/emailVerificationEmail.js";
import { buildPasswordResetEmail } from "../services/passwordResetEmail.js";

const EMAIL_REGEX = /^\S+@\S+\.\S+$/;
const SALT_ROUNDS = 10;
const RESET_TOKEN_TTL_MS = 15 * 60 * 1000;
const EMAIL_VERIFICATION_TTL_MS = 24 * 60 * 60 * 1000;
const GENERIC_FORGOT_PASSWORD_MESSAGE =
    "If an account with that email exists, a password reset link has been sent.";
const GENERIC_RESEND_VERIFICATION_MESSAGE =
    "If an unverified account with that email exists, a new verification link has been sent.";

const hashToken = (rawToken) =>
    crypto.createHash("sha256").update(rawToken).digest("hex");

const getFrontendBaseUrl = () =>
    (process.env.FRONTEND_URL || "http://localhost:5173").trim().replace(/\/+$/, "");

export const registerHandler =
    ({ getTransporter = getMailerTransporter, getConfig = getMailerConfig } = {}) =>
    async (req, res) => {
        let createdUserId = null;
        try {
            const { name, email, password } = req.body || {};

            if (typeof name !== "string" || !name.trim()) {
                return res.status(400).json({
                    success: false,
                    message: "Name is required",
                });
            }

            if (typeof email !== "string" || !email.trim()) {
                return res.status(400).json({
                    success: false,
                    message: "Email is required",
                });
            }

            const normalizedEmail = email.trim().toLowerCase();
            if (!EMAIL_REGEX.test(normalizedEmail)) {
                return res.status(400).json({
                    success: false,
                    message: "Please provide a valid email address",
                });
            }

            if (typeof password !== "string" || password.length === 0) {
                return res.status(400).json({
                    success: false,
                    message: "Password is required",
                });
            }

            if (password.length < 6) {
                return res.status(400).json({
                    success: false,
                    message: "Password must be at least 6 characters long",
                });
            }

            const existingUser = await User.findOne({ email: normalizedEmail });
            if (existingUser) {
                return res.status(409).json({
                    success: false,
                    message: "An account with this email already exists",
                });
            }

            const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);
            const rawToken = crypto.randomBytes(32).toString("hex");
            const tokenHash = hashToken(rawToken);
            const expiresAt = new Date(Date.now() + EMAIL_VERIFICATION_TTL_MS);

            const user = await User.create({
                name: name.trim(),
                email: normalizedEmail,
                password: hashedPassword,
                role: "customer",
                emailVerified: false,
                emailVerificationTokenHash: tokenHash,
                emailVerificationExpiresAt: expiresAt,
            });
            createdUserId = user._id;

            const verifyUrl = `${getFrontendBaseUrl()}/verify-email?token=${encodeURIComponent(rawToken)}`;
            const transporter = getTransporter();
            const mailerConfig = getConfig();
            const fromAddress = mailerConfig?.from || process.env.EMAIL_FROM?.trim();

            if (!transporter || !fromAddress) {
                await User.deleteOne({ _id: user._id });
                console.error("Registration verification email error: Mailer is not configured");
                return res.status(503).json({
                    success: false,
                    message: "Unable to send verification email. Please try registering again.",
                });
            }

            const { subject, text, html } = buildEmailVerificationEmail({
                recipientName: user.name,
                verifyUrl,
                expiresInHours: 24,
            });

            try {
                await transporter.sendMail({
                    from: fromAddress,
                    to: user.email,
                    subject,
                    text,
                    html,
                });
            } catch (mailErr) {
                await User.deleteOne({ _id: user._id });
                console.error(
                    "Registration verification email delivery failed:",
                    mailErr?.message || "Mail delivery error"
                );
                return res.status(503).json({
                    success: false,
                    message: "Unable to send verification email. Please try registering again.",
                });
            }

            return res.status(201).json({
                success: true,
                message:
                    "Account created! Please check your email to verify your account before signing in.",
                user: {
                    _id: user._id,
                    name: user.name,
                    email: user.email,
                    role: user.role,
                    emailVerified: user.emailVerified,
                },
            });
        } catch (err) {
            if (createdUserId) {
                try {
                    await User.deleteOne({ _id: createdUserId });
                } catch {
                    // Best-effort cleanup
                }
            }

            if (err?.code === 11000) {
                return res.status(409).json({
                    success: false,
                    message: "An account with this email already exists",
                });
            }

            if (err?.name === "ValidationError") {
                return res.status(400).json({
                    success: false,
                    message: "Invalid registration data",
                });
            }

            console.error("Registration error:", err?.message || "Unexpected error");
            return res.status(500).json({
                success: false,
                message: "Internal server error",
            });
        }
    };

export const register = registerHandler();

export const login = async (req, res) => {
    try {
        const { email, password } = req.body || {};

        if (typeof email !== "string" || !email.trim()) {
            return res.status(400).json({
                success: false,
                message: "Email is required",
            });
        }

        const normalizedEmail = email.trim().toLowerCase();
        if (!EMAIL_REGEX.test(normalizedEmail)) {
            return res.status(400).json({
                success: false,
                message: "Please provide a valid email address",
            });
        }

        if (typeof password !== "string" || password.length === 0) {
            return res.status(400).json({
                success: false,
                message: "Password is required",
            });
        }

        const user = await User.findOne({ email: normalizedEmail });
        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password",
            });
        }

        if (typeof user.password !== "string" || !user.password) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password",
            });
        }

        const isPasswordValid = await bcrypt.compare(password, user.password);
        if (!isPasswordValid) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password",
            });
        }

        if (user.role === "customer" && user.emailVerified === false) {
            return res.status(403).json({
                success: false,
                code: "EMAIL_NOT_VERIFIED",
                message: "Please verify your email address before signing in.",
            });
        }

        const jwtSecret = process.env.JWT_SECRET;
        if (!jwtSecret) {
            console.error("Login error: JWT_SECRET is not configured");
            return res.status(500).json({
                success: false,
                message: "Internal server error",
            });
        }

        const token = jwt.sign(
            { userId: user._id, role: user.role },
            jwtSecret,
            { expiresIn: process.env.JWT_EXPIRES_IN || "1d" }
        );

        return res.status(200).json({
            success: true,
            message: "Login successful",
            token,
            user: {
                _id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
            },
        });
    } catch (err) {
        console.error("Login error:", err);
        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};

const hashResetToken = (rawToken) => hashToken(rawToken);

export const forgotPasswordHandler =
    ({ getTransporter = getMailerTransporter, getConfig = getMailerConfig } = {}) =>
    async (req, res) => {
        try {
            const { email } = req.body || {};

            if (typeof email !== "string" || !email.trim()) {
                return res.status(400).json({
                    success: false,
                    message: "Email is required",
                });
            }

            const normalizedEmail = email.trim().toLowerCase();
            if (!EMAIL_REGEX.test(normalizedEmail)) {
                return res.status(400).json({
                    success: false,
                    message: "Please provide a valid email address",
                });
            }

            const user = await User.findOne({ email: normalizedEmail });
            if (!user) {
                return res.status(200).json({
                    success: true,
                    message: GENERIC_FORGOT_PASSWORD_MESSAGE,
                });
            }

            const rawToken = crypto.randomBytes(32).toString("hex");
            const tokenHash = hashResetToken(rawToken);
            const expiresAt = new Date(Date.now() + RESET_TOKEN_TTL_MS);

            await User.updateOne(
                { _id: user._id },
                {
                    $set: {
                        passwordResetTokenHash: tokenHash,
                        passwordResetExpiresAt: expiresAt,
                    },
                }
            );

            const frontendUrl = (process.env.FRONTEND_URL || "http://localhost:5173")
                .trim()
                .replace(/\/+$/, "");
            const resetUrl = `${frontendUrl}/reset-password?token=${encodeURIComponent(rawToken)}`;

            const transporter = getTransporter();
            const mailerConfig = getConfig();
            const fromAddress = mailerConfig?.from || process.env.EMAIL_FROM?.trim();

            if (!transporter || !fromAddress) {
                await User.updateOne(
                    { _id: user._id },
                    {
                        $set: {
                            passwordResetTokenHash: null,
                            passwordResetExpiresAt: null,
                        },
                    }
                );
                console.error("Forgot password error: Email transporter is not configured");
                return res.status(200).json({
                    success: true,
                    message: GENERIC_FORGOT_PASSWORD_MESSAGE,
                });
            }

            const { subject, text, html } = buildPasswordResetEmail({
                recipientName: user.name,
                resetUrl,
                expiresInMinutes: 15,
            });

            try {
                await transporter.sendMail({
                    from: fromAddress,
                    to: user.email,
                    subject,
                    text,
                    html,
                });
            } catch (mailErr) {
                await User.updateOne(
                    { _id: user._id },
                    {
                        $set: {
                            passwordResetTokenHash: null,
                            passwordResetExpiresAt: null,
                        },
                    }
                );
                console.error(
                    "Forgot password email delivery failed:",
                    mailErr?.message || "Mail delivery error"
                );
            }

            return res.status(200).json({
                success: true,
                message: GENERIC_FORGOT_PASSWORD_MESSAGE,
            });
        } catch (err) {
            console.error("Forgot password error:", err?.message || "Unexpected error");
            return res.status(500).json({
                success: false,
                message: "Internal server error",
            });
        }
    };

export const forgotPassword = forgotPasswordHandler();

export const resetPassword = async (req, res) => {
    try {
        const { token, newPassword } = req.body || {};

        if (typeof token !== "string" || !token.trim()) {
            return res.status(400).json({
                success: false,
                message: "Reset token is required",
            });
        }

        if (typeof newPassword !== "string" || newPassword.length === 0) {
            return res.status(400).json({
                success: false,
                message: "New password is required",
            });
        }

        if (newPassword.length < 6) {
            return res.status(400).json({
                success: false,
                message: "Password must be at least 6 characters long",
            });
        }

        const tokenHash = hashResetToken(token.trim());
        const now = new Date();

        const user = await User.findOne({
            passwordResetTokenHash: tokenHash,
            passwordResetExpiresAt: { $gt: now },
        }).select("_id");

        if (!user) {
            return res.status(400).json({
                success: false,
                message: "Invalid or expired password reset token",
            });
        }

        const hashedPassword = await bcrypt.hash(newPassword, SALT_ROUNDS);

        const updatedUser = await User.findOneAndUpdate(
            {
                _id: user._id,
                passwordResetTokenHash: tokenHash,
                passwordResetExpiresAt: { $gt: new Date() },
            },
            {
                $set: {
                    password: hashedPassword,
                    passwordResetTokenHash: null,
                    passwordResetExpiresAt: null,
                },
            },
            { returnDocument: "after" }
        ).select("_id");

        if (!updatedUser) {
            return res.status(400).json({
                success: false,
                message: "Invalid or expired password reset token",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Password has been reset successfully. You can now sign in with your new password.",
        });
    } catch (err) {
        console.error("Reset password error:", err?.message || "Unexpected error");
        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};

export const verifyEmail = async (req, res) => {
    try {
        const { token } = req.body || {};

        if (typeof token !== "string" || !token.trim()) {
            return res.status(400).json({
                success: false,
                message: "Verification token is required",
            });
        }

        const tokenHash = hashToken(token.trim());
        const now = new Date();

        const updatedUser = await User.findOneAndUpdate(
            {
                emailVerificationTokenHash: tokenHash,
                emailVerificationExpiresAt: { $gt: now },
            },
            {
                $set: {
                    emailVerified: true,
                    emailVerificationTokenHash: null,
                    emailVerificationExpiresAt: null,
                },
            },
            { returnDocument: "after" }
        ).select("_id");

        if (!updatedUser) {
            return res.status(400).json({
                success: false,
                message: "Invalid or expired verification link",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Email verified successfully. You can now sign in.",
        });
    } catch (err) {
        console.error("Email verification error:", err?.message || "Unexpected error");
        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};

export const resendVerificationHandler =
    ({ getTransporter = getMailerTransporter, getConfig = getMailerConfig } = {}) =>
    async (req, res) => {
        try {
            const { email } = req.body || {};

            if (typeof email !== "string" || !email.trim()) {
                return res.status(400).json({
                    success: false,
                    message: "Email is required",
                });
            }

            const normalizedEmail = email.trim().toLowerCase();
            if (!EMAIL_REGEX.test(normalizedEmail)) {
                return res.status(400).json({
                    success: false,
                    message: "Please provide a valid email address",
                });
            }

            const user = await User.findOne({ email: normalizedEmail });
            if (!user || user.emailVerified !== false) {
                return res.status(200).json({
                    success: true,
                    message: GENERIC_RESEND_VERIFICATION_MESSAGE,
                });
            }

            const rawToken = crypto.randomBytes(32).toString("hex");
            const tokenHash = hashToken(rawToken);
            const expiresAt = new Date(Date.now() + EMAIL_VERIFICATION_TTL_MS);

            await User.updateOne(
                { _id: user._id },
                {
                    $set: {
                        emailVerificationTokenHash: tokenHash,
                        emailVerificationExpiresAt: expiresAt,
                    },
                }
            );

            const verifyUrl = `${getFrontendBaseUrl()}/verify-email?token=${encodeURIComponent(rawToken)}`;
            const transporter = getTransporter();
            const mailerConfig = getConfig();
            const fromAddress = mailerConfig?.from || process.env.EMAIL_FROM?.trim();

            if (!transporter || !fromAddress) {
                await User.updateOne(
                    { _id: user._id },
                    {
                        $set: {
                            emailVerificationTokenHash: null,
                            emailVerificationExpiresAt: null,
                        },
                    }
                );
                console.error("Resend verification error: Mailer is not configured");
                return res.status(200).json({
                    success: true,
                    message: GENERIC_RESEND_VERIFICATION_MESSAGE,
                });
            }

            const { subject, text, html } = buildEmailVerificationEmail({
                recipientName: user.name,
                verifyUrl,
                expiresInHours: 24,
            });

            try {
                await transporter.sendMail({
                    from: fromAddress,
                    to: user.email,
                    subject,
                    text,
                    html,
                });
            } catch (mailErr) {
                await User.updateOne(
                    { _id: user._id },
                    {
                        $set: {
                            emailVerificationTokenHash: null,
                            emailVerificationExpiresAt: null,
                        },
                    }
                );
                console.error(
                    "Resend verification email failed:",
                    mailErr?.message || "Mail delivery error"
                );
            }

            return res.status(200).json({
                success: true,
                message: GENERIC_RESEND_VERIFICATION_MESSAGE,
            });
        } catch (err) {
            console.error("Resend verification error:", err?.message || "Unexpected error");
            return res.status(500).json({
                success: false,
                message: "Internal server error",
            });
        }
    };

export const resendVerification = resendVerificationHandler();
