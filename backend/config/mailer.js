import nodemailer from "nodemailer";

let cachedTransporter = null;
let cachedConfigKey = null;

const parseBoolean = (raw) => {
    if (raw === undefined || raw === null) return false;
    const normalized = String(raw).trim().toLowerCase();
    if (normalized === "" || normalized === "false") return false;
    if (normalized === "true") return true;
    return null;
};

const parsePort = (raw) => {
    if (raw === undefined || raw === null || String(raw).trim() === "") {
        return 587;
    }
    const str = String(raw).trim();
    if (!/^\d+$/.test(str)) return null;
    const port = Number(str);
    return Number.isInteger(port) && port >= 1 && port <= 65535 ? port : null;
};

export const getMailerConfig = () => {
    const host = process.env.SMTP_HOST?.trim();
    const user = process.env.SMTP_USER?.trim();
    const pass = process.env.SMTP_PASS?.trim();
    const from = process.env.EMAIL_FROM?.trim();
    const port = parsePort(process.env.SMTP_PORT);
    const secure = parseBoolean(process.env.SMTP_SECURE);

    if (!host || !user || !pass || !from || port === null || secure === null) {
        return null;
    }

    return {
        host,
        port,
        secure,
        auth: { user, pass },
        from,
    };
};

export const isMailerConfigured = () => getMailerConfig() !== null;

export const getMailerTransporter = () => {
    const config = getMailerConfig();
    if (!config) {
        return null;
    }

    const configKey = `${config.host}|${config.port}|${config.secure}|${config.auth.user}|${config.from}`;
    if (cachedTransporter && cachedConfigKey === configKey) {
        return cachedTransporter;
    }

    cachedTransporter = nodemailer.createTransport({
        host: config.host,
        port: config.port,
        secure: config.secure,
        auth: config.auth,
    });
    cachedConfigKey = configKey;

    return cachedTransporter;
};

export const verifyMailerConnection = async () => {
    const transporter = getMailerTransporter();
    if (!transporter) {
        return {
            configured: false,
            verified: false,
            message: "SMTP mailer is not configured",
        };
    }

    try {
        await transporter.verify();
        return {
            configured: true,
            verified: true,
            message: "SMTP connection verified",
        };
    } catch (err) {
        console.error("SMTP verification failed:", err?.message || "Connection error");
        return {
            configured: true,
            verified: false,
            message: "SMTP connection verification failed",
        };
    }
};
