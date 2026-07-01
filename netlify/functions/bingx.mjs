const BINGX_BASE = "https://open-api.bingx.com";

const endpointMap = {
  contracts: "/openApi/swap/v2/quote/contracts",
  klines: "/openApi/swap/v3/quote/klines",
  ticker: "/openApi/swap/v2/quote/ticker",
};

const jsonHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store",
};

const resolveEndpoint = (path) => {
  const marker = "/bingx/";
  const index = path.indexOf(marker);
  if (index >= 0) {
    return path.slice(index + marker.length).split("/")[0];
  }
  return "";
};

export const handler = async (event) => {
  if (event.httpMethod === "OPTIONS") {
    return { statusCode: 204, headers: jsonHeaders, body: "" };
  }

  if (event.httpMethod !== "GET") {
    return {
      statusCode: 405,
      headers: jsonHeaders,
      body: JSON.stringify({ code: 405, msg: "Method not allowed" }),
    };
  }

  const endpointKey = resolveEndpoint(event.path);
  const endpoint = endpointMap[endpointKey];

  if (!endpoint) {
    return {
      statusCode: 404,
      headers: jsonHeaders,
      body: JSON.stringify({ code: 404, msg: "Unknown BingX proxy endpoint" }),
    };
  }

  const query = event.rawQuery ? `?${event.rawQuery}` : "";
  const url = `${BINGX_BASE}${endpoint}${query}`;

  try {
    const response = await fetch(url, {
      headers: { "User-Agent": "CryptoSMCSignalSystem/1.0" },
    });
    const body = await response.text();

    return {
      statusCode: response.status,
      headers: jsonHeaders,
      body,
    };
  } catch (error) {
    return {
      statusCode: 502,
      headers: jsonHeaders,
      body: JSON.stringify({
        code: 502,
        msg: error instanceof Error ? error.message : "BingX proxy failed",
      }),
    };
  }
};
