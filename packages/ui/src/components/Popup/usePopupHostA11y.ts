"use client";

import { useCallback, useEffect, useRef } from "react";
import { px, pv } from "../../internal/prefix.js";
import { PORTAL_ROOT_ATTRIBUTE } from "../../internal/portal.js";

const PREVENT_SCROLL_CLASS = px("is-prevent-scroll");
const SCROLL_LOCK_TOP_VAR = pv("scroll-lock-top");
const SCROLL_LOCK_GAP_VAR = pv("scroll-lock-gap");

type UsePopupHostA11yParams = {
  hasPopup: boolean;
  /** 팝업이 렌더되는 portal 컨테이너. 이 요소만 inert 대상에서 제외한다 */
  portalRoot: HTMLElement | null;
};

/**
 * 잠그기 전과 뒤의 세로 자리를 견줄 첫 자식. 없으면 `undefined`.
 *
 * `fixed` 와 `sticky` 는 뺀다. 잠글 때 자리가 달라지는 까닭이 여백 겹침이 아니라서
 * 그것에 맞추면 페이지 전체가 어긋난다. 높이가 0 인 것(빈 모달 자리 따위)도 뺀다. 빈 상자는
 * 여백이 겹칠 때 뒤 내용과 다르게 움직인다. `display: contents` 는 상자가 없어 높이가 늘 0 이므로
 * 건너뛰지 않고 그 안에서 찾는다.
 */
const findFirstFlowChild = (parent: Element): Element | undefined => {
  for (const child of Array.from(parent.children)) {
    const { display, position } = getComputedStyle(child);
    if (display === "contents") {
      const nestedChild = findFirstFlowChild(child);
      if (nestedChild) return nestedChild;
      continue;
    }
    if (child.getBoundingClientRect().height === 0) continue;
    if (position === "static" || position === "relative") return child;
  }
  return undefined;
};

type HtmlPaddingRecord = {
  /** 우리가 두기 전 인라인 값과 우선순위. 없었으면 빈 문자열 */
  previousValue: string;
  previousPriority: string;
  /** 우리가 둔 뒤 브라우저가 돌려준 인라인 값. 남이 바꿨는지 견줄 때 쓴다 */
  appliedValue: string;
};

/** `html` 의 오른쪽 여백을 지금 계산된 값에서 `extraWidth` 만큼 늘리고, 되돌릴 때 쓸 기록을 돌려준다 */
const addHtmlPaddingRight = (extraWidth: number): HtmlPaddingRecord => {
  const root = document.documentElement;
  const { style } = root;
  const previousValue = style.getPropertyValue("padding-right");
  const previousPriority = style.getPropertyPriority("padding-right");
  const currentPadding = Number.parseFloat(getComputedStyle(root).paddingRight);
  // 프로젝트가 스타일시트에서 `!important` 로 둔 여백에도 지지 않게 한다
  style.setProperty(
    "padding-right",
    `${currentPadding + extraWidth}px`,
    "important",
  );
  return {
    previousValue,
    previousPriority,
    appliedValue: style.getPropertyValue("padding-right"),
  };
};

/** 팝업이 열린 동안 남이 값을 바꿨으면 건드리지 않는다 */
const restoreHtmlPaddingRight = ({
  previousValue,
  previousPriority,
  appliedValue,
}: HtmlPaddingRecord) => {
  const { style } = document.documentElement;
  if (style.getPropertyValue("padding-right") !== appliedValue) return;
  if (previousValue === "") {
    style.removeProperty("padding-right");
    return;
  }
  style.setProperty("padding-right", previousValue, previousPriority);
};

/**
 * 팝업이 떠 있는 동안의 문서 전체 처리: 배경 스크롤 잠금 + 배경 inert.
 *
 * ⚠️ 특정 루트 요소(`#__next` 같은 것)를 찾아 inert 처리하지 않는다.
 *    App Router 에는 그런 고정 요소가 없다. 프레임워크에 의존하지 않도록
 *    **body 의 직계 자식 중 portal 컨테이너를 제외한 전부**를 inert 처리한다.
 *    (Next 의 dev 오버레이 등 스크립트성 요소는 inert 되어도 무해하다)
 */
export default function usePopupHostA11y({
  hasPopup,
  portalRoot,
}: UsePopupHostA11yParams) {
  const scrollTopRef = useRef(0);
  /** 잠근 시점의 `location.pathname` — 풀 때 같을 때만 위치를 되돌린다 */
  const lockedPathnameRef = useRef<string | null>(null);
  const isScrollLockedRef = useRef(false);
  const hasPopupRef = useRef(hasPopup);
  /** `html` 의 오른쪽 여백을 늘렸을 때의 기록. 늘리지 않았으면 `null` */
  const htmlPaddingRef = useRef<HtmlPaddingRecord | null>(null);
  /** inert 를 우리가 건 요소들과, 걸기 전 aria-hidden 원래값 */
  const inertedRef = useRef<Map<HTMLElement, string | null>>(new Map());

  const unlockScroll = useCallback((force = false) => {
    if (!isScrollLockedRef.current) return;
    if (!force && hasPopupRef.current) return;

    document.body.classList.remove(PREVENT_SCROLL_CLASS);
    document.body.style.removeProperty(SCROLL_LOCK_TOP_VAR);
    document.body.style.removeProperty(SCROLL_LOCK_GAP_VAR);
    if (htmlPaddingRef.current) {
      restoreHtmlPaddingRight(htmlPaddingRef.current);
      htmlPaddingRef.current = null;
    }
    // ⚠️ **경로가 바뀌었으면 되돌리지 않는다** (LayerPopup.md §6 「스크롤 잠금과 주소」).
    //    팝업 안 링크로 이동하면 body 가 고정돼 라우터의 「맨 위로」가 효과가 없고, 경로가 바뀌어
    //    팝업이 닫힐 때 이 줄이 **새 페이지에서** 이전 위치로 되돌렸다 — 문서 사이트 모바일 목차에서
    //    3000 내린 페이지의 링크를 누르면 새 페이지가 3000 에서 열렸다(2026-09-17 실측).
    //    search · hash 는 비교하지 않는다 — 필터 시트의 `?color=` · `?modal=1` 처럼 주소와 동기화되는
    //    팝업이 닫힐 때 맨 위로 튀지 않게. 라우터에 기대지 않고 `location` 만 읽는다
    if (window.location.pathname === lockedPathnameRef.current) {
      window.scrollTo(0, scrollTopRef.current);
    }
    scrollTopRef.current = 0;
    lockedPathnameRef.current = null;
    isScrollLockedRef.current = false;
  }, []);

  const setBackgroundInert = useCallback(
    (nextInert: boolean, root: HTMLElement | null) => {
      if (nextInert) {
        if (inertedRef.current.size > 0) return;

        for (const child of Array.from(document.body.children)) {
          if (!(child instanceof HTMLElement)) continue;
          // portal 컨테이너 자신과 그 조상은 건드리지 않는다
          if (root && (child === root || child.contains(root))) continue;
          // ⚠️ 우리 다른 portal 컨테이너(토스트·툴팁)도 건드리지 않는다.
          //    이것이 없으면 팝업 안에서 띄운 토스트가 **보이는데 눌리지 않고
          //    스크린리더에도 안 읽힌다** — z 는 팝업보다 위(1031)인데 inert 라서다.
          //    design-system.md §10 「팝업 안에서 띄워도 팝업 위」 계약과 어긋난다.
          if (child.hasAttribute(PORTAL_ROOT_ATTRIBUTE)) continue;
          // 이미 남이 inert 처리한 요소는 우리 책임이 아니다
          if (child.hasAttribute("inert")) continue;

          inertedRef.current.set(child, child.getAttribute("aria-hidden"));
          child.setAttribute("inert", "");
          child.setAttribute("aria-hidden", "true");
        }

        return;
      }

      for (const [element, previousAriaHidden] of inertedRef.current) {
        element.removeAttribute("inert");

        if (previousAriaHidden === null) {
          element.removeAttribute("aria-hidden");
        } else {
          element.setAttribute("aria-hidden", previousAriaHidden);
        }
      }

      inertedRef.current.clear();
    },
    [],
  );

  useEffect(() => {
    hasPopupRef.current = hasPopup;

    if (hasPopup && !isScrollLockedRef.current) {
      scrollTopRef.current =
        window.scrollY || document.documentElement.scrollTop || 0;
      lockedPathnameRef.current = window.location.pathname;
      // 잠그면 스크롤바가 사라져 뒤 페이지가 넓어진다. 잠그기 전과 뒤의 `html` 상자 폭을 재서 넓어진 만큼만 뺀다.
      // 스크롤바 폭을 통째로 빼지 않는다 — 소비자가 `scrollbar-gutter: stable` 이나 `overflow-y: scroll` 을
      // 두면 잠근 뒤에도 자리가 남아 두 번 빠진다. `clientWidth` 도 쓰지 않는다 — 크롬은 스크롤바가
      // 사라지면 `scrollbar-gutter` 로 남긴 자리를 빼지 않은 창 폭을 준다
      const root = document.documentElement;
      const widthBeforeLock = root.getBoundingClientRect().width;
      const firstFlowChild = findFirstFlowChild(document.body);
      const childTopBeforeLock = firstFlowChild?.getBoundingClientRect().top;
      // 클래스보다 먼저 적는다. 나중에 적으면 소비자가 body 에 `transition: all` 을 둔 페이지에서 `top` 이
      // 전환되는 도중의 자리를 아래에서 재게 된다
      document.body.style.setProperty(
        SCROLL_LOCK_TOP_VAR,
        `${scrollTopRef.current}px`,
      );
      document.body.classList.add(PREVENT_SCROLL_CLASS);
      const widenedBy = root.getBoundingClientRect().width - widthBeforeLock;
      if (widenedBy > 0) {
        // 프로젝트가 `@layer` 밖에서 body 에 `position` 을 두면 킷의 `fixed` 가 져서 `right` 가 폭을
        // 줄이지 못한다. 그때는 body 를 담은 `html` 의 여백으로 줄인다. `right` 는 함께 적지 않는다.
        // rtl 의 `relative` 에서는 `right` 가 `left` 를 이겨 내용이 그만큼 옆으로 밀린다
        if (getComputedStyle(document.body).position === "fixed") {
          document.body.style.setProperty(
            SCROLL_LOCK_GAP_VAR,
            `${widenedBy}px`,
          );
        } else {
          htmlPaddingRef.current = addHtmlPaddingRight(widenedBy);
        }
      }
      // body 를 고정하면 body 의 위 여백과 첫 자식의 위 여백이 더는 겹치지 않아(margin collapsing) 내용이
      // 내려간다. 옮겨 간 만큼 더 올린다. 풀 때 되돌릴 위치(`scrollTopRef`)는 그대로다
      if (firstFlowChild && childTopBeforeLock !== undefined) {
        const movedDownBy =
          firstFlowChild.getBoundingClientRect().top - childTopBeforeLock;
        document.body.style.setProperty(
          SCROLL_LOCK_TOP_VAR,
          `${scrollTopRef.current + movedDownBy}px`,
        );
      }
      isScrollLockedRef.current = true;
    }

    setBackgroundInert(hasPopup, portalRoot);

    if (!hasPopup && isScrollLockedRef.current) {
      unlockScroll();
    }
  }, [hasPopup, portalRoot, setBackgroundInert, unlockScroll]);

  // 언마운트 시 반드시 원복한다 (라우팅 중 팝업이 열린 채 사라져도 문서가 잠기지 않도록)
  useEffect(
    () => () => {
      unlockScroll(true);
      setBackgroundInert(false, null);
    },
    [setBackgroundInert, unlockScroll],
  );
}
