import { createCs2MerchantClient } from '../utils/api'
import type { PricingListResponse } from '~/types'

export default defineEventHandler(async (): Promise<PricingListResponse> => {
  const apiKey = process.env.CS2_MERCHANT_API_KEY
  if (!apiKey) throw createError({ statusCode: 500, statusMessage: 'CS2_MERCHANT_API_KEY is not configured' })

  const client = createCs2MerchantClient(apiKey)
  try {
    return await client<PricingListResponse>('/v1/me/pricing-list')
  } catch (e: any) {
    throw createError({ statusCode: e?.response?.status ?? 500, statusMessage: e?.data?.message ?? 'Upstream request failed', data: e?.data })
  }
})
