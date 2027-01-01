# Nyx

**A unified personal management interface for nutrition, habits and finance.**

Nyx is a React/Vite frontend backed by Janus API. It consolidates the earlier standalone personal management frontends into one signed-in experience. The browser does not directly access Firestore, Google Sheets or provider secrets.

[Atlas documentation](https://github.com/DonalGeraghty/atlas-docs) · [Janus API](https://github.com/DonalGeraghty/janus-api) · [Praxis MCP](https://github.com/DonalGeraghty/praxis-mcp)

## Features

| Area | Features |
| --- | --- |
| Ask Nyx (Home) | Conversational meal analysis and reviewed logging; read-only finance questions |
| Nutrition | Food diary, manual entries, history, charts and export |
| Habits | Habit management, check-ins, streaks and calendar |
| Finance | Monthly waterfall, category drilldown, ledger and workbook sync |
| Account | Authentication, provider/model settings, data export and external nutrition token management |

Home is the only assistant entry point: select **Ask Nyx**, then **Food** or **Finance**. The Nutrition and Finance workspaces are for viewing and managing data.

Nyx Account can generate, replace or revoke a dedicated external nutrition token for trusted integrations such as Praxis. The token grants read-only nutrition access via Janus, not access to the normal account session. ChatGPT connects to Praxis through OAuth independently of the Nyx login.

## Finance reporting

Nyx displays Janus's read-only ledger figures. The Overview waterfall shows each month's net budget cash flow; drilldown combines expenses and refunds within their recorded category. The Ledger view shows original values and inclusion/review status. Workbook sync is available through Account settings; legacy Rules links redirect to Overview. No accounting classifications are made in Nyx; entry and reconciliation assistants own those decisions. See [Atlas finance integration](https://github.com/DonalGeraghty/atlas-docs/blob/main/integrations/finance.md).

## Development

Use the Node version from [`.nvmrc`](.nvmrc) and install locked dependencies.

```bash
npm ci
npm run dev
npm run check
npm run build
```

Set `VITE_JANUS_API_URL` to the desired API origin before building or starting Vite. Never embed credentials in Vite environment variables: frontend build configuration is visible to the browser.

For the synthetic local demo, run `python run_demo.py` in Janus, then:

```bash
npm run dev:demo
```

Open the Local Janus demo on the sign-in page. Demo data is temporary and external AI and Sheets requests are disabled.

## Code map

- `src/App.jsx` — application routes and shared layout; `src/components/WorkspaceHeader.jsx` — shared navigation.
- `src/context/` — authentication and per-account tab session (including requests and scroll positions).
- `src/config/assistant.js` — URL-driven assistant modes and topics; `src/config/workspaces.js` — workspace navigation.
- `src/assistant/motion/` — mobile-first navigation, mascot reactions and gaze. Add a reaction by registering its duration, priority and trigger in `registry.js`, styling it in `NyxMascot.css`, and emitting its event only after the relevant action succeeds. AI request activity takes precedence. `NavigationMotion` flies the same expressive portrait between home, chat and the sticky workspace dock; `MotionOutlet` handles committed route entrances; `useContentMotion` handles loaded results and selections without remounting content. Shared press, reveal and dialog feedback lives in `navigation.css`. All honour reduced motion.
- `src/config/api.js` — shared API client; `src/utils/download.js` — common export download lifecycle.
- `src/features/habits` and `src/features/finance` — feature modules.
- `deploy/legacy-redirect` — redirect images for old frontend hosts.

## Deployment

Nyx is built into a static Vite bundle served by nginx on Cloud Run, port 8080. [GitHub Actions](.github/workflows/deploy-gcp.yml) checks the frontend, cache headers and legacy redirects, builds and pushes a Docker image to Artifact Registry, updates the existing Cloud Run service image and checks `/health`. Provision the service and its runtime settings before deploying.

The intended production deployment uses keyless Workload Identity Federation and a dedicated Nyx runtime identity. Set Actions variables:

| Variable | Purpose |
| --- | --- |
| `GCP_WORKLOAD_IDENTITY_PROVIDER` | GitHub OIDC federation provider |
| `GCP_SERVICE_ACCOUNT` | Authorized deployment identity |
| `VITE_JANUS_API_URL` | Optional API origin override |

Production deploys from `main` using Workload Identity Federation. Keep federation variables configured; no persistent deployment keys are needed. Nyx checks release metadata when resumed and offers a refresh without discarding in-progress work.

Legacy redirects are temporary HTTP 302 responses so cutovers can be reversed.

For system architecture, infrastructure, integrations and engineering decisions, see [Atlas Docs](https://github.com/DonalGeraghty/atlas-docs).


### Personalise Nyx

Account → Workspaces controls Nutrition, Finance and Habits. New accounts start with Nutrition enabled and Finance and Habits disabled; existing account preferences are preserved. Disabled workspaces and related Ask Nyx topics are hidden, including old direct links. Settings are synced through Janus on sign-in or reload. Turning a workspace off does not delete data or revoke integrations. The standalone local demo keeps preferences only in memory.

### Meal photos

Ask Nyx → Food accepts up to three temporary photos alongside a text prompt (or
on their own). Use the camera or gallery/file picker; JPEG, PNG and WebP files
are resized and normalized to JPEG before submission to Janus. The photo controls
are enabled only for models marked vision-capable by Janus. Photos are held in
the composer while preparing a message; upload bytes are removed when sent. A
small display-only thumbnail appears in the current in-memory thread with sending
and sent status, and is removed if the request fails or the conversation is reset.
It also disappears on refresh, tab close or logout. A retry or a follow-up that
needs the photo must reattach it. No images are stored in model history, local
storage or meal entries. The normal review and save process is unchanged. The configured AI
provider receives the image and its retention policies apply.
