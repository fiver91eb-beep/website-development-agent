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

`https://fiver91eb-beep.github.io/website-development-agent/projects/watching-ads-rewards/` (the Pages workflow now copies this project into the published site).

## Current limitations

The dashboard and Appwrite account connection are in place, but no advertising provider is connected. The campaign area is intentionally a placeholder. It does not display fake ads, generate impressions or claim real views. Appwrite's GitHub Pages hostname is registered as a web platform.

Important Google product distinction: AdMob is for monetizing mobile apps with the Google Mobile Ads SDK; it is not the ad SDK for a normal website. For website monetization, the relevant Google product is AdSense. AdSense prohibits compensating users for viewing ads and paid-to-surf traffic, and artificial impressions/clicks. For AdMob rewarded ads inside a mobile app, Google prohibits direct monetary rewards and allows only eligible rewards usable within the publisher's platform and non-transferable. See the official policies linked below.

- AdSense Program policies: https://support.google.com/adsense/answer/48182
- AdSense invalid traffic: https://support.google.com/adsense/answer/16737
- AdMob rewarded ad rewards policy: https://support.google.com/admob/answer/7313578
- AdMob developer platform: https://developers.google.com/admob/

## Remaining production work

1. Select and approve an ad provider / incentive model that permits the intended use.
2. Configure its official ad unit and required app/site review.
3. Implement the provider's signed server-side completion callback in a trusted Appwrite Function.
4. Validate callback signatures and unique event IDs; prevent duplicate events; create verified rows with read permission only for the matching user.
5. Test authentication, permissions, provider review and callback replay protection before public launch.

Never put an Appwrite API key or server secret in browser JavaScript.
