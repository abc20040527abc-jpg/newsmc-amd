import { stabilityConfig } from "../config/stabilityConfig";

export type EventSeverity = "low" | "medium" | "high" | "critical";

export interface MarketEvent {
  name: string;
  category: "macro" | "regulation" | "exchange" | "security" | "liquidation";
  severity: EventSeverity;
  startsAt: string;
}

export interface NewsEventRiskResult {
  blocked: boolean;
  status: "clear" | "watch" | "blocked" | "cooldown";
  activeEvent: MarketEvent | null;
  minutesToEvent: number | null;
  cooldownMinutesRemaining: number;
  reasons: string[];
}

const watchedKeywords = ["CPI", "FOMC", "NFP", "Rate Decision", "ETF", "SEC", "CFTC", "Exchange Incident", "Hack", "Liquidation"];

export const evaluateNewsEventRisk = (events: MarketEvent[], now = new Date()): NewsEventRiskResult => {
  const reasons: string[] = [];
  let activeEvent: MarketEvent | null = null;
  let minutesToEvent: number | null = null;
  let cooldownMinutesRemaining = 0;

  for (const event of events) {
    if (event.severity !== "high" && event.severity !== "critical") continue;
    if (!watchedKeywords.some((keyword) => event.name.toLowerCase().includes(keyword.toLowerCase()))) continue;

    const startsAt = new Date(event.startsAt).getTime();
    const deltaMinutes = Math.round((startsAt - now.getTime()) / 60000);
    const afterMinutes = Math.round((now.getTime() - startsAt) / 60000);

    if (deltaMinutes >= 0 && deltaMinutes <= stabilityConfig.eventBlockMinutesBefore) {
      activeEvent = event;
      minutesToEvent = deltaMinutes;
      reasons.push(`${event.name} within ${stabilityConfig.eventBlockMinutesBefore} minutes`);
      break;
    }

    if (afterMinutes >= 0 && afterMinutes <= stabilityConfig.eventBlockMinutesAfter) {
      activeEvent = event;
      minutesToEvent = -afterMinutes;
      cooldownMinutesRemaining = stabilityConfig.eventBlockMinutesAfter - afterMinutes;
      reasons.push(`${event.name} cooldown is still active`);
      break;
    }
  }

  const blocked = Boolean(activeEvent);
  if (!blocked) reasons.push("No high-impact event block detected");

  return {
    blocked,
    status: blocked ? (cooldownMinutesRemaining > 0 ? "cooldown" : "blocked") : "clear",
    activeEvent,
    minutesToEvent,
    cooldownMinutesRemaining,
    reasons,
  };
};
