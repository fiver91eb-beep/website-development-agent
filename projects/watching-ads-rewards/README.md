# Ads Watch — Appwrite-backed dashboard

This independent ad activity portal lives in `projects/watching-ads-rewards/` in the existing repository. It is not an official Google product.

## Current setup

- Appwrite project: `watchloop-ads` (region: `sgp`)
- Database: `adsdb`
- Table: `ad_completions`
- Table row security: enabled; no public table permissions
- Indexed query field: `userId`
- Email/password sign-up, sign-in, session restore and logout use Appwrite Auth.
- Dashboard counts only rows whose server-controlled status is `verified`.
- Dashboard has no invented Click or Next controls. Ad content and any ad navigation must be supplied by the eligible ad provider's official ad unit.

## Website path

`https://fiver91eb-beep.github.io/website-development-agent/projects/watching-ads-rewards/`

## Current limitations

The dashboard and account connection are in place, but no real advertising provider is connected yet. The campaign area is intentionally a provider placeholder. It does not display fake ads, generate impressions or claim real views.

Do not use AdMob for cash, gift-card, transferable-token, or other cash-convertible rewards for watching ads. Use only an advertising provider and incentive model whose written policies explicitly permit the intended implementation. A server-side callback does not make a prohibited reward model acceptable.

## Remaining production work

1. Select and approve an ad provider / incentive model that permits the intended use.
2. Configure its official ad unit and required app/site review.
3. Implement the provider's signed server-side completion callback in a trusted Appwrite Function.
4. Validate callback signatures and unique event IDs; prevent duplicate events; create verified rows with read permission only for the matching user.
5. Test authentication, permissions, provider review and callback replay protection before public launch.

Never put an Appwrite API key or server secret in browser JavaScript.
