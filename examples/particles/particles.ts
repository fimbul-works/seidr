import {
  createLoiske,
  getWindowInnerSize,
  type Loiske,
  type OnResizeHandler,
  onResize,
  resizeCanvas,
  useAnimate,
  useRenderQuad,
  useTime,
} from "@fimbul-works/loiske";

import SHADER from "./particles.frag?compress";

const canvas = document.createElement("canvas");
canvas.style = "position:fixed;inset:0;width:100%;height:100%;z-index:-1";
document.body.appendChild(canvas);

try {
  const loiske = useTime(useAnimate(useRenderQuad(createLoiske(canvas))));
  const program = loiske.createProgram("particles", SHADER);
  loiske.build();

  const resizeLoiske = (loiske: Loiske, resizeFn?: OnResizeHandler) =>
    onResize(
      getWindowInnerSize,
      (width, height) => (
        resizeCanvas(loiske.canvas, width, height, 1),
        loiske.setResolution(Math.floor(width * 0.5), Math.floor(height * 0.5), 1),
        resizeFn?.(Math.floor(width * 0.5), Math.floor(height * 0.5), 1)
      ),
    );

  // Check user preferences for animation
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!reduceMotion) {
    resizeLoiske(loiske);
    loiske.animate(program);
  } else {
    resizeLoiske(loiske, () => loiske.renderQuad(program));
  }
} catch (e) {
  console.error(e);
}
