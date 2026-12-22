# CampusBuddy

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