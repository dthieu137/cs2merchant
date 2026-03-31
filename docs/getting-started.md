# Getting Started

Prerequisites, base URL, API key creation, and first request.

API access uses the same seller account you use in the dashboard. There is no separate developer registration.

## Prerequisites

1. Sign in to the dashboard with the account you want to automate.
2. Confirm the account is fully provisioned — contact support if seller routes return errors.
3. If you plan to automate payouts, enable two-factor authentication.
4. Open Settings and create a personal API key.

> **Account setup**: Seller routes require a fully provisioned account. If you see `USER_MERCHANT_ASSIGNMENT_REQUIRED`, contact support to complete account setup.

## Base URL and media type

- **Base URL**: `https://api.cs2merchant.com`
- **Versioning style**: URI versioning under `/v1`
- **Request body format**: `application/json`
- **Auth headers**: `Authorization: Bearer <api-key>` or `x-api-key: <api-key>`

> All money values are integer **USD cents** unless the field explicitly says otherwise (e.g. `paidAmountUsdt`).

## Create an API key

Go to **Dashboard → Settings → API Access** to generate a key.

- The key is displayed once at creation time — store it securely.
- Keys are hashed at rest and can be revoked independently.
- Optional expiry is supported.
- Key management requires a browser session (API keys cannot create or revoke other keys).

## Make your first request

`GET /v1/me` returns the current user profile, capabilities, and feature flags.

```bash
curl "https://api.cs2merchant.com/v1/me" \
  -H "Authorization: Bearer <your-api-key>"
```

A fully provisioned seller account returns:

```json
{
  "id": "user_123",
  "email": "seller@example.com",
  "role": "USER",
  "status": "ACTIVE",
  "merchantAssignment": {
    "merchantId": "merchant_123",
    "backendMerchantId": "upstream_merchant_456",
    "merchantName": "Main Seller Merchant",
    "assignedAt": "2026-03-18T19:01:00.000Z"
  },
  "twoFactor": {
    "enabled": true
  },
  "capabilities": {
    "canSell": true,
    "canRequestPayouts": true,
    "canManageUsers": false,
    "canManagePayouts": false
  },
  "features": {
    "customerBookkeepingEnabled": true
  }
}
```

## Rollout checklist

- Start with read-only routes: `GET /v1/me`, `GET /v1/me/pricing-list`, `GET /v1/me/wallet`.
- Test quoting with `POST /v1/me/sales/quotes` before creating sales.
- Handle `409` responses as business conflicts — do not retry blindly.
- Create one API key per integration target so keys can be revoked independently.
