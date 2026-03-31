import type { UsdtVndRate } from '~/types'

export default defineEventHandler(async (): Promise<UsdtVndRate> => {
  const cached = await useStorage('cache').getItem<UsdtVndRate>('usdt_vnd_rate')
  if (!cached) {
    throw createError({ statusCode: 503, statusMessage: 'Rate not yet available' })
  }
  return cached
})
