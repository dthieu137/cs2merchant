# Reference

Complete seller route table with request and response examples.

Base URL: `https://api.cs2merchant.com`

---

## Public routes

| Method | Path | Purpose |
|---|---|---|
| GET | `/v1/landing/pricing` | Read the public landing-page pricing snapshot |
| GET | `/v1/landing/legal` | Read the public legal-document manifest |

---

## Authentication and account

| Method | Path | Scope | Purpose |
|---|---|---|---|
| POST | `/v1/auth/register` | Public | Create a seller account and browser session |
| POST | `/v1/auth/login` | Public | Create a browser session |
| POST | `/v1/auth/refresh` | Public | Rotate session tokens |
| POST | `/v1/auth/logout` | User | Revoke the current session |
| GET | `/v1/me` | Authenticated seller | Return the current authenticated user |
| POST | `/v1/me/two-factor/setup` | Authenticated seller | Start TOTP setup |
| POST | `/v1/me/two-factor/enable` | Authenticated seller | Enable TOTP |
| POST | `/v1/me/two-factor/disable` | Authenticated seller | Disable TOTP |
| GET | `/v1/me/api-keys` | Session only | List personal API keys |
| POST | `/v1/me/api-keys` | Session only | Create a personal API key |
| DELETE | `/v1/me/api-keys/:apiKeyId` | Session only | Revoke a personal API key |

---

## Seller routes

| Method | Path | Purpose |
|---|---|---|
| GET | `/v1/me/settings` | Read your default deposit expiry setting |
| PUT | `/v1/me/settings` | Update your default deposit expiry setting |
| POST | `/v1/me/sales/quotes` | Quote a Steam trade URL |
| GET | `/v1/me/sales/quotes/:quoteId` | Read a quote before expiry |
| POST | `/v1/me/sales` | Create a sale from a quote |
| GET | `/v1/me/sales` | List seller sales |
| GET | `/v1/me/sales/:saleId` | Read a single sale |
| GET | `/v1/me/pricing-list` | Read deposit pricing |
| GET | `/v1/me/wallet` | Read wallet summary |
| GET | `/v1/me/wallet/ledger` | Read wallet ledger |
| POST | `/v1/me/payout-requests` | Create a payout request |
| GET | `/v1/me/payout-requests` | List payout requests |
| GET | `/v1/me/payout-requests/:payoutRequestId` | Read payout detail |

### POST /v1/me/sales/quotes

Create a short-lived sell quote by pricing the partner inventory behind a Steam trade URL. Returns the quoted item set, total offer amount, and quote expiry.

**Request body:**
```json
{
  "tradeUrl": "https://steamcommunity.com/tradeoffer/new/?partner=123456789&token=abc123",
  "saveAsDefaultTradeUrl": true
}
```

**Response body:**
```json
{
  "id": "quote_123",
  "merchantId": "merchant_123",
  "expiresAt": "2026-03-22T20:30:00.000Z"
}
```

### POST /v1/me/sales

Create a sale from a quote and selected quoted assets. Protects against stale pricing with `SELL_ITEM_PRICE_MISMATCH`. Split quote items so each request stays at or below **$1,500.00** in quoted `marketAmountCents` (unless exactly one item exceeds that threshold). Reuse the same unexpired `quoteId` across disjoint batch requests.

**Request body:**
```json
{
  "quoteId": "quote_123",
  "items": [
    {
      "assetId": "30298475012",
      "expectedOfferAmountCents": 12450
    }
  ],
  "message": "Automated intake"
}
```

**Response body:**
```json
{
  "sale": {
    "id": "sale_123",
    "status": "PENDING",
    "fundingStatus": "NOT_CREDITED"
  }
}
```

---

## Bookkeeping routes

| Method | Path | Purpose |
|---|---|---|
| PUT | `/v1/me/customer-bookkeeping/settings` | Enable or disable bookkeeping |
| GET | `/v1/me/customers` | List customer profiles |
| POST | `/v1/me/customers` | Create a customer profile |
| PATCH | `/v1/me/customers/:customerId` | Update or archive a customer |
| GET | `/v1/me/payables` | List tracked payables |
| GET | `/v1/me/payables/summary` | Aggregate payable summary |
| GET | `/v1/me/sales/:saleId/payable` | Read a sale-linked payable |
| PUT | `/v1/me/sales/:saleId/payable` | Create or update a sale-linked payable |
| DELETE | `/v1/me/sales/:saleId/payable` | Remove a payable with no payments |
| POST | `/v1/me/sales/:saleId/payable/payments` | Create a payment |
| PATCH | `/v1/me/sales/:saleId/payable/payments/:paymentId` | Update a payment |
| DELETE | `/v1/me/sales/:saleId/payable/payments/:paymentId` | Delete a payment |

> This reference covers the public and seller-facing API only. Internal operator routes are not documented here.
