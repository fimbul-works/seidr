import { isUndef } from "@fimbul-works/hvat";
import {
  $,
  composeRefs,
  createRef,
  getComponentScope,
  getDocument,
  isRef,
  mergeStyleProps,
  type ObservableValue,
  onUnmounted,
  type ReactiveStyleDeclaration,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_POPPER, DATA_PART_ARROW } from "../constants.js";
import type { BasePlacement, PopperArrowProps } from "./types.js";
import { ARROW_PATH, ROTATION_DEG } from "./utils.js";

const SVG_NS = "http://www.w3.org/2000/svg";

function createArrowSvg(size: number, rotation: ObservableValue<string>): Element {
  const doc = getDocument();
  const createSvgElement = (tag: string): Element =>
    typeof doc.createElementNS === "function" ? doc.createElementNS(SVG_NS, tag) : doc.createElement(tag);

  const svg = createSvgElement("svg");
  svg.setAttribute("viewBox", "0 0 30 30");
  svg.setAttribute("width", String(size));
  svg.setAttribute("height", String(size));

  const svgStyle = (svg as SVGSVGElement).style;
  svgStyle.display = "block";
  rotation.bind((rot) => {
    svgStyle.transform = rot;
  });

  const path = createSvgElement("path");
  path.setAttribute("d", ARROW_PATH);
  path.setAttribute("fill", "currentColor");
  svg.appendChild(path);

  return svg;
}

/**
 * Arrow indicator element for Popper overlays.
 */
export function PopperArrow<T extends keyof SeidrElementTagNameMap = "div">(
  props: PopperArrowProps<T> = {} as PopperArrowProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const {
    as = "div" as T,
    instance: popper,
    size = 30,
    ref: userRef,
    style: userStyle,
    dataComponent = DATA_COMPONENT_POPPER,
    ...rest
  } = props;

  if (!popper) {
    throw new SeidrError("PopperArrow requires an instance coordinator");
  }

  const internalRef = createRef<SeidrElementTagNameMap[T]>();
  const mergedRef = isRef(userRef) ? composeRefs(internalRef, userRef) : internalRef;

  internalRef.bind((el) => {
    popper.arrowRef(el);
  });

  if (getComponentScope()) {
    onUnmounted(() => {
      popper.arrowRef(null);
      if (isRef(userRef)) {
        userRef(null);
      }
    });
  }

  const baseStyle: ReactiveStyleDeclaration = {
    position: "absolute",
    width: `${size}px`,
    height: `${size}px`,
    pointerEvents: "none",
  };

  const arrowContent: SeidrChild = isUndef(children)
    ? createArrowSvg(
        size,
        popper.currentPlacement.as((p) => {
          const baseDir = p.split("-")[0] as BasePlacement;
          return `rotate(${ROTATION_DEG[baseDir] ?? 0}deg)`;
        }),
      )
    : children;

  return $(
    as,
    {
      ref: mergedRef,
      ariaHidden: "true",
      dataComponent,
      dataPart: DATA_PART_ARROW,
      dataPlacement: popper.currentPlacement,
      style: mergeStyleProps(baseStyle, userStyle),
      ...rest,
    } as SeidrElementProps<T>,
    arrowContent,
  );
}
