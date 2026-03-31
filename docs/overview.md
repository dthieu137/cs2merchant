# Overview

API overview, capabilities, and documentation map.

cs2merchant is a seller workspace for CS2 skin trading — quoting inventory, creating sales, managing wallet balances, and requesting payouts. The API exposes the same routes the dashboard uses, so integrations and interactive use share identical behavior.

## Shared route tree

Browser sessions and personal API keys both use the same seller routes under `/v1/me/*`.

## API design

All API requests are scoped to the authenticated seller account:

- Wallet balances and payout state are per-account.
- Private bookkeeping is separate from wallet balances and payouts.

## Capabilities

| Scope | Resource | Description |
|---|---|---|
| SELLER | Sales | Quote a trade URL, create a sale, and poll trade state. |
| SELLER | Wallet & payouts | Read balances, browse ledger history, and submit payout requests. |
| SELLER | Bookkeeping | Track customers, buy prices, and payment records per sale. |
| SECURITY | Authentication | Browser sessions for interactive use, personal API keys for server-to-server access. |
| ROUTES | Reference | Complete seller route table with request and response examples. |

## Docs map

| Resource | Purpose |
|---|---|
| Getting Started | Base URL, API key setup, and first request. |
| Authentication | Sessions vs API keys, 2FA requirements, and role boundaries. |
| Reference | Complete seller route table. |
| Sales | Quote trade URLs, create sales, poll trade status |
| Pricing List | Read current deposit pricing |
| Wallet | Read balances and ledger history |
| Payout Requests | Create and track payout requests |
| Customer Bookkeeping | Track customers, buy prices, and payments per sale |
