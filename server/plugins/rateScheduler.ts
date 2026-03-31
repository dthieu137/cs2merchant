export default defineNitroPlugin(async () => {
  const refresh = async () => {
    try {
      const rate = await fetchUsdtVndRate()
      await useStorage('cache').setItem('usdt_vnd_rate', { rate, updatedAt: new Date().toISOString() })
      console.log(`[OKX] USDT/VND rate updated: ${rate}`)
    } catch (e) {
      console.error('[OKX] Rate fetch failed:', e)
    }
  }

  await refresh()
  setInterval(refresh, 10 * 60 * 1000)
})
