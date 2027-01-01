"use client";

import { useEffect, useRef } from "react";
import { usePopupStore } from "./popup.store.js";

const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  '[tabindex]:not([tabindex="-1"])',
].join(", ");

function getFocusableElements(container: HTMLElement) {
  return Array.from(
    container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
  ).filter(
    (element) =>
      !element.hasAttribute("disabled") &&
      element.getAttribute("aria-hidden") !== "true",
  );
}

/** 포커스가 이미 어떤 요소에 있나 — 아무 데도 없으면 브라우저는 `body` 나 `null` 을 준다 */
function hasFocusedElement() {
  const activeElement = document.activeElement;

  return activeElement !== null && activeElement !== document.body;
}

// 겹친 팝업이 함께 닫힐 때 아래가 먼저 사라지면, 위가 남아 있는 동안 뒤 페이지가 `inert` 라 포커스를
// 못 받는다. 그 요소를 적어 두었다가 마지막 팝업이 사라질 때 다시 시도한다
let blockedReturnFocus: HTMLElement | null = null;

/** 팝업을 열기 전 요소로 포커스를 되돌린다 — 이미 포커스가 있으면 이어서 열린 팝업의 것이라 빼앗지 않는다 */
function restoreFocus(lastFocusedElement: HTMLElement | null) {
  const previouslyBlockedElement = blockedReturnFocus;
  // 남은 팝업이 없으면 뒤 페이지의 `inert` 가 풀린 뒤라 다시 할 일이 없다. 적어 두면 나중의 다른 팝업이
  // 이 요소로 포커스를 보낸다
  const hasRemainingPopup = usePopupStore.getState().items.length > 0;
  if (!hasRemainingPopup) blockedReturnFocus = null;

  if (hasFocusedElement()) return;

  for (const element of [lastFocusedElement, previouslyBlockedElement]) {
    if (!element?.isConnected) continue;

    element.focus();
    if (hasFocusedElement()) {
      blockedReturnFocus = null;
      return;
    }
  }

  if (hasRemainingPopup && lastFocusedElement?.isConnected) {
    blockedReturnFocus = lastFocusedElement;
  }
}

type UsePopupPanelA11yParams = {
  open: boolean;
  isTopmost: boolean;
  /** 위에 아직 사라지지 않은 팝업이 있나 — 닫히는 중인 것도 센다 */
  isCovered: boolean;
  shouldCloseOnEscape: boolean;
  onRequestClose?: () => void;
};

/**
 * 팝업 패널의 접근성: 최초 포커스 이동, 포커스 트랩, ESC 닫기, 포커스 복원.
 * 스택 최상단(`isTopmost`)일 때만 동작한다 — 팝업이 겹칠 때 아래 팝업이
 * 키 이벤트를 가로채지 않도록.
 *
 * 포커스 이동만은 위 팝업이 완전히 사라질 때(`isCovered` 가 거짓)까지 미룬다 — 닫히기 시작할 때
 * 옮기면 빠르게 이어 누른 둘째 Enter 가 아래 팝업의 요소를 누른다.
 */
export default function usePopupPanelA11y({
  open,
  isTopmost,
  isCovered,
  shouldCloseOnEscape,
  onRequestClose,
}: UsePopupPanelA11yParams) {
  const panelRef = useRef<HTMLElement | null>(null);
  const lastFocusedElementRef = useRef<HTMLElement | null>(null);
  // 위에 다른 팝업이 뜰 때 이 패널에서 포커스를 갖고 있던 요소 — 보통 그 팝업을 연 버튼이다
  const returnFocusRef = useRef<HTMLElement | null>(null);

  // 열기 직전 포커스를 기억했다가 닫힐 때 되돌린다
  useEffect(() => {
    const activeElement = document.activeElement;

    if (activeElement instanceof HTMLElement) {
      lastFocusedElementRef.current = activeElement;
    }

    return () => {
      const lastFocusedElement = lastFocusedElementRef.current;

      window.requestAnimationFrame(() => restoreFocus(lastFocusedElement));
    };
  }, []);

  // 열리면 패널 안 첫 요소로, 위 팝업이 사라졌으면 그 팝업을 연 자리로 포커스를 옮긴다
  useEffect(() => {
    if (!open || !isTopmost || isCovered) return;

    let hasFrameRun = false;
    const focusFrame = window.requestAnimationFrame(() => {
      hasFrameRun = true;

      const panelElement = panelRef.current;
      if (!panelElement) return;

      const returnFocusElement = returnFocusRef.current;
      if (returnFocusElement) {
        if (hasFocusedElement()) return;

        returnFocusElement.focus();
        // 그 사이 사라졌거나 숨은 요소면 포커스가 가지 않는다 — 그때는 첫 요소로 간다
        if (panelElement.contains(document.activeElement)) return;
      }

      const focusableElements = getFocusableElements(panelElement);
      (focusableElements[0] ?? panelElement).focus();
    });

    return () => {
      window.cancelAnimationFrame(focusFrame);

      // 위 팝업이 뜨는 커밋에서 정리되므로 포커스는 아직 그 팝업을 연 요소에 있다
      // (위 팝업에 autoFocus 가 있으면 이미 옮겨 갔으니 비우고, 돌아올 때 첫 요소로 간다).
      // 프레임이 돌기 전의 정리(StrictMode 가 effect 를 두 번 돌릴 때)면 autoFocus 요소를 잘못 적으므로 비운다
      const activeElement = document.activeElement;
      returnFocusRef.current =
        hasFrameRun &&
        activeElement instanceof HTMLElement &&
        panelRef.current?.contains(activeElement)
          ? activeElement
          : null;
    };
  }, [isCovered, isTopmost, open]);

  // 포커스 트랩 + ESC
  useEffect(() => {
    if (!open || !isTopmost) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      const panelElement = panelRef.current;
      if (!panelElement) return;

      if (event.key === "Escape") {
        if (!shouldCloseOnEscape) return;

        event.preventDefault();
        onRequestClose?.();
        return;
      }

      if (event.key !== "Tab") return;

      const focusableElements = getFocusableElements(panelElement);

      if (focusableElements.length === 0) {
        event.preventDefault();
        panelElement.focus();
        return;
      }

      const firstFocusableElement = focusableElements[0]!;
      const lastFocusableElement =
        focusableElements[focusableElements.length - 1]!;
      const activeElement =
        document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;
      const isFocusInsidePanel = activeElement
        ? panelElement.contains(activeElement)
        : false;

      if (!isFocusInsidePanel) {
        event.preventDefault();
        (event.shiftKey ? lastFocusableElement : firstFocusableElement).focus();
        return;
      }

      if (
        event.shiftKey &&
        (activeElement === firstFocusableElement ||
          activeElement === panelElement)
      ) {
        event.preventDefault();
        lastFocusableElement.focus();
        return;
      }

      if (!event.shiftKey && activeElement === lastFocusableElement) {
        event.preventDefault();
        firstFocusableElement.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isTopmost, onRequestClose, open, shouldCloseOnEscape]);

  return { panelRef };
}
