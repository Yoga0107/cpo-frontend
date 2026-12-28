# CPO Frontend

Vue 3 + Vite client for the CPO backend (login, forgot password, module review).

```
npm install
cp .env.example .env
npm run dev        # http://localhost:5173, /api proxied to VITE_DEV_API_TARGET
npm test
npm run build
```

Backend needs `CPO_SESSION_COOKIE_SECURE=false` for plain-http local development.

## Backend topology

All requests go to the same origin and the gateway routes them. With the monolith nothing changes.
When a domain is extracted, point its gateway upstream at the new service:

```
docker build -t cpo-frontend .
docker run -p 8080:80 \
  -e DEFAULT_UPSTREAM=api:8000 -e AUTH_UPSTREAM=auth-svc:8000 \
  -e PLANT_UPSTREAM=plant-svc:8000 cpo-frontend
```

Separate origins are also supported through `VITE_API_<SERVICE>_URL`, but then the backend must send
CORS headers with credentials and a `SameSite=None; Secure` cookie, which it does not today.
