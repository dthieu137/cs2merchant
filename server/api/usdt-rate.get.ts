import { checkRateLimit } from '../utils/rateLimiter'
import type { UsdtVndRate } from '~/types'

export default defineEventHandler(async (event): Promise<UsdtVndRate> => {
  const ip = getRequestIP(event, { xForwardedFor: true }) ?? 'unknown'
  if (!checkRateLimit(ip, 30, 60_000)) {
    throw createError({ statusCode: 429, statusMessage: 'Too many requests' })
  }

  const cached = await useStorage('cache').getItem<UsdtVndRate>('usdt_vnd_rate')
  if (!cached) {
    throw createError({ statusCode: 503, statusMessage: 'Rate not yet available' })
  }
  return cached
})
