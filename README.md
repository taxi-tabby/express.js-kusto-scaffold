# create-kusto-app

Scaffold a new [Express.js-Kusto](https://github.com/taxi-tabby/express.js-kusto) project in one command.

## Usage

```bash
npm create kusto-app@latest my-app
# or
npx create-kusto-app my-app
# or
pnpm create kusto-app my-app
# or
yarn create kusto-app my-app
```

You'll be asked for a project directory, which extensions to enable (e.g. React),
your package manager, and whether to install dependencies and initialize git.

## Options

```
create-kusto-app [directory] [options]

  --react               React frontend (SSR/CSR)
  --socket              WebSocket routes
  --schedule            Scheduled jobs (cron)
  --queue               Background task queue (Redis or PostgreSQL)
  --rate-limit          Rate limiting
  --metrics             Prometheus metrics (Node.js 22, 24 or 26+)
  --no-install          skip dependency installation
  --no-git              skip git initialization
  --pm <npm|pnpm|yarn>  force a package manager (default: auto-detect)
  --ref <branch|tag>    template git ref to download (default: template)
  -y, --yes             accept all defaults, no prompts
  -h, --help            show help
  -v, --version         print version
```

## What you get

- An Express.js-Kusto backend (TypeScript, convention-based routing, multi-DB Prisma, CRUD generator).
  The framework is installed from npm as `@expressjs-kusto/core`, so the project contains only your own
  code in `src/app`. Update it with `npm install @expressjs-kusto/core@latest`.
- Optionally, a minimal working React page wired through the `@expressjs-kusto/react` extension. Its
  dependencies (`react`, `react-dom`, `react-router-dom`, `lucide-react`, `@expressjs-kusto/react`) are
  pinned to their latest published versions at scaffold time — if the npm registry is unreachable, the
  template's bundled versions are kept.

## Extensions

Choose any of them in the prompt or with their flags, for example `npx create-kusto-app my-app --socket --queue`.
Each one is installed from npm in its latest version and activated in `src/app/extensions/`.

| Flag | Package | What is set up besides |
|---|---|---|
| `--react` | [`@expressjs-kusto/react`](https://github.com/taxi-tabby/express.js-kusto-ext-react) | a page at `/app` |
| `--socket` | [`@expressjs-kusto/socket`](https://github.com/taxi-tabby/express.js-kusto-ext-socket) | an echo socket at `ws://localhost:3000/echo` |
| `--schedule` | [`@expressjs-kusto/schedule`](https://github.com/taxi-tabby/express.js-kusto-ext-schedule) | an example job in `src/app/jobs/` |
| `--queue` | [`@expressjs-kusto/queue`](https://github.com/taxi-tabby/express.js-kusto-ext-queue) | an example task in `src/app/tasks/`, and `QUEUE_BROKER` in `.env`. Blank keeps tasks in memory during development; the production build does not start without it. |
| `--rate-limit` | [`@expressjs-kusto/rate-limit`](https://github.com/taxi-tabby/express.js-kusto-ext-rate-limit) | nothing is limited yet; check `TRUST_PROXY` in `.env` |
| `--metrics` | [`@expressjs-kusto/metrics`](https://github.com/taxi-tabby/express.js-kusto-ext-metrics) | `GET /metrics`, and `METRICS_TOKEN` in `.env`. Needs Node.js 22, 24 or 26+. |

With `--socket`, `--schedule` or `--queue`, `src/index.ts` also gets a handler that finishes the work in progress when
the server is stopped.

## Requirements

Node.js >= 20.19.

## Template

The template is the `template` branch of the framework repository, which is updated with every framework
release. Use `--ref template-beta` for the latest beta.

## License

ISC
