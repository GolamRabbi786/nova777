# Provider catalog, admin controls and history polish

## Player experience
- Add a dedicated **Providers** page with every available provider, real provider/API logos, game counts, search, and a clean responsive card grid.
- Upgrade the home provider section and footer with consistent logo cards and a “View all providers” link.
- Make each provider card open `/games?provider=…`, with a branded provider header, logo, game count, search/type filters and the complete paginated game grid.
- Use a clear branded fallback only when a connected API supplies no logo; never invent provider names or game results.

## Admin control
- Add **Admin → Providers** with provider search, game counts, logo preview/edit, visibility, featured status and display ordering.
- Hidden providers disappear from public provider lists and game grids, and their games cannot be launched; existing play history remains intact.
- Keep all provider changes server-validated and admin-only, with safe public reads and immediate catalog refresh.
- Keep existing API, game, player, coin, promo and settings controls unchanged.

## History design
- Polish game and transaction history into clearer summary cards, provider filters, readable status/details and responsive layouts.
- Preserve verified launch counts and virtual-coin movement only; rounds, wins, losses and wager turnover remain unavailable rather than fabricated.

## Verification
- Test provider visibility, launch blocking, filtering, ordering and admin permissions.
- Check mobile and desktop provider grids, provider-to-game navigation, admin controls and history pages in the browser.
- Run the focused unit tests and confirm the preview has no build or runtime errors.
