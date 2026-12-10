# Docker deployment

Runs MongoDB, the backend and the frontend (static build served by nginx).

```sh
cd deploy
cp .env.example .env   # optional, edit as needed
docker compose up -d --build
```

- Frontend: http://localhost:8080 (`FRONTEND_PORT`)
- Backend: http://localhost:3000 (`BACKEND_PORT`)

`VITE_BACKEND_URL` is baked into the frontend bundle at build time, so set it to the
backend URL as seen from the browser and rebuild (`docker compose build frontend`)
after changing it. Set `MONGODB_URI` to use an external MongoDB instead of the bundled one.
