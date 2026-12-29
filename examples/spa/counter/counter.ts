import { createValue, mount } from "@fimbul-works/seidr";
import { $button, $div } from "@fimbul-works/seidr/html";

export const Counter = () => {
  const count = createValue(0);
  const disabled = count.as((value) => value >= 10);

  return $div(
    {
      className: "card card-centered counter",
    },
    [
      $div({ className: "number-display center", textContent: count.as((c) => String(c)) }),
      $div({ className: "counter-controls" }, [
        $button({
          dataVariant: "primary",
          textContent: "Increment",
          disabled, // Reactive boolean binding!
          onclick: () => count((c) => c + 1),
        }),
        $button({
          textContent: "Reset",
          onclick: () => count(0),
        }),
      ]),
    ],
  );
};

// In non-test environment, mount the component to the DOM.
if (!process.env.VITEST) {
  mount(Counter, document.body);
}
