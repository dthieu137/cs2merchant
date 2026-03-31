// ─── API Response Types ───────────────────────────────────────────────────────

export interface QuoteItem {
  assetId: string
  name: string
  iconUrl: string
  offerAmountCents: number
  marketAmountCents: number
  statTrack: boolean
}

export interface QuoteSummary {
  itemCount: number
  totalOfferAmountCents: number
}

export interface Quote {
  id: string
  merchantId: string
  expiresAt: string
  tradeUrl: string
  items: QuoteItem[]
  summary: QuoteSummary
  createdAt: string
}

// ─── Sale Batch Planning ──────────────────────────────────────────────────────

export interface SaleBatch {
  index: number
  items: QuoteItem[]
  totalMarketCents: number
  totalOfferCents: number
}

// ─── Store State Types ────────────────────────────────────────────────────────

export interface SelectedTotals {
  count: number
  offerCents: number
  marketCents: number
}

export type SortOrder = 'price-high-low' | 'price-low-high'
export type ViewMode = 'list' | 'grid'

// ─── Server API Shapes ────────────────────────────────────────────────────────

export interface QuoteRequest {
  tradeUrl: string
}

export interface ApiErrorResponse {
  statusCode: number
  message: string
  error?: string
}

// ─── Pricing List ────────────────────────────────────────────────────────────

export interface PricingItem {
  name: string
  iconUrl: string
  price: number        // offer price, cents
  marketPrice: number  // steam market price, cents
  youpinPrice: number  // youpin/UU price, cents (0 if unavailable)
}

export interface PricingListResponse {
  items: PricingItem[]
}

export type PricingSortOrder = 'name-asc' | 'name-desc' | 'price-high-low' | 'price-low-high'

// ─── OKX Rate ─────────────────────────────────────────────────────────────────

export interface UsdtVndRate {
  rate: number
  updatedAt: string
}
