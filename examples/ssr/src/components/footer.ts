/// <reference types="@fimbul-works/seidr/client" />
import { createComponent } from "@fimbul-works/seidr";
import { $a, $div, $footer, $span } from "@fimbul-works/seidr/html";
import LogoMonochrome from "../assets/seidr-logo-monochrome.svg";

/**
 * Page footer component.
 */
export const Footer = createComponent(
  () =>
    $footer({ className: "site-footer" }, [
      $div({ className: "footer-brand" }, LogoMonochrome({ className: "h-6", title: "Seidr" })),
      $div({ className: "footer-meta" }, [
        $span({
          textContent: `© ${new Date().getFullYear()} `,
        }),
        $a({ href: "https://github.com/fimbul-works", target: "_blank", rel: "noopener noreferrer" }, "FimbulWorks"),
      ]),
    ]),
  "Footer",
);
