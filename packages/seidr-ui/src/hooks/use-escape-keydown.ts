import {
  type EffectDependency,
  getDocument,
  isObservable,
  isServer,
  type ReactiveValue,
  unwrapValue,
  useEffect,
} from "@fimbul-works/seidr";

export type EscapeKeydownHandler = (event: KeyboardEvent) => void;

export interface UseEscapeKeyDownProps {
  /** Event handler called when the escape key is down. */
  onEscapeKeyDown?: EscapeKeydownHandler;

  /** Whether the escape key down events should be listened or not. */
  isDisabled?: ReactiveValue<boolean>;

  /** The owner document to attach listeners to. */
  ownerDocument?: ReactiveValue<Document | undefined>;
}

/**
 * Listens for when the escape key is down on the document.
 * Direct document keydown listener, removing listener on unmount.
 *
 * Ported from Kobalte's createEscapeKeyDown primitive.
 */
export function useEscapeKeyDown(props: UseEscapeKeyDownProps): void {
  if (isServer()) {
    return;
  }

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.isComposing) {
      return;
    }
    if (event.key === "Escape" || event.key === "Esc") {
      props.onEscapeKeyDown?.(event);
    }
  };

  const deps: EffectDependency[] = [];
  if (isObservable(props.isDisabled)) deps.push(props.isDisabled);
  if (isObservable(props.ownerDocument)) deps.push(props.ownerDocument);

  useEffect(() => {
    if (unwrapValue(props.isDisabled)) {
      return;
    }

    const doc = unwrapValue(props.ownerDocument) ?? getDocument();
    doc.addEventListener("keydown", handleKeyDown);

    return () => doc.removeEventListener("keydown", handleKeyDown);
  }, deps);
}
