import { defineStore } from 'pinia'
import type { Quote, QuoteItem, SaleBatch, SelectedTotals, SortOrder, ViewMode } from '~/types'

const BATCH_LIMIT_CENTS = 150_000

function planBatches(items: QuoteItem[]): SaleBatch[] {
  const sorted = [...items].sort((a, b) => b.marketAmountCents - a.marketAmountCents)
  const batches: SaleBatch[] = []
  const used = new Set<string>()

  for (const item of sorted) {
    if (used.has(item.assetId)) continue

    if (item.marketAmountCents > BATCH_LIMIT_CENTS) {
      batches.push({
        index: batches.length + 1,
        items: [item],
        totalMarketCents: item.marketAmountCents,
        totalOfferCents: item.offerAmountCents
      })
      used.add(item.assetId)
      continue
    }

    const batch: QuoteItem[] = [item]
    let batchMarket = item.marketAmountCents
    let batchOffer = item.offerAmountCents
    used.add(item.assetId)

    for (const candidate of sorted) {
      if (used.has(candidate.assetId)) continue
      if (candidate.marketAmountCents > BATCH_LIMIT_CENTS) continue
      if (batchMarket + candidate.marketAmountCents <= BATCH_LIMIT_CENTS) {
        batch.push(candidate)
        batchMarket += candidate.marketAmountCents
        batchOffer += candidate.offerAmountCents
        used.add(candidate.assetId)
      }
    }

    batches.push({
      index: batches.length + 1,
      items: batch,
      totalMarketCents: batchMarket,
      totalOfferCents: batchOffer
    })
  }

  return batches
}

export const useQuoteStore = defineStore('quote', () => {
  // ─── Core state ───────────────────────────────────────────────────────────
  const tradeUrl = ref<string>('')
  const isLoading = ref<boolean>(false)
  const quote = ref<Quote | null>(null)
  const error = ref<string>('')

  // ─── Selection / filter / UI state ───────────────────────────────────────
  const selectedItems = ref<Set<string>>(new Set())
  const searchQuery = ref<string>('')
  const sortBy = ref<SortOrder>('price-high-low')
  const viewMode = ref<ViewMode>('list')
  const showSummary = ref<boolean>(false)

  // ─── Persist trade URL across reloads ────────────────────────────────────
  if (import.meta.client) {
    tradeUrl.value = localStorage.getItem('cs2m_trade_url') ?? ''
  }

  watch(tradeUrl, (val) => {
    if (import.meta.client) localStorage.setItem('cs2m_trade_url', val)
  })

  // ─── Accepted items: filter out anything with offerAmountCents === 0 ─────
  const acceptedItems = computed<QuoteItem[]>(() =>
    quote.value?.items.filter(i => i.offerAmountCents > 0) ?? []
  )

  // ─── Computed ─────────────────────────────────────────────────────────────
  const batches = computed<SaleBatch[]>(() =>
    acceptedItems.value.length ? planBatches(acceptedItems.value) : []
  )

  const filteredItems = computed<QuoteItem[]>(() => {
    let items = [...acceptedItems.value]

    if (searchQuery.value.trim()) {
      const q = searchQuery.value.toLowerCase()
      items = items.filter(i => i.name.toLowerCase().includes(q))
    }

    return sortBy.value === 'price-high-low'
      ? items.sort((a, b) => b.offerAmountCents - a.offerAmountCents)
      : items.sort((a, b) => a.offerAmountCents - b.offerAmountCents)
  })

  const selectedTotals = computed<SelectedTotals>(() => {
    const sel = acceptedItems.value.filter(i => selectedItems.value.has(i.assetId))
    return {
      count: sel.length,
      offerCents: sel.reduce((s, i) => s + i.offerAmountCents, 0),
      marketCents: sel.reduce((s, i) => s + i.marketAmountCents, 0)
    }
  })

  // ─── Actions ──────────────────────────────────────────────────────────────
  function selectAll(): void {
    selectedItems.value = new Set(acceptedItems.value.map(i => i.assetId))
  }

  function deselectAll(): void {
    selectedItems.value = new Set()
  }

  // Replace ref (not mutate) to guarantee Vue reactivity on Set changes
  function toggleItem(assetId: string): void {
    const next = new Set(selectedItems.value)
    next.has(assetId) ? next.delete(assetId) : next.add(assetId)
    selectedItems.value = next
  }

  async function fetchQuote(): Promise<void> {
    if (!tradeUrl.value) {
      error.value = 'Steam trade URL is required'
      return
    }

    isLoading.value = true
    error.value = ''
    quote.value = null

    try {
      const data = await $fetch<Quote>('/api/quote', {
        method: 'POST',
        body: { tradeUrl: tradeUrl.value } satisfies { tradeUrl: string }
      })
      quote.value = data
      selectAll()
    } catch (e: any) {
      error.value = e?.data?.message ?? e?.message ?? 'Failed to fetch quote'
    } finally {
      isLoading.value = false
    }
  }

  function reset(): void {
    quote.value = null
    error.value = ''
    selectedItems.value = new Set()
    searchQuery.value = ''
    showSummary.value = false
  }

  return {
    // state
    tradeUrl,
    isLoading,
    quote,
    error,
    selectedItems,
    searchQuery,
    sortBy,
    viewMode,
    showSummary,
    // computed
    acceptedItems,
    batches,
    filteredItems,
    selectedTotals,
    // actions
    fetchQuote,
    reset,
    selectAll,
    deselectAll,
    toggleItem
  }
})
