import { getMailerTransporter, isMailerConfigured } from "../config/mailer.js";
import Inventory from "../modules/Inventory.js";

const escapeHtml = (value) =>
    String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");

const buildAlertEmail = (items) => {
    const subject = "Low Stock Alert - Pizza Delivery System";

    const textLines = [
        "Low Stock Alert - Pizza Delivery System",
        "",
        "The following inventory items are below their configured low-stock threshold:",
        "",
        ...items.map(
            (item) =>
                `- ${item.name} (${item.category}): ${item.stockQuantity} remaining (threshold: ${item.lowStockThreshold})`
        ),
    ];

    const rowsHtml = items
        .map(
            (item) =>
                `<tr>` +
                `<td>${escapeHtml(item.name)}</td>` +
                `<td>${escapeHtml(item.category)}</td>` +
                `<td>${escapeHtml(item.stockQuantity)}</td>` +
                `<td>${escapeHtml(item.lowStockThreshold)}</td>` +
                `</tr>`
        )
        .join("");

    const html =
        `<div>` +
        `<h2>Low Stock Alert - Pizza Delivery System</h2>` +
        `<p>The following inventory items are below their configured low-stock threshold:</p>` +
        `<table border="1" cellpadding="6" cellspacing="0">` +
        `<thead><tr><th>Ingredient</th><th>Category</th><th>Stock</th><th>Threshold</th></tr></thead>` +
        `<tbody>${rowsHtml}</tbody>` +
        `</table>` +
        `</div>`;

    return { subject, text: textLines.join("\n"), html };
};

let activeCheckPromise = null;

export const createLowStockAlertRunner = ({
    isConfigured = isMailerConfigured,
    getTransporter = getMailerTransporter,
} = {}) => {
    const executeCheck = async () => {
        if (!isConfigured()) {
            return {
                status: "skipped",
                reason: "SMTP mailer is not configured",
                alertedCount: 0,
            };
        }

        const adminEmail = process.env.ADMIN_NOTIFICATION_EMAIL?.trim();
        if (!adminEmail) {
            return {
                status: "skipped",
                reason: "ADMIN_NOTIFICATION_EMAIL is not configured",
                alertedCount: 0,
            };
        }

        const transporter = getTransporter();
        if (!transporter) {
            return {
                status: "skipped",
                reason: "SMTP transporter is unavailable",
                alertedCount: 0,
            };
        }

        const items = await Inventory.find({
            lowStockAlertSent: false,
            $expr: { $lt: ["$stockQuantity", "$lowStockThreshold"] },
        })
            .select("_id name category stockQuantity lowStockThreshold")
            .sort({ category: 1, name: 1 })
            .lean();

        if (items.length === 0) {
            return {
                status: "no_alerts",
                alertedCount: 0,
            };
        }

        const { subject, text, html } = buildAlertEmail(items);
        const from = process.env.EMAIL_FROM?.trim();

        try {
            await transporter.sendMail({
                from,
                to: adminEmail,
                subject,
                text,
                html,
            });
        } catch (err) {
            console.error("Low-stock alert email delivery failed:", err?.message || "Mail error");
            throw new Error("Failed to send low-stock alert email");
        }

        const itemIds = items.map((item) => item._id);
        const now = new Date();

        const updateResult = await Inventory.updateMany(
            {
                _id: { $in: itemIds },
                lowStockAlertSent: false,
                $expr: { $lt: ["$stockQuantity", "$lowStockThreshold"] },
            },
            {
                $set: {
                    lowStockAlertSent: true,
                    lowStockAlertSentAt: now,
                },
            }
        );

        return {
            status: "sent",
            alertedCount: updateResult.modifiedCount,
        };
    };

    return () => {
        if (activeCheckPromise) {
            return activeCheckPromise;
        }

        activeCheckPromise = executeCheck().finally(() => {
            activeCheckPromise = null;
        });

        return activeCheckPromise;
    };
};

export const runLowStockAlertCheck = createLowStockAlertRunner();
