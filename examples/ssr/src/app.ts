import { createComponent } from "@fimbul-works/seidr";
import { $div } from "@fimbul-works/seidr/html";
import { type Route, Router } from "@fimbul-works/seidr-router";
import { Footer, Header, ThemeToggle } from "./components/index.js";
import { HomePage, NotFoundPage, PostPage } from "./pages/index.js";

// Route definitions
export const routes: Route[] = [
  { path: "/", component: HomePage, exact: true },
  { path: "/post/:slug", component: PostPage },
  { path: "*", component: NotFoundPage },
];

// Main App
export const BlogApp = createComponent(() => {
  return $div({ className: "app-container" }, [
    ThemeToggle(),
    Header(),
    $div({ className: "main-content" }, [Router(routes)]),
    Footer(),
  ]);
}, "BlogApp");
