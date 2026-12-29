# [![Seiðr Drag'n'Drop](./assets/seidr-dnd-logo.svg)](https://github.com/fimbul-works/seidr/packages/seidr-dnd)

[![npm version](https://badge.fury.io/js/%40fimbul-works%2Fseidr-dnd.svg)](https://www.npmjs.com/package/@fimbul-works/seidr-dnd)
[![TypeScript](https://badges.frapsoft.com/typescript/code/typescript.svg?v=101)](https://github.com/microsoft/TypeScript)
[![Bundle Size](https://img.shields.io/bundlephobia/minzip/%40fimbul-works%2Fseidr-dnd)](https://bundlephobia.com/package/@fimbul-works/seidr-dnd)
[![MIT Licence](https://badges.frapsoft.com/os/mit/mit.png?v=103)](https://opensource.org/licenses/mit-license.php)

`@fimbul-works/seidr-dnd` provides pointer gestures, cursor-following overlays, vertical and horizontal reorder projections, and indexed transfers between mounted Seidr Lists.

## Pointer gestures

Create one `createPointerDrag()` per interaction group and call `start` from a handle's `pointerdown` listener. Set `touch-action: none` and `user-select: none` on the handle. Call `cancel` when the owning view unmounts. Escape, pointer cancellation, lost pointer capture, and window blur also cancel the gesture.

```ts
const drag = createPointerDrag();
onUnmounted(drag.cancel);

handle.onpointerdown = (event) => {
  drag.start(event, handle, {
    overlay: { source: row },
    target: (point) => (containsPoint(zone, point) ? destinationId : null),
    onFinish: (result) => {
      if (result.status === "dropped") commitMove(rowId, result.target);
    },
  });
};
```

The overlay uses a fixed wrapper in the document body and retains the original grab offset. The default preview is a snapshot of the source element. Supply `overlay.render` to create a detached preview element when the source needs custom rendering. Style the in-flow source from your view to indicate which item is being dragged.

`target` receives viewport coordinates and returns a target or `null`. It runs again at release. `move` receives the proposed target and pointer displacement for hover and layout updates. Cleanup removes the overlay and releases capture, then calls `end` so you can clear your own preview styles. The optional `drop` callback runs only on a valid release. `onFinish` observes every accepted gesture with a `dropped`, `missed`, or `cancelled` result. Commit the operation from either `drop` or `onFinish`.

## List reordering and transfer

Use `createVerticalSort(list, rows, from, { overlay: true })` for a single column or `createHorizontalSort(list, items, from, { overlay: true })` for a single horizontal row. Pass the pointer's `delta.y` or `delta.x` respectively to `preview`. Both projections use resting item positions for hit testing, including when the container scrolls. Use `createVerticalInsertion({ zone, list, rows, height })` to open a gap in a receiving list. Measure attached rows at gesture start and supply them in their current list order. Call the projection's `target` for hit testing, `preview` during moves, and `clear` from the gesture's `end`. The insertion helper accepts empty lists and returns the row count for an append. If the measured layout changes during a gesture, clear and recreate the projection or cancel the gesture.

Commit changes by writing to the reactive values that feed your Lists. Keep stable item IDs in the gesture closure and resolve them against current data when committing. For a reorder, pass the current array and resolved positions to `moveArrayItem`. For cross-list movement, `createListTransfer` can preserve the row's mounted component and local state. Render participating rows with its `slot` helper and call `move(key, source, destination, index)` on drop. Both lists must be mounted, use the same transferable row factory, and have unique keys across the group. The optional destination index defaults to append.

The pointer coordinator manages pointer input. The demos also provide Move and Up/Down buttons so the same data operations are available from the keyboard.

## License

MIT License - See [LICENSE](LICENSE) file for details.

---

Built with 🔮 by [FimbulWorks](https://github.com/fimbul-works)
