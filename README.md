# CloudWise

**Overview:** CloudWise recommends cloud service and deployment models, compares costs, and simulates elasticity for student workloads.

Student: VISHESH KUMAR · Roll number: 2500320101328 · Problem: 2

## Parameters

All rates and assumptions used by the calculator are in [`config/rates.js`](config/rates.js). The currency is Indian rupees.

| Item | Value |
| --- | ---: |
| Target utilisation | 70% |
| Minimum serving instances | 1 per hour |
| IaaS scale-up delay | 1 hour, using the previous-hour needed count |
| Small IaaS | ₹4/hour, 100 req/s |
| Medium IaaS | ₹8/hour, 200 req/s |
| Large IaaS | ₹16/hour, 400 req/s |
| Reserved IaaS | 40% discount; paid for all 720 hours |
| PaaS | ₹6/hour per serving instance, 150 req/s; a new instance serves next hour, with at most one added per hour |
| SaaS | ₹150/user/month, unlimited capacity |
| On-premise | Large capacity; ₹2,40,000 hardware cost amortised over 36 months plus ₹3,000/month/server |
| Storage | ₹2/GB-month |
| Data transfer out | ₹5/GB |
| Month | 30 days / 720 hours |

### Assumptions and rules

- The 24-hour request curve repeats daily, so hour 0 follows hour 23.
- Needed instances = `max(1, ceil(req/s / (capacity × 0.70)))`.
- IaaS serving instances per hour = `min(needed now, needed in the previous hour)`.
- PaaS serving instances per hour = `min(needed now, needed in the previous hour, serving in the previous hour + 1)`. A new instance serves traffic only from the next hour, and PaaS adds at most one instance at a time.
- An SLA breach hour has fewer serving instances than needed instances. Compute billing uses serving instances.
- On-demand IaaS computes a month for Small, Medium, and Large and picks the cheapest monthly result. Its daily serving curve repeats for 30 days.
- Reserved-only IaaS and on-premise are sized for peak demand. Reserved IaaS is charged for all 720 hours after its 40% discount.
- Storage and transfer apply to IaaS and PaaS, not SaaS or on-premise.
- PaaS cost and breach estimates use the steady repeating 24-hour curve, with hour 0 wrapping from hour 23, then multiply daily results by 30.
- For the service recommendation, OS control selects IaaS. Otherwise, PaaS is checked for SLA breaches. Any PaaS breach selects unlimited-capacity SaaS; if PaaS meets demand, the lower estimated monthly PaaS/SaaS cost wins.
- For deployment, campus-only data selects private cloud, or hybrid cloud when peak/average is at least 3. Otherwise, shared organisations select community cloud. Public cloud is the default. If campus data and shared organisations are both selected, the campus rule takes priority.
- The elasticity baseline provisions the peak needed-instance count for all 720 hours. Waste percentage = `(fixed-peak instance-hours - needed instance-hours) / fixed-peak instance-hours`. Savings compare fixed-peak with elastic compute using the same hourly instance price.
- The reserved/on-demand optimizer checks each VM size and distinct serving count. The reserved portion is billed for 720 hours at 40% off; on-demand covers serving instances above the reserved count. IaaS SLA hours still follow the IaaS serving rule.
- The break-even chart charges the full ₹2,40,000 hardware cost in on-premise month 1, then adds monthly per-server running cost. Cloud cumulative cost is the selected cloud monthly estimate multiplied by each month.
- The report uses browser print styling and creates no server-side file.

### Worked example

Use 1 user, 0 req/s in all 24 hours, 0 GB storage, and 0 GB data out. Needed is `max(1, ceil(0 / capacity)) = 1` each hour.

- On-demand Small IaaS: `1 × ₹4 × 24 × 30 = ₹2,880`. Medium costs ₹5,760 and Large costs ₹11,520, so Small is selected.
- Reserved Small IaaS: `1 × ₹4 × (1 - 0.40) × 720 = ₹1,728`.
- PaaS: `1 × ₹6 × 720 = ₹4,320`.
- SaaS: `1 × ₹150 = ₹150`.
- On-premise: `₹2,40,000 / 36 + 1 × ₹3,000 = ₹9,666.67` per month.

## Architecture

```mermaid
flowchart LR
  U[Student in browser<br/>CloudWise is SaaS] --> UI[Next.js App Router UI<br/>React form and Recharts]
  UI -->|estimate and save requests| V[Vercel Hobby<br/>Next.js pages and Route Handlers<br/>PaaS]
  UI -->|local preview| C[lib calculations<br/>validation, recommendation, cost, elasticity]
  V -->|scenario documents| DB[(MongoDB Atlas M0<br/>managed database / DBaaS)]
  V -->|same calculations for API| C
```

![CloudWise architecture](docs/architecture.png)

The browser holds an unsaved form only while the page is open. Saved scenarios live in MongoDB Atlas; the server does not keep user sessions. There is no login. The code is grouped by purpose:

The browser also runs the same pure calculations for an immediate preview; the API recalculates submitted workloads on the server.

| Layer | Files | Service model |
| --- | --- | --- |
| User-facing CloudWise | `app/`, `components/` | SaaS from the student's point of view |
| Managed web runtime and API | Vercel Hobby, Next.js Route Handlers | PaaS |
| Saved scenario database | MongoDB Atlas M0 | DBaaS, a managed database service commonly grouped under PaaS |
| Reusable calculations | `lib/`, `config/rates.js` | Application code; no separate service |

## Proof of zero cost

For this educational, personal, non-commercial demo, the selected hosting tiers have a listed price of $0/month or $0/hour:

| Resource | Free tier | Evidence |
| --- | --- | --- |
| Web app and API | Vercel Hobby, $0/month | [Vercel pricing](https://vercel.com/pricing) and [Hobby plan limits](https://vercel.com/docs/plans/hobby) |
| Saved data | MongoDB Atlas M0, $0/hour; 512 MB storage | [MongoDB Atlas pricing](https://www.mongodb.com/pricing) and [free cluster limits](https://www.mongodb.com/docs/atlas/reference/free-shared-limitations/) |
| App domain | Default `*.vercel.app` URL | Included with deployment; no custom domain is required |
| Charts and app libraries | Open-source npm packages | No runtime service subscription is used by the app |

The app does not buy a domain, enable paid Atlas backups, or use paid APIs. This is a zero-cost software-tier estimate, not a guarantee of uninterrupted service: Vercel Hobby has usage caps and may pause a feature after its included usage is exceeded; Atlas M0 has storage and throughput limits. Vercel Hobby is intended for personal, non-commercial use, as described in its [plan terms](https://vercel.com/legal/terms). Internet service, a computer, taxes on any separately purchased service, and the student's time are outside this estimate.

## Scaling to 800 users

The form's user count is not a request-rate forecast. Enter a 24-hour req/s curve to estimate capacity; actual concurrent usage, request shape, storage, and data transfer must be measured before making a production capacity claim.

Example: 800 users, a flat peak of 80 req/s every hour, and 0 GB storage/data out:

| Model | Capacity calculation | Monthly compute estimate |
| --- | --- | ---: |
| On-demand IaaS | Small needs `ceil(80 / 70) = 2` instances; Small and Medium tie on cost, and Small is selected | ₹5,760 |
| Reserved IaaS | Two Small instances × ₹4 × 60% × 720 hours | ₹3,456 |
| PaaS | `ceil(80 / 105) = 1` instance | ₹4,320 |
| SaaS | 800 users × ₹150 | ₹1,20,000 |
| On-premise | One Large server; ₹2,40,000 / 36 + ₹3,000 | ₹9,666.67 |

At 80 req/s, Small IaaS has 140 req/s of target-utilisation capacity (`2 × 100 × 70%`), and one PaaS instance has 105 req/s. The example assumes a flat curve, so it has no ramp-up breach hours. A different curve can produce different costs and SLA breaches. Atlas M0 is limited to 512 MB and up to 100 operations/second; 800 users do not mean 800 database operations/second, so inspect real usage and the [Atlas free-tier limits](https://www.mongodb.com/docs/atlas/reference/free-shared-limitations/). Vercel Hobby also has included monthly usage caps. The calculator is a planning model, not a load test or a guarantee that either free tier will support a particular concurrency level.

## Setup and API

### Local setup

1. Install Node.js 20.9 or newer and npm.
2. Run `npm install`.
3. Create a MongoDB Atlas M0 cluster, a database user, and a database named `cloudwise`.
4. Copy `.env.example` to `.env.local`; add the Atlas connection string and your roll number. Do not commit `.env.local`.
5. Run `npm run dev`, then open `http://localhost:3000`.

Set the same `MONGODB_URI`, `MONGODB_DB`, and `ROLL_NO` values in Vercel project environment variables. Vercel provides `VERCEL_GIT_COMMIT_SHA` during deployment.

### Commands

```bash
npm run dev
npm test
npm run build
npm start
```

### API

`GET /health` returns the roll number, problem number, and deployment commit SHA (or `local` during local development).

`POST /api/estimate` accepts either a workload directly or `{ "workload": { ... } }`. The response includes service/deployment recommendations, all six monthly cost breakdowns, and IaaS/PaaS hourly elasticity results. Invalid JSON or fields return HTTP 400 with a message and field errors.

```json
{
  "name": "Example",
  "users": 1,
  "hourlyRps": [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  "storageGb": 0,
  "dataOutGb": 0,
  "osControlNeeded": false,
  "dataMustStayOnCampus": false,
  "sharedByOrganisations": false
}
```

`POST /api/scenarios` accepts `{ "workload": { ... } }` and saves it with calculated recommendations and costs. `GET /api/scenarios` lists saved scenarios, and `GET /api/scenarios/{id}` fetches one. The UI provides the same save action, detail page, and two-scenario comparison.

The workload results also include a 36-month cumulative on-premise/cloud break-even chart, an automatically selected reserved-plus-on-demand IaaS mix, and a print report that can be saved as PDF through the browser.

## Links

- [Live demo](https://YOUR-APP.vercel.app)
- [Health endpoint](https://YOUR-APP.vercel.app/health)
- [Source repository](https://github.com/vishesh007-kr/cloudwise)
- [Vercel Hobby](https://vercel.com/docs/plans/hobby)
- [MongoDB Atlas M0](https://www.mongodb.com/docs/atlas/tutorial/deploy-free-tier-cluster/)
- [Next.js App Router](https://nextjs.org/docs/app)
- [Recharts](https://recharts.github.io/)

## Declaration

This is an individual college hackathon project by [NAME] ([ROLL_NO]). OpenAI Codex (ChatGPT) was used as an AI coding assistant to help draft and revise application code and documentation. The student is responsible for reviewing, understanding, testing, and explaining every file and calculation.
