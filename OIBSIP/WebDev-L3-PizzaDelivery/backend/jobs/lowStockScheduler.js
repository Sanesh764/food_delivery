import cron from "node-cron";
import { runLowStockAlertCheck } from "../services/lowStockAlertService.js";

const DEFAULT_CRON_SCHEDULE = "*/5 * * * *";

export const createLowStockScheduler = ({
    cronLib = cron,
    checkFn = runLowStockAlertCheck,
} = {}) => {
    let activeTask = null;

    const start = () => {
        if (activeTask) {
            return {
                started: false,
                reason: "already_running",
                task: activeTask,
            };
        }

        const rawSchedule = process.env.LOW_STOCK_CRON_SCHEDULE?.trim();
        const schedule = rawSchedule || DEFAULT_CRON_SCHEDULE;

        if (!cronLib.validate(schedule)) {
            console.error("Invalid LOW_STOCK_CRON_SCHEDULE expression; low-stock scheduler was not started.");
            return {
                started: false,
                reason: "invalid_schedule",
                schedule,
            };
        }

        activeTask = cronLib.schedule(schedule, async () => {
            try {
                await checkFn();
            } catch (err) {
                console.error("Scheduled low-stock check failed:", err?.message || "Unknown error");
            }
        });

        return {
            started: true,
            schedule,
            task: activeTask,
        };
    };

    const stop = () => {
        if (!activeTask) {
            return { stopped: false };
        }

        const taskToStop = activeTask;
        activeTask = null;

        if (typeof taskToStop.stop === "function") {
            taskToStop.stop();
        }
        if (typeof taskToStop.destroy === "function") {
            taskToStop.destroy();
        }

        return { stopped: true };
    };

    return { start, stop };
};

const defaultScheduler = createLowStockScheduler();

export const startLowStockScheduler = () => defaultScheduler.start();
export const stopLowStockScheduler = () => defaultScheduler.stop();
