# Seller Workflows

Quote inventory, create sales, poll trade state, and read the pricing list.

The sell flow has three stages: create a short-lived quote from a Steam trade URL, split the selected items into valid batches using quoted market prices, then create one sale per batch.

## Flow summary

1. Quote a Steam trade URL with `POST /v1/me/sales/quotes`
2. Compute valid sale batches from the quote using `marketAmountCents`
3. Create one sale per batch with `POST /v1/me/sales`
4. Poll `GET /v1/me/sales/:saleId` or list `GET /v1/me/sales`
5. Use `GET /v1/me/pricing-list` to browse deposit pricing

> **Account setup**: Seller routes require a fully provisioned account. If you see `USER_MERCHANT_ASSIGNMENT_REQUIRED`, contact support to complete setup.

---

## 1. Create a quote

Provide a Steam trade URL. Optionally save it as the account default.

```bash
curl "https://api.cs2merchant.com/v1/me/sales/quotes" \
  -X POST \
  -H "Authorization: Bearer <your-api-key>" \
  -H "Content-Type: application/json" \
  -d '{
    "tradeUrl": "https://steamcommunity.com/tradeoffer/new/?partner=123456789&token=abc123",
    "saveAsDefaultTradeUrl": true
  }'
```

Typical failure cases:
- `UPSTREAM_TRADE_URL_INVALID`
- `UPSTREAM_DEPOSIT_UNAVAILABLE`
- `USER_MERCHANT_ASSIGNMENT_REQUIRED`

---

## 2. Plan batches from the quote

Batching must use quoted `marketAmountCents`, **not** offer totals:

- A batch is valid when the summed quoted market price is **<= 150000** (i.e. $1,500.00).
- A single item **above** 150000 market cents is allowed only as a one-item batch.
- Any other batch shape is rejected with `SELL_MARKET_LIMIT_EXCEEDED`.

**Strategy**: Plan batches greedily from the most expensive quoted market item downward. Keep item sets disjoint and reuse the same unexpired `quoteId` for every resulting sale request.

### Example quote items

```json
[
  {
    "assetId": "item_high",
    "expectedOfferAmountCents": 145000,
    "marketAmountCents": 160000
  },
  {
    "assetId": "item_mid",
    "expectedOfferAmountCents": 90000,
    "marketAmountCents": 100000
  },
  {
    "assetId": "item_low",
    "expectedOfferAmountCents": 44500,
    "marketAmountCents": 50000
  }
]
```

Valid batching:
- **Batch 1**: `item_high` alone — market price > $1,500
- **Batch 2**: `item_mid` + `item_low` — 100000 + 50000 = 150000 ✓

---

## 3. Create sale batches from the quote

Send only items from the quote and pass the **exact** `expectedOfferAmountCents` values. Price mismatches return `SELL_ITEM_PRICE_MISMATCH`.

```json
{
  "quoteId": "quote_123",
  "items": [
    {
      "assetId": "30298475012",
      "expectedOfferAmountCents": 12450
    }
  ],
  "message": "Automated intake from seller-bot-1"
}
```

```bash
curl "https://api.cs2merchant.com/v1/me/sales" \
  -X POST \
  -H "Authorization: Bearer <your-api-key>" \
  -H "Content-Type: application/json" \
  -d @sale.json
```

When a quote requires multiple batches, repeat with the same `quoteId` and a different disjoint `items` array each time.

### Sale creation response

```json
{
  "sale": {
    "id": "sale_123",
    "userId": "user_123",
    "merchantId": "merchant_123",
    "quoteId": "quote_123",
    "upstreamTradeId": "trade_987",
    "tradeUrl": "https://steamcommunity.com/tradeoffer/new/?partner=123456789&token=abc123",
    "status": "PENDING",
    "fundingStatus": "NOT_CREDITED",
    "hasPayable": false,
    "items": [
      {
        "assetId": "30298475012",
        "name": "AK-47 | Redline (Field-Tested)",
        "iconUrl": "https://...",
        "offerAmountCents": 12450,
        "marketAmountCents": 12999,
        "expectedOfferAmountCents": 12450,
        "statTrack": false
      }
    ],
    "totals": {
      "offerAmountCents": 12450,
      "marketAmountCents": 12999
    },
    "createdAt": "2026-03-22T20:16:10.000Z",
    "updatedAt": "2026-03-22T20:16:11.000Z"
  }
}
```

Typical failure cases for sale creation:
- `SELL_ITEM_PRICE_MISMATCH`
- `SELL_MARKET_LIMIT_EXCEEDED`
- `UPSTREAM_OFFER_CREATION_FAILED`

---

## 4. Poll sale state

```bash
curl "https://api.cs2merchant.com/v1/me/sales/sale_123" \
  -H "Authorization: Bearer <your-api-key>"
```

Key status fields:

| Field | Description |
|---|---|
| `status` | Trade lifecycle: `PENDING`, `SENT`, `ACCEPTED_PROTECTED`, `COMPLETED`, `REVERSED`, `CANCELLED`, `FAILED`, `EXPIRED`, `COUNTERED` |
| `offerState` | Finer-grained offer state when available |
| `fundingStatus` | Whether the sale value is available, pending, reversed, or not yet credited |
| `expectedUnlockDate` | Present when the trade is accepted but items are in escrow |

---

## 5. Read the pricing list

```bash
curl "https://api.cs2merchant.com/v1/me/pricing-list?search=karambit&sort=spread-best&hasYoupin=true" \
  -H "Authorization: Bearer <your-api-key>"
```

> **Always quote before selling**: Use the pricing list for reference only. Always create a quote before creating a sale — the quote provides the authoritative prices for each asset.
