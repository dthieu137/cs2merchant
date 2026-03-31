# Wallet & Payouts

Read wallet balances, browse ledger history, and create payout requests.

The wallet tracks balances, holds, released credits, reversals, and payouts for your current merchant assignment.

> **Note**: Wallet reads require a valid current merchant assignment. Summary totals and transaction history are scoped to that current merchant context.

## Wallet model

The wallet summary returns four fields:

| Field | Description |
|---|---|
| `availableBalanceCents` | Balance available for payout |
| `pendingBalanceCents` | Balance from sales not yet fully settled (e.g., items in escrow) |
| `totalSoldCents` | Lifetime sale credits for the current merchant assignment |
| `totalPaidOutCents` | Lifetime payouts completed for the current merchant assignment |

---

## Read the wallet summary

```bash
curl "https://api.cs2merchant.com/v1/me/wallet" \
  -H "Authorization: Bearer <your-api-key>"
```

```json
{
  "availableBalanceCents": 184200,
  "pendingBalanceCents": 32750,
  "totalSoldCents": 982400,
  "totalPaidOutCents": 271000
}
```

---

## Read the ledger

```bash
curl "https://api.cs2merchant.com/v1/me/wallet/ledger?page=1&limit=25&type=PAYOUT_RESERVED&type=PAYOUT_COMPLETED" \
  -H "Authorization: Bearer <your-api-key>"
```

Ledger entry types:
- `SALE_CREDIT_PENDING`
- `SALE_CREDIT_RELEASED`
- `SALE_REVERSAL`
- `PAYOUT_RESERVED`
- `PAYOUT_REJECTED`
- `PAYOUT_COMPLETED`
- `MANUAL_ADJUSTMENT`

---

## Create a payout request

Payout requests withdraw from `availableBalanceCents` as USDT to an ERC20 address.

```bash
curl "https://api.cs2merchant.com/v1/me/payout-requests" \
  -X POST \
  -H "Authorization: Bearer <your-api-key>" \
  -H "Content-Type: application/json" \
  -d '{
    "amountCents": 50000,
    "asset": "USDT",
    "network": "ERC20",
    "destinationAddress": "0x1111111111111111111111111111111111111111"
  }'
```

> **2FA required**: `POST /v1/me/payout-requests` returns `PAYOUT_2FA_REQUIRED` if the user has not enabled two-factor authentication.

Common error codes:
- `PAYOUT_2FA_REQUIRED`
- `PAYOUT_INSUFFICIENT_BALANCE`
- `USER_MERCHANT_ASSIGNMENT_REQUIRED`
- `UPSTREAM_TRADE_SYNC_FAILED`

---

## Inspect payout state

- `GET /v1/me/payout-requests` — list all payout requests
- `GET /v1/me/payout-requests/:payoutRequestId` — read a single payout request

Payout lifecycle: `REQUESTED` → `APPROVED` → `PROCESSING` → `PAID` / `REJECTED`

`PAID` and `REJECTED` are terminal states.

```json
{
  "id": "payout_123",
  "status": "PAID",
  "requestedAmountCents": 50000,
  "asset": "USDT",
  "network": "ERC20",
  "destinationAddress": "0x1111111111111111111111111111111111111111",
  "review": {
    "actorUserId": "operator_123",
    "note": "Queued for treasury batch",
    "timestamp": "2026-03-22T19:12:00.000Z"
  },
  "settlement": {
    "txHash": "0xaaaa...aaaa",
    "paidAmountUsdt": "500.00",
    "paidAt": "2026-03-22T21:15:00.000Z"
  }
}
```

> Poll until `PAID` or `REJECTED`, then stop.
