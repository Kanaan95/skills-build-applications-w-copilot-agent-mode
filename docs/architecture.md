# OctoFit Tracker architecture

OctoFit Tracker is a three-tier application for a school fitness program. The starter code includes API contracts and intentionally incomplete implementation points so you can use GitHub Copilot agent mode in a test-driven loop.

![Three-tier OctoFit architecture](../.github/images/octofit-architecture.svg)

## Tier boundaries

- **Presentation tier**: React 19, Vite, React Router, Bootstrap, and a shared API client in `octofit-tracker/frontend/src`.
- **Logic tier**: Express and TypeScript routes/services in `octofit-tracker/backend/src` expose `/api/*` behavior on port `8000`.
- **Data tier**: Mongoose models and seed data in `octofit-tracker/backend/src/models` and `src/scripts/seed.ts` persist to MongoDB on port `27017`.

## Ports and environment rules

- MongoDB: `27017`
- Express API: `8000`
- Vite frontend: `5173`
- The browser calls relative `/api` paths. Vite proxies them to `http://localhost:8000`, so the unauthenticated API port stays private in Codespaces. `VITE_API_BASE_URL` can override the base URL.

## API contract

| Capability | Method and path | Expected behavior |
| --- | --- | --- |
| Activity tracking | `GET /api/activities`, `POST /api/activities` | List and create valid activity records. POST accepts `userId`, `teamId`, `type`, and `minutes`; `userId` and `teamId` must be well-formed IDs for an existing user and team; otherwise respond with a deliberate 4xx (never a 500 from a cast error). A created activity stores the submitted `user`, `team`, `type`, and `minutes` plus computed `points` and `occurredAt`. |
| Teams | `GET /api/teams`, `POST /api/teams` | List and create teams with members. Created and listed teams keep the submitted `name` and `mascot`. Reject a team without a name with `400`. |
| Leaderboard | `GET /api/leaderboard` | Return teams ordered by the sum of their activity points, highest first. Each entry has `teamName`, `totalPoints`, and a 1-based `rank`. |
| Workout suggestions | `GET /api/workouts/suggestions/:userEmail` | Recommend workouts from recent activity patterns for the matching seeded user's email address. The first suggestion's `focus` matches that user's goal or recent activity, with a `reason` explaining why. An email with no matching user returns a deliberate 4xx (for example, `404`). |

## Implementation decisions

Record your plan here before editing code.

- Presentation tier decision: Use React routes and components in `octofit-tracker/frontend/src`, with `src/api/client.ts` owning API URL construction and fetch behavior. Render explicit loading, empty, success, and accessible error states for each capability.
- Logic tier decision: Keep Express route handlers thin and put data validation and business operations in `octofit-tracker/backend/src/services/octofitService.ts`. Return deliberate 4xx responses for invalid input and use the shared database configuration.
- Data tier decision: Define required fields and relationships in Mongoose schemas, keep member lists as ObjectId arrays, and seed representative records with stable upserts that preserve unrelated data.
- Activity tracking approach: Validate `userId`, `teamId`, activity type, and minutes before writing; verify both references exist; compute positive points and set `occurredAt` in the service layer.
- Team management approach: Reject teams without a name, preserve the submitted name and mascot, default missing members to an empty array, and expose member ObjectIds in API responses.
- Leaderboard approach: Aggregate `Activity.points` by team, sort totals highest first, and add one-based ranks to entries containing `teamName` and `totalPoints`.
- Workout suggestions approach: Find the user by email, infer a focus from recent activity or the user's fitness goal, match a workout to that focus, and include a reason. Return a 4xx for an unknown email.

## Test plan

Record the commands you run and what each failure means.

- Data-tier command: `npm run test:data --prefix octofit-tracker/backend`
  - Result: 4 of 5 tests fail and 1 passes. Failures indicate missing Mongoose required-field validation for users, teams, activities, and workouts. The remaining seed/idempotency test passes.
- API command: `npm run test:api --prefix octofit-tracker/backend`
  - Result: all 4 tests fail. HTTP `501` placeholders, empty leaderboard data, and generic workout selection indicate that activity/team service validation and leaderboard/workout logic are unimplemented.
- Frontend command: `npm test --prefix octofit-tracker/frontend`
  - Result: all 15 tests fail. Missing route content and fetch calls indicate that the presentation views and accessible loading, empty, and error states are unimplemented.
- Backend build command: `npm run build --prefix octofit-tracker/backend`
  - Result: passes, confirming that the starter's TypeScript project structure builds despite contract failures.
- Frontend build command: `npm run build --prefix octofit-tracker/frontend`
  - Result: passes, confirming that the React/Vite project structure and TypeScript compile before presentation behavior is complete.
