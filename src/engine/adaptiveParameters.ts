import { v2Config } from "../config/v2Config";

export type SymbolProfile = "BTC" | "ETH" | "SOL" | "ALT" | "MEME";

const memeKeywords = ["DOGE", "SHIB", "PEPE", "BONK", "FLOKI", "WIF", "MEME", "TRUMP"];

export const classifySymbolProfile = (symbol: string): SymbolProfile => {
  if (symbol.startsWith("BTC")) return "BTC";
  if (symbol.startsWith("ETH")) return "ETH";
  if (symbol.startsWith("SOL")) return "SOL";
  if (memeKeywords.some((keyword) => symbol.includes(keyword))) return "MEME";
  return "ALT";
};

export const getAdaptiveParameters = (symbol: string) => {
  const profile = classifySymbolProfile(symbol);
  return {
    profile,
    ...v2Config.adaptiveProfiles[profile],
  };
};
