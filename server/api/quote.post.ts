import { createCs2MerchantClient } from "../utils/api";
import { checkRateLimit } from "../utils/rateLimiter";
import type { Quote, QuoteRequest } from "~/types";

const STEAM_TRADE_URL_RE =
  /^https:\/\/steamcommunity\.com\/tradeoffer\/new\/\?partner=\d+&token=[A-Za-z0-9_-]+$/;

export default defineEventHandler(async (event): Promise<Quote> => {
  const ip = getRequestIP(event, { xForwardedFor: true }) ?? "unknown";
  if (!checkRateLimit(ip, 10, 60_000)) {
    throw createError({ statusCode: 429, statusMessage: "Too many requests" });
  }

  const apiKey = process.env.CS2_MERCHANT_API_KEY;

  if (!apiKey) {
    throw createError({
      statusCode: 500,
      statusMessage: "CS2_MERCHANT_API_KEY is not configured",
    });
  }

  const body = await readBody<QuoteRequest>(event);

  if (!body?.tradeUrl) {
    throw createError({
      statusCode: 400,
      statusMessage: "tradeUrl is required",
    });
  }

  if (
    typeof body.tradeUrl !== "string" ||
    body.tradeUrl.length > 512 ||
    !STEAM_TRADE_URL_RE.test(body.tradeUrl)
  ) {
    throw createError({
      statusCode: 400,
      statusMessage: "Invalid Steam trade URL",
    });
  }

  const client = createCs2MerchantClient(apiKey);

  try {
    return await client<Quote>("/v1/me/sales/quotes", {
      method: "POST",
      body: {
        tradeUrl: body.tradeUrl,
        saveAsDefaultTradeUrl: false,
      },
    });
  } catch (e: any) {
    throw createError({
      statusCode: e?.response?.status ?? 500,
      statusMessage: e?.data?.message ?? "Upstream request failed",
    });
  }
});
