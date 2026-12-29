# ![Seiðr](./public/seidr-logo.svg)

[![npm version](https://badge.fury.io/js/%40fimbul-works%2Fseidr.svg)](https://www.npmjs.com/package/@fimbul-works/seidr)
[![TypeScript](https://badges.frapsoft.com/typescript/code/typescript.svg?v=101)](https://github.com/microsoft/TypeScript)
[![Bundle Size](https://img.shields.io/bundlephobia/minzip/%40fimbul-works%2Fseidr)](https://bundlephobia.com/package/@fimbul-works/seidr)
[![MIT Licence](https://badges.frapsoft.com/os/mit/mit.png?v=103)](https://opensource.org/licenses/mit-license.php)

Seidr is a TypeScript UI framework for building reactive interfaces with DOM factories. Components run once per instance. When state changes, the affected DOM bindings update directly. Core supports server rendering and client hydration.

> Etymology. **Seiðr** — Old Norse for _"magic of weaving fate and causality."_

## Try Seidr

Once the first release candidate is on npm, install it with Node.js 24 or newer.

```sh
npm install @fimbul-works/seidr@rc
```

Start with the [counter and server rendering examples](packages/seidr/README.md). For an unpublished build, follow the [local installation steps](PUBLISHING.md#5-test-outside-the-workspace).

## Packages

| Directory                                               | Purpose                                                     |
| ------------------------------------------------------- | ----------------------------------------------------------- |
| [seidr](packages/seidr)                                 | Reactive values, components, DOM helpers, SSR and hydration |
| [Seidr build tools](packages/seidr-build-tools/README.md) | Optional bundler plugins and transforms                     |
| [seidr-router](packages/seidr-router)                   | Routing                                                     |
| [seidr-form](packages/seidr-form)                       | Forms                                                       |
| [seidr-dnd](packages/seidr-dnd)                         | Drag and drop                                               |
| [seidr-ui](packages/seidr-ui)                           | UI components                                               |
| [seidr-style](packages/seidr-style)                     | Styling                                                     |

Each package has its own release schedule. A directory here does not guarantee npm availability.

## Learn the framework

- Start with [reactive state](docs/Value.md), [components](docs/components.md) and [DOM bindings](docs/DOM.md).
- Explore [Show](docs/Show.md), [Switch](docs/Switch.md), [List](docs/List.md) and [Lazy](docs/Lazy.md).
- Read about [routing](docs/Router.md), [SSR](docs/SSR.md), [application state](docs/AppState.md) and [testing](docs/testing.md).
- Browse the [API reference](docs/API.md), [all guides](docs/) and [examples](examples/).

## Work on the repository

Use Node.js 24 or newer and the pnpm version pinned in [package.json](package.json). Run these commands from the repository root.

```sh
pnpm install --frozen-lockfile
pnpm exec turbo run build --filter=@fimbul-works/seidr
pnpm --filter @fimbul-works/seidr run test
```

The [publishing guide](PUBLISHING.md) covers local tarballs, npm access, independent releases and moving from release candidates to stable versions.

## License

MIT License - See [LICENSE](LICENSE) file for details.

---

Built with 🔮 by [FimbulWorks](https://github.com/fimbul-works)
