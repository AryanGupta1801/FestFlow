# Running FestFlow

## Quick start

Use Node.js 22.14+ or 24. From the project root, run the following commands.

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). Both demos are available without configuration. To use your own organiser account, copy `.env.example` to `.env`, set `ADMIN_EMAIL` and `ADMIN_PASSWORD`, then restart the server.

The frontend uses React and Vite. The Node API uses SQLite on a persistent local disk, private Vercel Blob storage on Vercel, or Netlify Blobs with Netlify Functions.

## Try both roles

Choose **Sign in → Student → Try student demo**. Register for Sonic Bloom, then use the avatar menu to switch to the admin demo. Open **Registrations**, find the request and approve it. Switch back to the student demo and check **My events**.

Each demo runs in its own workspace. Both roles share changes within that demo. Switching roles retains the work. Signing out ends the demo. A demo administrator can only manage that demo. Real registrations require the real administrator account.

## Deploy to Vercel

1. Import the repository as a Vite project, or run `npx vercel link` from the root. The build produces `dist` for static assets and a Node function at `/api/app`.
2. Create a **private** Vercel Blob store and connect it to the production environment. Use a separate store if preview deployments should also handle sign-ins. The Blob SDK reads the credentials from the project environment.
3. Set the server variables below before the first request, then deploy to production. For a CLI deployment, use `npx vercel deploy --prod`.
4. Verify the catalogue and visit `/#demo` to check both roles. The demo data expires after eight days without writes. The shared workspace has no expiration.

Reads bypass the CDN so that a role switch sees the last write. Every update uses the previous document's ETag to detect an intervening write. Stale updates retry against the latest version.

## Deploy to Netlify

1. Use this repository or fork it to your own GitHub account. Keep `.env`, `node_modules` and `data` out of Git.
2. In Netlify choose **Add new project → Import an existing project**, select your repository, and point the base directory at the project root. Netlify reads the build command, output directory, functions directory and Node version from `netlify.toml`.
3. Before the first visit, add the server variables below in Netlify's environment variables settings. Give them Functions scope. Use a unique, private admin password.
4. Deploy and open the site. Choose **Sign in → Admin**, enter the two values you configured and sign in. To change credentials, update the variables and deploy again.
5. For a live launch, create an event, check **Feature on Discover**, and register from a separate browser profile. Approve the request in the organiser dashboard.

The Netlify function at `/api/app` uses Netlify Blobs for persistent state. No external database credentials are needed. Use a full project deploy. A static folder upload of `dist` alone omits the API and leaves sign-in and data loading unavailable.

If you prefer a terminal, from the project root with Node 22.14+ and a Netlify account, you can run the following.

```sh
npm ci
npx netlify-cli login
npx netlify-cli init
```

Set your server variables in the Netlify project, then deploy with `npx netlify-cli deploy --build --prod`.

## Server settings

| Variable | Value |
| --- | --- |
| `ADMIN_EMAIL` | Email for the single real organiser account |
| `ADMIN_PASSWORD` | Private password of at least 12 characters. Use a password manager. |
| `FESTFLOW_SEED` | Choose `portfolio`, `events` or `empty` before the first request. |
| `DATA_DIR` | On a Node host, a writable persistent folder for SQLite. Defaults to `./data`. |
| `PORT` | HTTP port for the Node server. Defaults to 3000. |

Use server-side variables only. Never prefix credentials with `VITE_`. Real admin login stays disabled without both valid settings. Both demos work without credentials.

## Starting data

- **portfolio** is the default. It includes 16 sample events, 50 fictional student profiles, and sample teams, registrations and standings across 20 colleges. The records support the same actions as newly created records. The untouched sample calendar refreshes after two days until the first real login or sign-up. After that, organisers manage dates and events.
- **events** starts with the event catalogue and no participants.
- **empty** starts with a clean workspace for your own programme. The two private demos still have sample content.

Use a new private store or a new Node data folder for a separate live launch. Changing the seed on an existing store preserves the saved data.

## Test and run the production build

Run the test suite, build the frontend and start the Node server.

```sh
npm ci
npm test
npm run build
npm start
```

Use `npm run dev` for local development with hot reload. For a Node hosting provider, use `npm ci && npm run build` as the build command and `npm start` as the start command. Set a persistent volume for `DATA_DIR`, use one instance, and enable HTTPS. The Netlify version uses its own store. Local changes do not transfer automatically.

## Features

- On **Discover**, use the arrows, swipe or select a progress segment. Search by event, college, venue or category. Filters include date, event status, host, team format and sorting. Bookmark events to find them in **My events → Saved**.
- Students can register individually, create a team, or join an open roster. The organiser approves, waitlists, rejects, revokes or resets requests. Capacity counts approved students. Bulk approval moves overflow to the waitlist. Staff choose whom to promote after a withdrawal.
- **Brackets** supports single elimination and round robin. Teams must meet the minimum approved roster size. Publish to freeze rosters, enter deciding scores, and open the event to see the public draw. Changing a winner clears affected later scores. Removing a draw clears its match history.
- **Leaderboard → Event results** publishes final ranks, scores and remarks. The organiser awards results separately from bracket scores. A team result applies to all approved teammates. Podium finishes earn 5, 3 and 1 points per student for both individual and college standings.
- Notifications appear in the app. Organisers can target an event, one person or all students. Changes refresh on focus and at 25-second intervals while visible. Email and SMS delivery are outside this build.
- **Students**, **Registrations** and **Analytics** offer CSV downloads. Contact details, IDs and private remarks are restricted. Names and colleges appear in team rosters and rankings.
- **Manage events** controls dates, status, entry rules, capacity, prizes, artwork and up to six featured events. Dates and times use India Standard Time. Upcoming events move to completed after their event day.

## Operations and scope

The server hashes student passwords with scrypt and stores session tokens as hashes. Session cookies are HTTP-only and last seven days. Netlify runs scheduled cleanup for abandoned demos. SQLite prunes them when creating a new workspace. State changes use version checks to avoid overwriting concurrent edits.

This version suits portfolios and small campus programmes. Each workspace is stored as one versioned document. For large public registration drives, plan database scaling, account recovery, student identity verification, distributed rate limits, backups and a privacy notice. Student identity is self-reported. The app does not verify college affiliation. Use a clean store before collecting live information.

The included Node tests cover registration limits, role checks, teams, bracket progression, results, storage and demo separation. The Netlify test uses the official local Blobs emulator. Visual assets and fonts are served locally. Bundled font, icon and React notices are in `public/licenses`.
