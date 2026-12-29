# [![Seiðr](./assets/seidr-logo.svg)](https://github.com/fimbul-works/seidr)

[![npm version](https://badge.fury.io/js/%40fimbul-works%2Fseidr.svg)](https://www.npmjs.com/package/@fimbul-works/seidr)
[![TypeScript](https://badges.frapsoft.com/typescript/code/typescript.svg?v=101)](https://github.com/microsoft/TypeScript)
[![Bundle Size](https://img.shields.io/bundlephobia/minzip/%40fimbul-works%2Fseidr)](https://bundlephobia.com/package/@fimbul-works/seidr)
[![MIT Licence](https://badges.frapsoft.com/os/mit/mit.png?v=103)](https://opensource.org/licenses/mit-license.php)

Seidr is a vanilla TypeScript/JavaScriptt UI framework for building reactive interfaces with DOM factories. Components run once per instance. When state changes, the affected DOM bindings update directly. First-class support for server-side rendering and client hydration.

## Installation

Use Node.js 24 or newer. Install the latest release candidate with npm.

```sh
npm install @fimbul-works/seidr@rc
```

## Browser counter

Put this in the browser entry point of a TypeScript app built with Vite. Run it after the document body exists.

```ts
import { createValue, mount } from "@fimbul-works/seidr";
import { $button, $div, $span } from "@fimbul-works/seidr/html";

function Counter() {
  const count = createValue(0);
  return $div([
    $span({ textContent: count.as((n) => `Count: ${n}`) }),
    $button({
      textContent: "Increment",
      disabled: count.as((n) => n >= 10),
      onclick: () => count((n) => n + 1),
    }),
    $button({ textContent: "Reset", onclick: () => count(0) }),
  ]);
}

const unmount = mount(Counter, document.body);
```

Click **Increment** to update the text. At ten, the button disables itself. **Reset** sets the count to zero and enables it again. Call `unmount()` to remove the component and clean up its bindings.

## Server-side rendering

Run this separate example in a Node.js ES module.

```js
import { $div } from "@fimbul-works/seidr/html";
import { renderToString } from "@fimbul-works/seidr/ssr";

const { html } = await renderToString(() => $div("Hello from Seidr"));
console.log(html);
```

Import `hydrate` from `@fimbul-works/seidr` on the client. The optional `@fimbul-works/seidr/testing` helpers require Vitest 5.

## Build plugins

Install the optional plugins with `npm install -D @fimbul-works/seidr-build-tools@rc` and import the adapter in your build configuration.

```ts
import { seidrVitePlugin } from "@fimbul-works/seidr-build-tools/vite";

export default { plugins: [seidrVitePlugin()] };
```

Use `@fimbul-works/seidr-build-tools` for all adapters. Install your chosen bundler separately.

## Further reading

- [Values](https://github.com/fimbul-works/seidr/blob/main/docs/Value.md), [components](https://github.com/fimbul-works/seidr/blob/main/docs/components.md) and [DOM bindings](https://github.com/fimbul-works/seidr/blob/main/docs/DOM.md)
- [Server rendering and hydration](https://github.com/fimbul-works/seidr/blob/main/docs/SSR.md)
- [SPA example](https://github.com/fimbul-works/seidr/tree/main/examples/spa) and [SSR example](https://github.com/fimbul-works/seidr/tree/main/examples/ssr)
- [Optional build plugins](https://github.com/fimbul-works/seidr/blob/main/packages/seidr-build-tools/README.md)

These links follow the main development branch and may describe newer features.

## License

MIT License - See [LICENSE](LICENSE) file for details.

---

Built with 🔮 by [FimbulWorks](https://github.com/fimbul-works)
