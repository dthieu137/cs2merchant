# Bookkeeping

Track customers, buy prices, and payments per sale.

Bookkeeping provides per-sale tracking of customers, buy prices, and payments. It is **separate from the wallet** — bookkeeping records do not affect balances or payout availability.

## What bookkeeping is for

- Reusable customer profiles
- Per-sale buy prices (what you owe the customer)
- Payment records for off-platform settlements
- Spread visibility between sale proceeds and customer buy price

## Enable the feature

Bookkeeping must be enabled per user in Settings. The current state is reflected in the `features.customerBookkeepingEnabled` field of `GET /v1/me`.

If disabled, all bookkeeping routes return `CUSTOMER_BOOKKEEPING_DISABLED`.

---

## Customer profiles

Routes:
- `GET /v1/me/customers`
- `POST /v1/me/customers`
- `PATCH /v1/me/customers/:customerId`

```bash
curl "https://api.cs2merchant.com/v1/me/customers" \
  -X POST \
  -H "Authorization: Bearer <your-api-key>" \
  -H "Content-Type: application/json" \
  -d '{
    "displayName": "VIP Buyer 01",
    "handle": "@vipbuyer",
    "note": "Prefers late-night settlement windows"
  }'
```

---

## Sale-linked payables

A payable tracks what you owe a customer for a specific sale.

Routes:
- `GET /v1/me/sales/:saleId/payable`
- `PUT /v1/me/sales/:saleId/payable`
- `DELETE /v1/me/sales/:saleId/payable`

```json
{
  "customerId": "customer_123",
  "buyPriceCents": 11800,
  "note": "Promised same-day payout after protected acceptance"
}
```

---

## Payments

Record off-platform payments against a payable.

Routes:
- `POST /v1/me/sales/:saleId/payable/payments`
- `PATCH /v1/me/sales/:saleId/payable/payments/:paymentId`
- `DELETE /v1/me/sales/:saleId/payable/payments/:paymentId`

> Total payments cannot exceed the payable's `buyPriceCents`. Exceeding returns `PAYABLE_PAYMENT_LIMIT_EXCEEDED`.

```bash
curl "https://api.cs2merchant.com/v1/me/sales/sale_123/payable/payments" \
  -X POST \
  -H "Authorization: Bearer <your-api-key>" \
  -H "Content-Type: application/json" \
  -d '{
    "amountCents": 5900,
    "methodLabel": "USDT",
    "note": "First half settled",
    "paidAt": "2026-03-22T19:30:00.000Z"
  }'
```

> **Wallet isolation**: Bookkeeping records are private to the seller and do not affect wallet balances or payout availability.
