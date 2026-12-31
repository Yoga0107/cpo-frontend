# CLAUDE.md: CPO Frontend

Prompt context for Claude Code. Read fully before modifying code. Backend rules live in the CPO Backend CLAUDE.md.

## TL;DR

- **Stack**: Vue 3 (script setup) + Vite, Vue Router, Tailwind 3 with the design tokens in `tailwind.config.js`, Vitest + Vue Test Utils.
- **Design source**: Google Stitch exports (login, module review). Tokens, spacing and copy come from them; do not invent new tokens.
- **Backend contract**: standard envelope `{success, data, error:{code,message,details}, meta}`; session is an HttpOnly cookie; every call sends `credentials: include`.
- **Microservice-ready**: the UI never hardcodes a host. Every API module names a service (`auth`, `plants`, `modules`, `rbac`, `userManagement`) and `src/config/services.js` resolves its base URL.

## Language Convention

English for code, comments, commit messages and docs. User-facing strings live in `src/i18n/en.js` and `src/i18n/id.js` and must exist in both.

## Hard Rules

1. **No hardcoded hosts or paths outside `src/config/services.js` and `src/api/*`.** Components never call `fetch`.
2. **One API module per backend service.** A call to a different backend service gets its own function and service name.
3. **Authorization is the backend's job.** The UI hides or disables what the user cannot do, but never decides access.
4. **Plant scope is explicit.** Module review is requested per `plant_id`; multi-plant views merge client-side in `src/lib/mergeModules.js`.
5. **No secrets or tokens in storage.** localStorage holds only the language and the per-user plant scope. The session cookie is HttpOnly.
6. **Errors tell the user what to do.** Map `ApiError.status/code` to a translated message; never show raw backend text.
7. **Same-origin in production.** Serve the SPA and route `/api` through the gateway (`nginx.conf.template`). Do not add CORS to work around a split deployment.

## Structure

```
src/
  api/          # http.js (envelope, ApiError), one file per service area
  config/       # services.js (service → base URL)
  components/   # presentational, no API calls
  composables/  # data orchestration (useModuleReview)
  i18n/         # en.js, id.js, index.js
  lib/          # pure helpers
  router/       # guards: requiresAuth, guestOnly
  stores/       # session
  views/        # LoginView, ModuleReviewView, PlantManagementView
tests/
```

## Agreed Decisions

- Login, forgot-password request, language switcher (EN/ID) and plant multi-select follow the Stitch designs.
- Module Review calls `GET /modules/review?plant_id=&include_upcoming=true` once per selected plant and merges by module key.
- SSO button renders only when `VITE_SSO_ENABLED=true`.
- The session store holds the user's global permissions (`/rbac/me/permissions`). Routes declare `meta.permission`; a route the user cannot open redirects to Module Review. The backend still enforces every call.
- Plant Management is a module card on Module Review (global scope, shown even without a plant), not a menu link. Its route `/plants` needs `plant_management.access`. Entry paths that match an in-app route open with the router; others do a full navigation with `?plants=`. Module Review without any selected plant still requests the global modules.
- Plant Management page (`/plants`): search and status filter are sent to the API, create/edit/activate/deactivate and a read-only members dialog. Deactivation always asks for confirmation and states how many users are affected.
- Dialogs use `components/Modal.vue` (focus trap, Esc to close, focus restored).
- Plant scope is remembered per user in `cpo.scope.plants.<userId>`.

## Open Questions

- Entry point of each module app (`entry_path`) and how the plant scope is handed over (currently `?plants=<ids>`).
- Module version and roadmap target text (not provided by the backend yet).
- Administration screens for users and access (User Management API); plants are done.
- SSO start URL and callback contract.

## Definition of Done

- [ ] `npm test` and `npm run build` pass
- [ ] New strings exist in EN and ID
- [ ] No hardcoded hosts; new endpoints go through a named service
- [ ] Keyboard focus visible, no horizontal overflow at 390px
