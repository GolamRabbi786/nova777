<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- Game catalog and launches go through `src/lib/catalog.server.ts`, which merges every enabled `game_apis` row (BigBang adapter in `bigbang.server.ts`, configurable JSON adapter helpers in `custom-api.ts`); browser code calls `src/lib/games.functions.ts`. Why: provider API keys (incl. `BIGBANG_API_KEY`, which doubles as the wallet HMAC secret) must never reach the browser.
- `game_apis.api_key` is write-only for admins (column-level SELECT grant excludes it); only server code reads it via the service client. Why: keys can be saved from the admin panel without ever being sent back to a browser.
- Game ids are site-wide keys from `makeGameKey`: bare number for BigBang, `<slug>:<id>` for other APIs; favourites/plays use `game_key` (old `game_id` is deprecated). Why: several APIs can share raw ids, and old BigBang favourites must keep working.
- Provider visibility, logos, featuring and ordering come from `provider_settings`, merged by `provider-settings.ts`; hidden providers are excluded from public catalogs and blocked at launch while history remains. Why: admins control a whole provider without deleting its API or past activity.
- Games always launch in BigBang demo mode (`demo: true`); the site wallet is virtual coins only. Why: no real-money flow exists and none should be added implicitly.
- Coin balance changes only through security-definer RPCs (`claim_free_coins`, `daily_checkin`, `redeem_promo`, `admin_adjust_coins`, `admin_review_coin_request`, `request_virtual_coin_withdrawal`, `admin_review_coin_withdraw_request`); players have column-limited UPDATE on `profiles`, and VIP/block/admin changes go through `admin_*` RPCs that check `has_role`. Why: prevents players editing their own balance or status.
- Bonus amounts, top-up limits, notice, contact links and maintenance live in the single `site_settings` row, read by the RPCs and `useSiteSettings`. Why: the admin changes them without a code change.
- Admin login (`adminSignIn`) checks `ADMIN_USERNAME`/`ADMIN_PASSWORD` secrets, then signs in a dedicated auth account whose real password is `ADMIN_ACCOUNT_SECRET`. Why: the auth service rejects short breached passwords, and admin credentials must not live in code.
- `/admin/*` pages render inside `AdminShell` behind the client gate in `src/routes/admin.tsx`; every admin server function re-checks `has_role` and admin tables use admin RLS policies. Why: the gate is only UX, the server is the real check.
- Login is phone + password; the phone maps to a synthetic email via `phoneToEmail` in `src/lib/brand.ts` (auto-confirm is on). Why: auth requires an email and no SMS provider is set up.
- Member pages use `MemberLayout` (light `.theme-member` tokens); lobby pages use `AppShell` (dark). Why: keeps the two visual themes in tokens, not per-component colors.
- Site name lives only in `BRAND` in `src/lib/brand.ts`.
- Phone installation is a manifest-only PWA with no app-shell service worker. Why: home-screen installation was requested, offline mode was not, and this avoids stale preview caches.

- Withdrawal requests use `coin_withdraw_requests` and atomic security-definer RPCs; request creation holds the full amount, approval never deducts twice, and rejection refunds once under row locks. Why: prevents concurrent overspending, duplicate review, and unauthorized balance changes.
- History reports share `history-report.ts` aggregation and `GameHistoryReport`; game counts are launches, while rounds/wins/losses/wager turnover remain unavailable until a verified provider result feed exists. Why: a demo iframe launch does not report round outcomes and wallet movement is not wager turnover.
- Date-scoped history queries read every page with stable ordering and owner filters for member reports. Why: reporting totals must not silently stop at a fixed row limit or include other players' activity.
