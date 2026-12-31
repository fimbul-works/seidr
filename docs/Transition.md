# Transition and TransitionList (experimental)

Try the [SPA example](../examples/spa/transitions/transitions.ts) to compare immediate removal, reversible panel exits and keyed undo.

Use `Transition` for a conditional branch that should remain mounted through a CSS exit. Call it in a component factory, in the same position as [Show](./Show.md).

```ts
import { createComponent, createValue, Transition } from "@fimbul-works/seidr";
import { $button, $div } from "@fimbul-works/seidr/html";

export const Details = createComponent(() => {
  const open = createValue(false);
  return $div([
    $button({ type: "button", onclick: () => open(v => !v) }, "Toggle details"),
    Transition(open, () => $div({ className: "details" }, "Delivery takes two days.")),
  ]);
}, "Details");
```

```css
@media (prefers-reduced-motion: no-preference) {
  .details {
    transition: opacity 180ms ease, transform 240ms ease;
  }

  @starting-style {
    .details {
      opacity: 0;
      transform: translateY(-6px);
    }
  }

  .details[data-exiting] {
    opacity: 0;
    transform: translateY(-6px);
  }
}
```

## TransitionList

`TransitionList` takes the same arguments as [List](./List.md). Use a stable, unique key for each item. Apply the CSS above to the row roots.

```ts
import { createComponent, createValue, TransitionList } from "@fimbul-works/seidr";
import { $button, $li, $ul } from "@fimbul-works/seidr/html";

export const Tasks = createComponent(() => {
  const tasks = createValue([{ id: 1, title: "Check the mail" }]);
  return $ul([
    TransitionList(tasks, task => task.id, item =>
      $li({ className: "details" }, [
        item.as(task => task.title),
        $button({
          type: "button",
          onclick: () => tasks(all => all.filter(task => task.id !== item().id)),
        }, "Remove"),
      ]),
    ),
  ]);
}, "Tasks");
```

The source array changes immediately. Each removed row stays inert in its previous position until its own exit settles. Reintroducing the key during exit restores the original DOM and updates the item value. Reintroducing it later creates a fresh row. Reorders use ordinary keyed DOM moves. There is no move animation.

Both list variants share the same keyed reconciler. `List` removes missing keys synchronously. `TransitionList` reads the current roots between a row's markers when reactive content changes, so replacements can move and exit under the original key.

The [SPA stylesheet](../examples/spa/transitions/transitions.css) spends 65% of the exit sliding and fading a row. The remaining 35% animates `scaleY(0)` and the row's grid track to zero. The track includes the spacing below the row, so the next row moves smoothly into place.

## Seidr UI

The components below handle exits internally. Add CSS to the indicated part to enable motion. Without an exit effect they unmount synchronously.

| Component | Part that receives `data-exiting` |
| --- | --- |
| ToastRegion | Each removed Toast's `Root`, keyed by toast ID |
| Dialog, AlertDialog, Drawer | `Content` and `Overlay` independently |
| Popover, Tooltip, HoverCard, Menu and submenus, Select, Combobox | `Positioner` around the floating content |

```css
@media (prefers-reduced-motion: no-preference) {
  [data-component="Toast"][data-part="Root"][data-exiting],
  [data-component="Dialog"][data-part="Content"][data-exiting],
  [data-component="Dialog"][data-part="Overlay"][data-exiting],
  [data-component="Popover"][data-part="Positioner"][data-exiting] {
    transition: opacity 160ms ease;
    opacity: 0;
  }
}
```

Dismissing a toast frees its queue slot immediately. Closing a dialog releases the focus scope and dismissal handlers while the inert content finishes its exit. Reopening cancels the exit and reuses the panel. Keep the region or portal mounted for the duration of the animation.

## What owns the exit?

The input describes whether the branch is open. An internal, non-hydrated boolean tells `Show` whether the branch should still exist. The two values differ only while closing. This keeps the ordinary synchronous unmount path intact.

| Event | Result |
| --- | --- |
| Open | `Show` mounts the branch. CSS controls entry. |
| Close | Connected root elements get `data-exiting` and `inert`. The branch stays mounted while new root animations run. |
| No new motion, unsupported animation API, or server render | The branch follows the input synchronously. |
| Reopen during exit | The same nodes and local state survive. The helper removes its attributes and ignores the earlier completion. |
| Exit finishes or is cancelled by the browser | After all tracked effects settle, `Show` removes the branch. A five-second limit covers stalled effects. |
| Owner unmounts | Pending work is discarded immediately, even during exit. |

The helper compares [getAnimations()](https://developer.mozilla.org/en-US/docs/Web/API/Element/getAnimations) before and after the attribute change. It ignores existing effects, paused animations and infinite loops. Reserve `data-exiting` for the helper. Apply the exit CSS to the stable root element or elements returned by the factory. Descendant-only motion and effects that already started before the attribute change do not extend the exit.

The active app stores the internal value through the normal `createValue` registry. Only a pending exit adds a cancellation callback under `seidr.exit.<component-id>` in `AppState.data`. The component ID distinguishes equal row keys in different lists. Callback identity prevents stale completions from removing a reopened branch or row. Neither the internal value nor the callback enters the hydration payload.

## Choosing the boundary

- **Portals** — use `Portal(target, () => Transition(open, renderPanel))`. The helper needs to see the actual panel roots. A portal's source markers have no CSS animations.
- **Custom overlays** — bind focus traps and dismissal handlers to the open state. The branch and its subscriptions live until removal. Inertness alone cannot release a document listener.
- **Ancestor removal** — an enclosing `Show`, `Switch` or regular `List` can still remove the whole subtree immediately. Keep the list mounted for the final row to animate. For visual snapshots, [document.startViewTransition](https://developer.mozilla.org/en-US/docs/Web/API/Document/startViewTransition) can wrap a removal action. The browser defers the action until it captures the old view. Cleanup runs synchronously inside the action.

## Design and size check

Solid's [presence primitive](https://primitives.solidjs.community/package/presence/) separates visibility from mounting. Its community [transition group](https://github.com/solidjs-community/solid-transition-group) gives single branches and keyed groups different responsibilities. Seidr can reuse `Show` for the first case without adding another DOM reconciler.

Bundlers can drop both named exports when unused. The workspace SPA build measured 5.46 KB minified and gzipped for TodoMVC with regular `List`, and 5.89 KB for the transitions demo using both helpers.
