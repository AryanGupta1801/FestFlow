# FestFlow

**[Live site](https://festflow-aryan.vercel.app/) · [Try the student and admin demos](https://festflow-aryan.vercel.app/#demo)**

FestFlow manages college festivals in Bengaluru, from the first sign-up to the tournament final. Students find events, form teams and track their entries. Organisers review registrations, run tournaments and publish results from the same application.

**React · JavaScript · Node.js · Vite · Vercel Functions · Vercel Blob · SQLite**

[Student dashboard](docs/screenshots/Student.png) · [Organiser dashboard](docs/screenshots/Admin.png) · [Mobile view](docs/screenshots/Mobile.png)

![FestFlow on desktop, with Sonic Bloom featured above the searchable event catalogue](docs/screenshots/Discover.png)

## Follow a registration through both dashboards

Each visitor gets a private demo with 16 events and 50 fictional student profiles across 20 colleges. Switching roles preserves the changes made in that demo.

1. Open the [demo](https://festflow-aryan.vercel.app/#demo) and select **Student demo** to sign in as Arjun Sharma. Open **Discover** and register for **Sonic Bloom**.
2. Switch to the **Admin demo** from the account menu. Open **Review registrations**, search for Arjun Sharma and approve his entry.
3. Switch back to the student view. The event now appears in **My schedule**, and the inbox shows the approval.

## Engineering decisions

| Problem | Implementation |
| --- | --- |
| Two approvals compete for the last spot | The [API](server/api.js) retries a conflicting write against the latest state and checks capacity again. Bulk approvals move overflow to the waitlist. |
| A corrected score changes a tournament winner | The [bracket engine](server/brackets.js) recalculates the affected path to the final and preserves scores in independent branches. It also schedules round-robin matches for odd and even team counts. |
| Visitors need to try admin actions safely | The [server](server/actions.js) checks permissions for each action. Each demo has its own storage key, separate from shared registrations and other demos. |
| An admin publishes a team result | The server records the result for every approved member. The leaderboard calculates student and college standings from those results. |

## Architecture and testing

The [React client](src/) uses a shared API for the student and organiser views. The same registration rules run with [SQLite locally](server/index.js) and [private Blob storage on Vercel](server/vercel-store.js). A versioned document per workspace keeps related changes together. For large festivals with frequent concurrent writes, the next step would be to split data by event and use database transactions for seat allocation.

Nine [automated tests](test/) cover role permissions, capacity limits, team membership, score corrections, demo isolation and conflicting writes.

[Local setup, tests and deployment](docs/SETUP.md)
