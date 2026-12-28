# CampusBuddy

## Guest onboarding and career snapshot

The MVP starts with Login and Register buttons that both continue as a guest;
no credentials are requested or stored. Students choose a GitHub username,
career interests, and skills from dropdowns. LeetCode and LinkedIn profile
links are optional references and are not analyzed or sent to external APIs.
Optional links and chatbot messages remain only in browser memory/storage.
Users can clear their local profile and synced application records from the
dashboard.

`POST /api/readiness` reads a student's public GitHub profile and up to 100
recently updated public repositories. Its explainable score combines evidence
for listed skills (40 points), interest matches in repository names,
descriptions, languages, or topics (35 points), and public repository count
(25 points, capped at five repositories). The resulting level is an MVP
snapshot, not a hiring or placement prediction. Inputs are processed for the
readiness request and are not saved by the API. The frontend separately syncs
the selected profile snapshot to the guest's private Supabase records.

After the readiness snapshot, Campus Buddy generates an initial four-week
roadmap using the first selected interest as a starting focus. Students can
change the career goal and regenerate it. The roadmap and help chatbot send
only the student's selected interests, skills, chosen goal, readiness level,
and GitHub-derived languages/matches to Gemini; the GitHub username and
profile URL are not sent.

The dashboard navigation separates the readiness overview, personalized
learning, Buddy chatbot, peer matches, mentor matches, and opportunities into
their own workspaces. The chatbot requires `GEMINI_API_KEY`. Peer/mentor
matches and opportunities are clearly labeled sample data; the project does
not yet have a real member directory or live event feed.

The Placement readiness workspace includes a short career-preparation quiz and
a mock-interview feedback flow. Quiz and mock-interview submissions are stored
in the `placement_assessments` table for the current guest account. Gemini is
preferred for interview feedback; a transparent local fallback is returned
when the API key is not configured.

## Supabase data

The frontend syncs the GitHub profile reference, interests, skills, readiness
snapshot, recommendations, and current learning roadmap to Supabase. It uses
Supabase anonymous authentication; no email or password is collected.
Anonymous sessions are tied to the browser and cannot restore a guest account
on another device. LinkedIn/LeetCode references and chatbot messages are not
synced. Demo peer/mentor profiles and sample opportunities are not database
records.

Before using cloud sync, run
`supabase/migrations/20261222100000_guest_profiles_and_roadmaps.sql` in the
Supabase SQL Editor. Then enable anonymous sign-ins in the Supabase Auth
settings. The migration creates `profiles` and `learning_roadmaps`, enables
row-level security, and restricts each authenticated guest to their own rows.
It also creates `placement_assessments` for quiz and mock-interview history.
Clearing the profile deletes these application records and signs out; it does
not delete the underlying anonymous Auth user.

Copy `frontend/.env.example` to `frontend/.env.local` and set the Project URL
and a publishable or legacy anon key from Supabase Project Settings > API.
Vite variables are included in the public frontend bundle, so never use a
secret or `service_role` key. For Render, set the same `VITE_` variables on
the frontend Static Site and redeploy.

Run the focused backend tests from the repository root with:

```sh
python -m unittest discover -s backend -p "test_*.py"
```

For local development, add the settings from `backend/.env.example` to
`backend/.env`, preserving any existing secrets, and copy
`frontend/.env.example` to `frontend/.env.local`. Set `PORT` and `FRONTEND_URL`
in the backend environment, and `VITE_FRONTEND_PORT` and `VITE_API_BASE_URL`
in the frontend environment. Keep local port values in these environment files,
not in source code.

Then run the backend from the repository root:

```sh
python backend/main.py
```

Use this entry point so the backend reads `PORT` from its environment; a bare
`uvicorn main:app --reload` command uses Uvicorn's own default port instead.

## Deploy the API to Render

For a new API service, create a Render Blueprint from this repository and use
`render.yaml`. It configures FastAPI to install dependencies from `backend/`,
listen on Render's assigned port, and expose `/` as its health check. If you
already have an API service, update that service's settings instead; creating
a Blueprint will create a separate service.

Set `GEMINI_API_KEY` in the Render service's environment variables before using
the roadmap endpoint. If the frontend is hosted on a different origin, set
`FRONTEND_URL` to that frontend's origin so the API allows browser requests
from it.

## Deploy the frontend to Render

Create a Render Static Site with `frontend/` as its root directory, `npm ci &&
npm run build` as its build command, and `dist` as its publish directory. Set
the build-time environment variable `VITE_API_BASE_URL` to the backend's
origin, such as `https://campusbuddy-dyw1.onrender.com`. Set the backend's
`FRONTEND_URL` to the Static Site's origin.