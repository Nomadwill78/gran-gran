// "One issue per day" resets at midnight Central time.
export function todayKey(): string {
  return new Date().toLocaleDateString("en-CA", { timeZone: "America/Chicago" });
}
