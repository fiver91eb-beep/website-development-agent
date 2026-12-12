# WatchLoop — Rewards Tracker Prototype

A responsive, front-end-only demo added under `projects/watching-ads-rewards/`.

## Open locally
Open `index.html` in a browser, or serve this folder with any static web server.

## Demo features
- Local-browser demo sign-up/sign-in
- Sample campaign cards and simulated points ledger
- Activity history
- Demo review request flow
- Admin preview to approve/reject simulated requests

## Important limitations
- This is a UI prototype only. Data is stored in the current browser's localStorage.
- Authentication is not secure; passwords are stored locally for demonstration. Do not use real credentials.
- Admin preview is not protected and is not a production admin system.
- Campaign actions are simulations: no ad is served, viewed, clicked, or verified.
- Points are demo-only and have no monetary value. No withdrawal or payment is performed.
- Do not connect AdMob to a cash/cash-convertible reward-for-viewing program. Use only an ad provider and incentive model whose written policies explicitly permit incentivized traffic; verify completion server-side where supported.

A production system needs a secure backend, database, real authentication, authorization, audit logs, anti-abuse controls, and a policy-compliant ad provider.
