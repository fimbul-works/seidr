import {
  $,
  composeRefs,
  createRef,
  isRef,
  type Ref,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
  unwrapValue,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_FILE_FIELD, DATA_PART_DROPZONE } from "../constants.js";
import { combineARIADescribedBy, combineARIALabelledBy, extractARIAProps } from "../utils/aria.js";
import { composeEventHandlers } from "../utils/events.js";
import { mapReactive, toARIABool } from "../utils/reactive.js";
import type { FileFieldDropzoneProps } from "./types.js";
import { isDragEventWithFiles, resolveChildren } from "./util.js";
import { isUndef } from "@fimbul-works/hvat";

/**
 * Interactive dropzone container that accepts dragged files and opens the file dialog on click or Enter/Space.
 */
export function FileFieldDropzone<T extends keyof SeidrElementTagNameMap = "div">(
  props: FileFieldDropzoneProps<T> = {} as FileFieldDropzoneProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const {
    as = "div" as T,
    instance,
    dataComponent = DATA_COMPONENT_FILE_FIELD,
    role = "button",
    tabIndex: userTabIndex,
    ref: userRef,
    onclick: userOnClick,
    onkeydown: userOnKeyDown,
    ondragover: userOnDragOver,
    ondragleave: userOnDragLeave,
    ondrop: userOnDrop,
    children: propsChildren,
    ...rawRest
  } = props;

  if (!instance) {
    throw new SeidrError("FileFieldDropzone requires an instance coordinator");
  }

  const [ariaProps, rest] = extractARIAProps(rawRest);

  const internalRef = createRef<SeidrElementTagNameMap[T], Ref<SeidrElementTagNameMap[T]>>();
  internalRef.bind((el) => {
    instance.dropzoneRef(el);
  });
  const dropzoneRef = isRef<SeidrElementTagNameMap[T]>(userRef)
    ? composeRefs<SeidrElementTagNameMap[T]>(internalRef, userRef)
    : internalRef;

  const handleClick = composeEventHandlers(
    userOnClick,
    (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "LABEL" || target.closest("label"))) {
        return;
      }
      instance.openFilePicker();
    },
    { checkDefaultPrevented: true },
  );

  const handleKeyDown = composeEventHandlers(
    userOnKeyDown,
    (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        instance.openFilePicker();
      }
    },
    { checkDefaultPrevented: true },
  );

  const handleDragOver = composeEventHandlers(
    userOnDragOver,
    (e: DragEvent) => {
      if (!unwrapValue(instance.allowDragAndDrop) || instance.isDisabled() || instance.isReadOnly()) {
        return;
      }

      e.preventDefault();

      try {
        if (e.dataTransfer) {
          e.dataTransfer.dropEffect = "copy";
        }
      } catch {}

      if (isDragEventWithFiles(e)) {
        instance.setIsDragging(true);
      }
    },
    { checkDefaultPrevented: true },
  );

  const handleDragLeave = composeEventHandlers(
    userOnDragLeave,
    () => {
      if (!unwrapValue(instance.allowDragAndDrop) || instance.isDisabled()) {
        return;
      }

      instance.setIsDragging(false);
    },
    { checkDefaultPrevented: true },
  );

  const handleDrop = composeEventHandlers(
    userOnDrop,
    (e: DragEvent) => {
      if (unwrapValue(instance.allowDragAndDrop)) {
        e.preventDefault();
        e.stopPropagation();
      }

      instance.setIsDragging(false);

      if (instance.isDisabled() || instance.isReadOnly() || !isDragEventWithFiles(e)) {
        return;
      }

      const files = Array.from(e.dataTransfer?.files ?? []);
      instance.processFiles(files);
    },
    { checkDefaultPrevented: true },
  );

  const resolvedTabIndex = !isUndef(userTabIndex)
    ? userTabIndex
    : role === "button"
      ? mapReactive(instance.isDisabled, (d) => (d ? -1 : 0))
      : undefined;

  const effectiveAriaLabel = ariaProps.ariaLabel ?? "dropzone";

  const ariaLabelledBy = combineARIALabelledBy({
    ariaLabelledBy: ariaProps.ariaLabelledBy,
    ariaLabel: ariaProps.ariaLabel,
    internalLabelId: instance.formControl.ariaLabelledBy,
    fieldId: instance.formControl.fieldId,
  });

  const ariaDescribedBy = combineARIADescribedBy({
    ariaDescribedBy: ariaProps.ariaDescribedBy,
    internalDescribedBy: instance.formControl.ariaDescribedBy,
  });

  return $(
    as,
    {
      ref: dropzoneRef,
      role,
      ...(!isUndef(resolvedTabIndex) ? { tabIndex: resolvedTabIndex } : {}),
      ariaLabel: effectiveAriaLabel,
      ariaLabelledBy,
      ariaDescribedBy,
      ...(!isUndef(ariaProps.ariaErrorMessage) ? { ariaErrorMessage: ariaProps.ariaErrorMessage } : {}),
      ariaDisabled: toARIABool(instance.isDisabled),
      dataDragging: mapReactive(instance.isDragging, (d) => (d ? "true" : "false")),
      ...instance.formControl.dataset,
      dataComponent,
      dataPart: DATA_PART_DROPZONE,
      onclick: handleClick,
      onkeydown: handleKeyDown,
      ondragover: handleDragOver,
      ondragleave: handleDragLeave,
      ondrop: handleDrop,
      ...rest,
    } as SeidrElementProps<T>,
    resolveChildren(children, propsChildren),
  );
}
