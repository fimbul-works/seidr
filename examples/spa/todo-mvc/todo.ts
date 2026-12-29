import { $getById, mount } from "@fimbul-works/seidr";
import { TodoApp } from "./todo-mvc";

// In non-test environment, mount the component to the DOM.
if (!process.env.VITEST) {
  mount(
    () =>
      TodoApp([
        { id: Date.now() - 1000, title: "View Seidr example apps", completed: true },
        { id: Date.now(), title: "Check out the Seidr API documentation", completed: false },
      ]),
    $getById("app")!,
  );
}
