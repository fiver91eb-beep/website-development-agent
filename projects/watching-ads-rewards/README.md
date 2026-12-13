# Google Ads Watch — Appwrite-backed foundation

This website lives in `projects/watching-ads-rewards/` in the existing repository.

## Current setup

- Appwrite project: `watchloop-ads` (region: `sgp`)
- Database: `adsdb`
- Table: `ad_completions`
- Table row security: enabled; no public table permissions
- Indexed query field: `userId`
- Web platform hostname: `fiver91eb-beep.github.io`
- Email/password sign-up, sign-in, session restore and logout use Appwrite Auth.
- Dashboard reads only rows visible to the signed-in user and counts rows with status `verified`.

## Open the website

GitHub Pages path:
`https://fiver91eb-beep.github.io/website-development-agent/projects/watching-ads-rewards/`

## Important: ad provider and rewards

This is not yet a live ad network integration. Campaigns remain hidden until a provider and its server-side completion verification are configured. The browser must never be trusted to declare an ad view verified or to award points.

Do not use AdMob for cash, gift-card, transferable-token, or other cash-convertible rewards for watching ads. AdMob rewarded formats require rewards to comply with Google's policies; a server-side verification callback alone does not make a prohibited incentive model acceptable. No cash balance, payout, or withdrawal functionality is included.

## Remaining production work

1. Select an ad provider and incentive model whose written policies permit the intended traffic and reward.
2. Implement its signed server-side completion callback in a trusted Appwrite Function.
3. Have that function validate the provider signature/event ID, prevent duplicate events, and create a row with `status: verified` and read permission for only the matching user.
4. Add campaign management and operational monitoring.
5. Test sign-up, sign-in, session expiry, row permissions and callback replay protection before public launch.

Never place an Appwrite API key or server secret in browser JavaScript.
