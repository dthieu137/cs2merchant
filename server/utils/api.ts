import { $fetch } from 'ofetch'

/**
 * Creates a pre-configured cs2merchant API client (axios-style instance).
 * All server routes should use this instead of calling $fetch directly.
 */
export function createCs2MerchantClient(apiKey: string) {
  return $fetch.create({
    baseURL: 'https://api.cs2merchant.com',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    },
    onResponseError({ response }) {
      // Re-throw with the upstream response body attached so callers get
      // the structured error (e.g. { message: 'UPSTREAM_TRADE_URL_INVALID' })
      const err = new Error(response._data?.message ?? response.statusText)
      ;(err as any).response = response
      ;(err as any).data = response._data
      throw err
    }
  })
}
