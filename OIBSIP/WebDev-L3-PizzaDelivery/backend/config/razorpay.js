import Razorpay from "razorpay";

export class RazorpayConfigError extends Error {
    constructor(message, status = 503) {
        super(message);
        this.name = "RazorpayConfigError";
        this.status = status;
    }
}

export const getRazorpayCredentials = () => {
    const keyId = process.env.RAZORPAY_KEY_ID?.trim();
    const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();

    if (!keyId || !keySecret) {
        throw new RazorpayConfigError("Payment gateway credentials are not configured", 503);
    }

    if (!keyId.startsWith("rzp_test_")) {
        throw new RazorpayConfigError("Only Razorpay test-mode keys are supported", 503);
    }

    return { keyId, keySecret };
};

export const getRazorpayClient = () => {
    const { keyId, keySecret } = getRazorpayCredentials();
    return new Razorpay({
        key_id: keyId,
        key_secret: keySecret,
    });
};
