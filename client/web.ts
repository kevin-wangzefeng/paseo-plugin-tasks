import { Linking, Platform } from "react-native";

interface WebElementLike {
  tagName?: string;
  isContentEditable?: boolean;
  closest?: (selector: string) => unknown;
}

interface WebKeyboardEventLike {
  key?: string;
  defaultPrevented?: boolean;
}

interface WebMouseEventLike {
  clientX: number;
}

// This plugin typechecks without the DOM library. Declare only what this module uses.
declare const window: {
  open(url: string, target: string, features: string): unknown;
  addEventListener(type: string, listener: (event: unknown) => void): void;
  removeEventListener(type: string, listener: (event: unknown) => void): void;
};
declare const document:
  | {
      activeElement?: WebElementLike | null;
      body?: { style?: { cursor?: string; userSelect?: string } } | null;
    }
  | undefined;

export async function openExternal(url: string): Promise<void> {
  if (Platform.OS === "web") {
    window.open(url, "_blank", "noopener,noreferrer");
    return;
  }
  await Linking.openURL(url);
}

export function subscribeEscapeKey(onEscape: () => void): () => void {
  if (Platform.OS !== "web") return () => {};
  const listener = (raw: unknown) => {
    const event = raw as WebKeyboardEventLike;
    if (event.defaultPrevented || event.key !== "Escape") return;
    const active = document?.activeElement;
    const tag = active?.tagName?.toUpperCase();
    if (tag === "INPUT" || tag === "TEXTAREA" || active?.isContentEditable) {
      return;
    }
    onEscape();
  };
  window.addEventListener("keydown", listener);
  return () => window.removeEventListener("keydown", listener);
}

export function startHorizontalDrag(
  onMove: (clientX: number) => void,
  onEnd?: () => void,
): void {
  if (Platform.OS !== "web") return;
  const prevCursor = document?.body?.style?.cursor ?? "";
  const prevSelect = document?.body?.style?.userSelect ?? "";
  if (document?.body?.style) {
    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";
  }
  const handleMove = (raw: unknown) => {
    const event = raw as WebMouseEventLike;
    if (typeof event.clientX === "number") onMove(event.clientX);
  };
  const handleUp = () => {
    window.removeEventListener("mousemove", handleMove);
    window.removeEventListener("mouseup", handleUp);
    if (document?.body?.style) {
      document.body.style.cursor = prevCursor;
      document.body.style.userSelect = prevSelect;
    }
    onEnd?.();
  };
  window.addEventListener("mousemove", handleMove);
  window.addEventListener("mouseup", handleUp);
}

const INTERACTIVE_SELECTOR =
  '[role="button"], [role="menuitem"], [role="menu"], [role="textbox"], [role="link"], button, a, input, textarea, select';

export function isInteractiveWebTarget(target: unknown): boolean {
  if (Platform.OS !== "web" || !target || typeof target !== "object") {
    return false;
  }
  const el = target as WebElementLike;
  if (typeof el.closest === "function") {
    return Boolean(el.closest(INTERACTIVE_SELECTOR));
  }
  return false;
}
