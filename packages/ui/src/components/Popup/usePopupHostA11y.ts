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

/** 묶음 속성에 `var()` 를 쓰면(`margin: var(--m)`) 낱개 속성의 인라인 값이 빈 문자열로 읽힌다. 그때 대신 적어 둘 묶음 */
const SHORTHANDS = {
  "margin-right": "margin",
  right: "inset",
  "max-width": null,
  "box-sizing": null,
  "transition-property": "transition",
} as const;

type InlineStyleRecord = {
  element: HTMLElement;
  property: keyof typeof SHORTHANDS;
  /** 되돌릴 속성. 보통 `property` 와 같고, 묶음에 `var()` 를 쓴 꼴이면 그 묶음이다 */
  previousProperty: string;
  /** 우리가 두기 전 인라인 값과 우선순위. 없었으면 빈 문자열 */
  previousValue: string;
  previousPriority: string;
  /** 우리가 둔 뒤 브라우저가 돌려준 인라인 값. 남이 바꿨는지 견줄 때 쓴다 */
  appliedValue: string;
};

/** 인라인 스타일을 두고, 되돌릴 때 쓸 기록을 돌려준다. 프로젝트가 `!important` 로 둔 값에도 지지 않게 한다 */
const overrideInlineStyle = (
  element: HTMLElement,
  property: keyof typeof SHORTHANDS,
  value: string,
): InlineStyleRecord => {
  const { style } = element;
  const shorthand = SHORTHANDS[property];
  const isSetByShorthand =
    shorthand !== null &&
    style.getPropertyValue(property) === "" &&
    style.getPropertyValue(shorthand) !== "";
  const previousProperty = isSetByShorthand ? shorthand : property;
  const previousValue = style.getPropertyValue(previousProperty);
  const previousPriority = style.getPropertyPriority(previousProperty);
  style.setProperty(property, value, "important");
  return {
    element,
    property,
    previousProperty,
    previousValue,
    previousPriority,
    appliedValue: style.getPropertyValue(property),
  };
};

/** 팝업이 열린 동안 남이 값을 바꿨으면 건드리지 않는다 */
const restoreInlineStyle = ({
  element: { style },
  property,
  previousProperty,
  previousValue,
  previousPriority,
  appliedValue,
}: InlineStyleRecord) => {
  if (style.getPropertyValue(property) !== appliedValue) return;
  if (previousValue === "") {
    style.removeProperty(property);
    return;
  }
  style.setProperty(previousProperty, previousValue, previousPriority);
};

/**
 * 인라인에 있는데 값을 읽을 길이 없나. `margin: var(--m); margin-left: 0` 처럼 묶음에 `var()` 를 쓰고 낱개 하나를
 * 덮으면 나머지 낱개도 묶음도 빈 문자열로 읽힌다. 덮어쓰면 되돌릴 수 없다
 */
const isInlineValueUnreadable = (
  { style }: HTMLElement,
  property: "margin-right" | "right",
) =>
  Array.from(style).includes(property) &&
  style.getPropertyValue(property) === "" &&
  style.getPropertyValue(SHORTHANDS[property]) === "";

/** `margin-right` 나 `right` 를 지금 계산된 값에서 `gap` 만큼 늘린다. 되돌릴 수 없는 값이면 두고 폭만 줄이게 한다 */
const addRightGap = (
  element: HTMLElement,
  property: "margin-right" | "right",
  gap: number,
): InlineStyleRecord[] => {
  if (isInlineValueUnreadable(element, property)) return [];
  const current = getComputedStyle(element).getPropertyValue(property);
  return [
    overrideInlineStyle(
      element,
      property,
      `${(Number.parseFloat(current) || 0) + gap}px`,
    ),
  ];
};

/**
 * 잠금 클래스 때문에 body 의 `box-sizing` 이 달라졌으면 잠그기 전 값을 둔다.
 *
 * 킷은 `nui-` 로 시작하는 클래스를 가진 요소에 `border-box` 를 건다. 잠금 클래스도 거기 들어, `content-box` 이던 body 가
 * 안쪽 여백만큼 좁아진다. 스크롤바와 상관없다. CSS 에서 잠금 클래스를 빼면 킷 클래스를 직접 건 body 가 `border-box` 를
 * 잃어 거꾸로 넓어진다.
 */
const keepBoxSizing = (
  element: HTMLElement,
  boxSizingBeforeLock: string,
): InlineStyleRecord[] =>
  getComputedStyle(element).boxSizing === boxSizingBeforeLock
    ? []
    : [overrideInlineStyle(element, "box-sizing", boxSizingBeforeLock)];

/** 반올림 오차로 보는 폭(px) */
const WIDTH_TOLERANCE = 0.5;

/**
 * 상자가 잠그기 전보다 넓으면 넘친 만큼을 뺀 최대 폭을 둔다. 프로젝트가 더 좁게 둔 최대 폭은 그대로 듣는다.
 *
 * `%` 로 정한 폭은 넓어진 창에서 다시 계산되고 그 차이가 `gap` 과 다르다. 그래서 `gap` 을 빼지 않고 상자를 잰다.
 * 계산된 `width` 에서 빼므로 `box-sizing` 이 무엇이든 맞다.
 */
const limitToWidthBeforeLock = (
  element: HTMLElement,
  widthBeforeLock: number,
): InlineStyleRecord[] => {
  const excessWidth = element.getBoundingClientRect().width - widthBeforeLock;
  if (excessWidth <= WIDTH_TOLERANCE) return [];
  const { maxWidth, width } = getComputedStyle(element);
  const limit = `${Number.parseFloat(width) - excessWidth}px`;
  return [
    overrideInlineStyle(
      element,
      "max-width",
      maxWidth === "none" ? limit : `min(${maxWidth}, ${limit})`,
    ),
  ];
};

/**
 * 스크롤바가 사라져 넓어진 만큼(`gap`) 뒤 페이지를 좁히고, 되돌릴 때 쓸 기록을 돌려준다.
 *
 * 프로젝트가 `@layer` 밖에서 body 에 `position` 을 두면 킷의 `fixed` 가 진다. 무엇이 이겼는지에 따라 길이 다르다.
 */
const reserveScrollbarGap = (
  gap: number,
  rootWidthBeforeLock: number,
  bodyBeforeLock: DOMRect,
): InlineStyleRecord[] => {
  const { body, documentElement: root } = document;
  const { position } = getComputedStyle(body);

  if (position !== "fixed" && position !== "absolute") {
    // `right` 가 폭을 줄이지 못하므로 body 를 담은 `html` 을 좁힌다. `right` 는 함께 적지 않는다. rtl 의
    // `relative` 에서는 `right` 가 `left` 를 이겨 내용이 그만큼 옆으로 밀린다. `html` 에 폭을 두었으면
    // 여백만으로는 상자가 줄지 않아 최대 폭도 둔다
    return [
      ...addRightGap(root, "margin-right", gap),
      ...limitToWidthBeforeLock(root, rootWidthBeforeLock),
    ];
  }

  body.style.setProperty(SCROLL_LOCK_GAP_VAR, `${gap}px`);
  // 좌우를 띄워도 프로젝트가 `%` 로 정한 폭은 창 폭에서 계산된다
  if (position === "fixed") {
    return limitToWidthBeforeLock(body, bodyBeforeLock.width);
  }

  // `absolute` 를 둔 프로젝트는 `right` 나 `width` 도 함께 두어 킷의 `right` 를 이기거나 쓸모없게 할 수 있다.
  // `html` 을 좁혀도 `absolute` 는 창 폭을 따르므로 body 에 직접 둔다
  const records: InlineStyleRecord[] = [];
  if (
    body.getBoundingClientRect().right >
    bodyBeforeLock.right + WIDTH_TOLERANCE
  ) {
    records.push(...addRightGap(body, "right", gap));
  }
  // 좌우를 정하지 않은 `absolute` 는 폭이 내용을 따르는데, 킷의 `inset` 이 좌우를 붙여 창 폭까지 늘린다
  records.push(...limitToWidthBeforeLock(body, bodyBeforeLock.width));
  return records;
};

/**
 * body 를 고정하고 뒤 페이지의 폭을 고정하기 전과 같게 둔다. `unfixBody` 에 넘길 기록을 돌려준다.
 *
 * 스크롤바가 사라지면 뒤 페이지가 넓어진다. 고정하기 전과 뒤의 `html` 상자 폭을 재서 넓어진 만큼만 뺀다.
 * 스크롤바 폭을 통째로 빼지 않는다 — 소비자가 `scrollbar-gutter: stable` 이나 `overflow-y: scroll` 을
 * 두면 잠근 뒤에도 자리가 남아 두 번 빠진다. `clientWidth` 도 쓰지 않는다 — 크롬은 스크롤바가
 * 사라지면 `scrollbar-gutter` 로 남긴 자리를 빼지 않은 창 폭을 준다
 */
const fixBody = (): InlineStyleRecord[] => {
  const { body, documentElement: root } = document;
  const rootWidthBeforeLock = root.getBoundingClientRect().width;
  const bodyBeforeLock = body.getBoundingClientRect();
  const { boxSizing: boxSizingBeforeLock } = getComputedStyle(body);
  body.classList.add(PREVENT_SCROLL_CLASS);
  // 아래에서 폭을 재기 전에 맞춘다
  const records = keepBoxSizing(body, boxSizingBeforeLock);
  const widenedBy = root.getBoundingClientRect().width - rootWidthBeforeLock;
  if (widenedBy > 0) {
    records.push(
      ...reserveScrollbarGap(widenedBy, rootWidthBeforeLock, bodyBeforeLock),
    );
  }
  return records;
};

const unfixBody = (records: InlineStyleRecord[]) => {
  document.body.classList.remove(PREVENT_SCROLL_CLASS);
  document.body.style.removeProperty(SCROLL_LOCK_GAP_VAR);
  records.forEach(restoreInlineStyle);
};

/**
 * 창 크기가 바뀌면 고정을 잠깐 풀어 폭을 다시 재고 고정한다. 새 기록을 돌려준다.
 *
 * 연 순간에 잰 px 를 그대로 두면 `%` 로 정한 폭이 옛 창에 머문다. 식으로 적지 않는 까닭은 소비자가 어떤 식으로 폭을
 * 정했는지 읽을 길이 없어서다. `resize` 는 화면을 그리기 전에 불리므로 풀린 모습은 보이지 않는다.
 * 세로 자리(`--nui-scroll-lock-top`)는 건드리지 않는다
 */
const refitBody = (records: InlineStyleRecord[]): InlineStyleRecord[] => {
  const { body, documentElement: root } = document;
  // 소비자가 `transition: all` 을 두면 전환되는 도중의 폭을 재게 된다
  const transitionRecords = [root, body].map((element) =>
    overrideInlineStyle(element, "transition-property", "none"),
  );
  unfixBody(records);
  const nextRecords = fixBody();
  // 바뀐 값을 여기서 반영시킨다. 안 하면 전환을 되살릴 때 그 값들이 전환된다
  body.getBoundingClientRect();
  transitionRecords.forEach(restoreInlineStyle);
  return nextRecords;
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
  /** 뒤 페이지를 좁히느라 `html` 이나 `body` 에 둔 인라인 스타일의 기록 */
  const inlineStylesRef = useRef<InlineStyleRecord[]>([]);
  /** inert 를 우리가 건 요소들과, 걸기 전 aria-hidden 원래값 */
  const inertedRef = useRef<Map<HTMLElement, string | null>>(new Map());

  const unlockScroll = useCallback((force = false) => {
    if (!isScrollLockedRef.current) return;
    if (!force && hasPopupRef.current) return;

    unfixBody(inlineStylesRef.current);
    document.body.style.removeProperty(SCROLL_LOCK_TOP_VAR);
    inlineStylesRef.current = [];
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
      const firstFlowChild = findFirstFlowChild(document.body);
      const childTopBeforeLock = firstFlowChild?.getBoundingClientRect().top;
      // 클래스보다 먼저 적는다. 나중에 적으면 소비자가 body 에 `transition: all` 을 둔 페이지에서 `top` 이
      // 전환되는 도중의 자리를 아래에서 재게 된다
      document.body.style.setProperty(
        SCROLL_LOCK_TOP_VAR,
        `${scrollTopRef.current}px`,
      );
      inlineStylesRef.current = fixBody();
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

  useEffect(() => {
    if (!hasPopup) return;
    const handleResize = () => {
      if (!isScrollLockedRef.current) return;
      inlineStylesRef.current = refitBody(inlineStylesRef.current);
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [hasPopup]);

  // 언마운트 시 반드시 원복한다 (라우팅 중 팝업이 열린 채 사라져도 문서가 잠기지 않도록)
  useEffect(
    () => () => {
      unlockScroll(true);
      setBackgroundInert(false, null);
    },
    [setBackgroundInert, unlockScroll],
  );
}
