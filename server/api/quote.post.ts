import { createCs2MerchantClient } from '../utils/api'
import type { Quote, QuoteRequest } from '~/types'

export default defineEventHandler(async (event): Promise<Quote> => {
  const apiKey = process.env.CS2_MERCHANT_API_KEY

  if (!apiKey) {
    throw createError({ statusCode: 500, statusMessage: 'CS2_MERCHANT_API_KEY is not configured' })
  }

  const body = await readBody<QuoteRequest>(event)

  if (!body?.tradeUrl) {
    throw createError({ statusCode: 400, statusMessage: 'tradeUrl is required' })
  }

  const client = createCs2MerchantClient(apiKey)

  try {
    return await client<Quote>('/v1/me/sales/quotes', {
      method: 'POST',
      body: {
        tradeUrl: body.tradeUrl,
        saveAsDefaultTradeUrl: false
      }
    })
  } catch (e: any) {
    throw createError({
      statusCode: e?.response?.status ?? 500,
      statusMessage: e?.data?.message ?? 'Upstream request failed',
      data: e?.data
    })
  }
})
