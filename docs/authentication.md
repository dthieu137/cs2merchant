# Authentication

Browser sessions, personal API keys, and 2FA requirements.

All authentication is user-scoped. There are no app-level OAuth clients.

## Supported auth modes

| Mode | Best for | Notes |
|---|---|---|
| Browser session | Interactive dashboard use | Issued through `/v1/auth/*`, stored as access + refresh tokens, supports 2FA during sign-in |
| Personal API key | Scripts and server-to-server access | Created from Settings, hashed at rest, optional expiry, revocable |

For automated access, use personal API keys. They avoid refresh-token handling and access the same seller routes as browser sessions.

## How to send an API key

Either header below works:

```bash
curl "https://api.cs2merchant.com/v1/me/sales" \
  -H "Authorization: Bearer <your-api-key>"
# or
  -H "x-api-key: <your-api-key>"
```

If a request includes both a valid session and a valid API key, it is treated as authenticated.

## Session-only routes

These routes require a browser session and **cannot** be called with an API key:

- `GET /v1/me/api-keys`
- `POST /v1/me/api-keys`
- `DELETE /v1/me/api-keys/:apiKeyId`

> API keys authenticate seller routes under `/v1/me`. They do not replace login, refresh, or logout endpoints (`/v1/auth/*`).

## Role and capability boundaries

- Seller accounts use routes under `/v1/me/*`.
- Capabilities are determined by the user account, not the key. A key inherits the permissions of the account that created it.

## 2FA requirements

Two-factor authentication is enforced in two places:

1. **Browser login** — for accounts with 2FA enabled.
2. **Payout requests** — `POST /v1/me/payout-requests` requires the user to have 2FA enabled, regardless of auth mode (session or API key). Returns `PAYOUT_2FA_REQUIRED` otherwise.

> **Recommendation**: Use API keys for automation, but maintain browser session access for key rotation and recovery.
