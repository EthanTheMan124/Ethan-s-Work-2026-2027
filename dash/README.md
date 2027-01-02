# Muse Dash

Personal dashboard served from the home server laptop (nginx, basic auth —
password not in this repo). The page itself (`index.html`, with a `dash-data`
JSON block rewritten by a 6-hour refresh) is not tracked here; this folder
holds the layers and service that plug into it.

![Dash header with theme picker](screenshots/dash-header.svg)

*Header and theme picker (Dark theme).*

![Honey earnings graph](screenshots/honey-graph.svg)

*Honey earnings graph with Hourly/Daily/Weekly views — bars are honey
gained per period, red is a big spend.*

![Fun corner](screenshots/fun-corner.svg)

*Fun corner: daily word game and Question of the Day.*

## Pieces

- `dash_control.py` — localhost-only control service (127.0.0.1:8099, nginx
  proxies `/dash/api/` behind the dash auth). Powers the action buttons:
  start/stop the Paper and Fabric Minecraft servers, check/restart/stop the
  Bee Swarm macro on macro-pc over SSH (tailnet address is a placeholder in
  this copy). Also records honey totals every 15 minutes into
  `honey-history.json` (90-day retention) and serves them at
  `GET /dash/api/honey-history`. Also serves `GET /dash/api/tailscale`
  (added 2027-01-02): tailnet device names + online/offline + last-seen
  from `tailscale status --json`, cached 30s, no IPs/keys — behind the
  same dash auth. POSTs must carry the `X-Dash: 1` header.
- `dash-actions.js` — wires the page's buttons to the control service,
  including the Send to Muse inbox.
- `dash-fun.js` / `dash-fun.css` — fun layer: theme picker (Classic / Dark /
  Honey / Spidey, CSS variables, persisted in localStorage), daily 4-letter
  word game, Question of the Day card.
- `dash-extras.js` — extras layer (added 2026-12-30/31, YouTube stats 2027-01-01, Tailscale monitor 2027-01-02), rendering from an
  `extras` object in the dash-data JSON with baked-in fallbacks:
  - **Honey earnings graph** — gain bars with Hourly (24h) / Daily (14d) /
    Weekly (12w) tabs, hover/tap tooltips with exact gain and running total,
    red bars for big spends. Fed by `/dash/api/honey-history` with the
    embedded JSON history as fallback.
  - **SSA round-two fund tracker** — progress toward 15T honey with the 2T
    spending-cap floor (13T) marked, live total/ETA from the status poll.
  - **YouTube stats card** — subscribers/videos/total views, latest long
    video, and recent Shorts performance (views/likes), refreshed with
    the dash data.
  - **Shorts queue card** — last published Shorts and the remaining queue.
  - **Work schedule card** — upcoming shifts and payday from the calendar.
  - **Tailscale card** — live device monitor: online devices first with
    green dots, offline with grey dots and relative last-seen, polled
    from `/dash/api/tailscale` every 60s while the page is open. No
    device data is baked into the page or this repo.
  Fallback data in this copy is generic; the live page gets real values from
  the refresh-written JSON.

## Layout notes (2026-12-30/31)

- Card spacing tightened across the page (main column gap 44→28px, group
  grid gap 22→16px, side rail 30→20px).
- Group cards use masonry packing via CSS columns so short cards don't leave
  voids under them:

  ```css
  .groups{ column-count:2; column-gap:16px; } /* 3 columns ≥1500px */
  .group-card{ break-inside:avoid; margin-bottom:16px; }
  ```

  CSS columns reflow natively through filter/search re-renders and the
  fun/extras layers injecting content; card order is column-major.
