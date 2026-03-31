import { defineStore } from 'pinia'
import type { UsdtVndRate } from '~/types'

export const useRateStore = defineStore('rate', () => {
  const rate = ref<number | null>(null)
  const updatedAt = ref<string | null>(null)
  const error = ref<string>('')

  async function fetchRate(): Promise<void> {
    try {
      const data = await $fetch<UsdtVndRate>('/api/usdt-rate')
      rate.value = data.rate
      updatedAt.value = data.updatedAt
      error.value = ''
    } catch (e: any) {
      error.value = e?.data?.statusMessage ?? 'Rate unavailable'
    }
  }

  const formatted = computed(() =>
    rate.value !== null ? `${rate.value.toLocaleString('vi-VN')} ₫` : '—'
  )

  return { rate, updatedAt, error, formatted, fetchRate }
})
