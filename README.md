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

  --react               enable the React extension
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

## Requirements

Node.js >= 20.19.

## Template

The template is the `template` branch of the framework repository, which is updated with every framework
release. Use `--ref template-beta` for the latest beta.

## License

ISC
