# EN2H Booking Platform — Dashboard (Frontend)

A dark, glassmorphism "Project Monitoring Dashboard"-style UI for the EN2H Booking Platform API — built as plain HTML/CSS/JS (no build step), so it can be opened directly in a browser or served statically.

## What it does

- **Sign in / Register** against `POST /auth/login` and `POST /auth/register`.
- **Overview**: live KPIs (total bookings, active services, pending bookings, estimated revenue), a 14-day bookings trend line chart, a status-breakdown donut chart, an animated capacity-utilization ring, and a recent-bookings feed.
- **Services**: paginated table with search + active/inactive filter, create/edit modal, delete with confirmation. Mutations are sent with the JWT from login.
- **Bookings**: paginated table with search + status filter, create-booking modal (public, no auth needed — matches the API), update-status modal, and cancel action. Terminal bookings (cancelled/completed) have their cancel action disabled to mirror the API's business rules.
- **API Connection** settings page to point the dashboard at a different API base URL (defaults to `http://localhost:3000/api/v1`).

## Running it

1. Start the backend: `npm run start:dev` (from the project root).
2. Open `frontend/index.html` directly in your browser, **or** serve the folder statically, e.g.:
   ```bash
   npx serve frontend
   # or
   python3 -m http.server 5500 --directory frontend
   ```
3. Sign in with the demo admin (`admin@en2h.com` / `Admin@123`, after running `npm run seed`) or create a new account.

## Notes

- Uses [Chart.js](https://www.chartjs.org/) via CDN for charts — no bundler required.
- All state is kept in `localStorage` (JWT + API base URL) and re-fetched from the API on every view switch — there's no separate backend for the dashboard itself.
- Design tokens (colors, type, spacing) live at the top of `css/style.css` as CSS custom properties if you want to reskin it.
