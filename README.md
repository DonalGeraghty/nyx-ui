# Nyx

Nyx is the React frontend for nutrition, habits and finance. Use **Ask Nyx** for meal analysis and finance questions, and **Account → Workspaces** to choose which areas appear. Janus handles authentication and data. For system architecture and integrations, see [Atlas](https://github.com/DonalGeraghty/atlas-docs).

## Run locally

Use the Node version in [`.nvmrc`](.nvmrc).

```sh
npm ci
```

For the synthetic demo, start Janus from its checkout with `go run ./cmd/janus demo`. Then run this in Nyx:

```sh
npm run dev:demo
```

Open [the local app](http://127.0.0.1:5173) and select **Open local Janus demo**. Demo data resets when Janus restarts. The demo uses synthetic data and runs without production credentials. See the [Janus development guide](https://github.com/DonalGeraghty/janus-api#development) for its Go requirements.

To use another Janus instance, copy [`.env.example`](.env.example) to `.env.local`, set `VITE_JANUS_API_URL` to that instance's API origin, and run `npm run dev`. The API origin is public frontend configuration.

## Check a change

```sh
npm run check
npm run build
```

`check` runs ESLint and Vitest. `build` also verifies the production bundle.

## Release

The [release workflow](.github/workflows/deploy-gcp.yml) builds and pushes the image on `main`, updates the existing Nyx Cloud Run service image, and checks `/health`. It authenticates through Google Cloud Workload Identity Federation. [Olympus](https://github.com/DonalGeraghty/olympus-infra) owns the Cloud Run runtime settings. See [Atlas deployment documentation](https://github.com/DonalGeraghty/atlas-docs/blob/main/infrastructure/cloud-deployment.md) for shared deployment configuration.
