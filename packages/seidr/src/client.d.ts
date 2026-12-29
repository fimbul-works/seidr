import type { SvgIconFactory } from "@fimbul-works/seidr";

declare module "*.svg" {
  const icon: SvgIconFactory;
  export default icon;
}

declare module "*.svg?component" {
  const icon: SvgIconFactory;
  export default icon;
}
