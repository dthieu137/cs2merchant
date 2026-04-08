import { createCs2MerchantClient } from '../utils/api'
import { checkRateLimit } from '../utils/rateLimiter'
import type { PricingListResponse } from '~/types'

export default defineEventHandler(async (event): Promise<PricingListResponse> => {
  const ip = getRequestIP(event, { xForwardedFor: true }) ?? 'unknown'
  if (!checkRateLimit(ip, 30, 60_000)) {
    throw createError({ statusCode: 429, statusMessage: 'Too many requests' })
  }

  const apiKey = process.env.CS2_MERCHANT_API_KEY
  if (!apiKey) throw createError({ statusCode: 500, statusMessage: 'CS2_MERCHANT_API_KEY is not configured' })

  const client = createCs2MerchantClient(apiKey)
  try {
    return await client<PricingListResponse>('/v1/me/pricing-list')
  } catch (e: any) {
    throw createError({ statusCode: e?.response?.status ?? 500, statusMessage: e?.data?.message ?? 'Upstream request failed' })
  }
})
