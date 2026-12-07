import cron from "node-cron";
import { tick } from "./outreach";

const g = globalThis as unknown as { __kindredCron?: boolean };

/** Runs every minute: scheduled sends, bounce retries, day 7/14/21 follow-ups. */
export function startScheduler() {
  if (g.__kindredCron || process.env.ENABLE_CRON === "false") return;
  g.__kindredCron = true;
  cron.schedule("* * * * *", async () => {
    try {
      const r = await tick();
      if (r.sent || r.retried || r.followUps) console.log("[cron]", r);
    } catch (e) {
      console.error("[cron] tick failed", e);
    }
  });
  console.log("[cron] follow-up scheduler started");
}
