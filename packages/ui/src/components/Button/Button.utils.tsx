"use client";

import cn from "classnames";
import type { ButtonHTMLAttributes, MouseEvent } from "react";
import { px } from "../../internal/prefix.js";
import { SpinnerIcon } from "../Icon/index.js";
import type {
  ButtonBaseProps,
  ButtonClassNameParams,
  ButtonLoadingProps,
} from "./Button.js";

// ⚠️ `Button.tsx` 에서는 타입만 가져온다. 값을 가져오면 `ButtonLink` 만 내보내는 `/next` 에
//    쓰지 않는 `Button` 이 딸려 온다. 번들러는 `forwardRef(...)` 호출을 지우지 못한다.
const block = px("button");

export function getButtonClassName({
  className,
  size = "medium",
  color = "neutral",
  variant = "solid",
  shape = "square",
}: ButtonClassNameParams) {
  return cn(
    block,
    color !== "neutral" && `${block}--${color}`,
    variant !== "solid" && `${block}--${variant}`,
    variant !== "text" && shape !== "square" && `${block}--${shape}`,
    size !== "medium" && `${block}--${size}`,
    className,
  );
}

/**
 * 로딩 중에는 스피너가 아이콘 슬롯을 차지한다 — `icon` 이 있으면 대신, 없으면 라벨 앞에.
 * 라벨은 그대로 보인다. 맥락이 남고 접근 이름이 바뀌지 않는다.
 *
 * sr-only 안내는 접근 **이름**이 아니라 **설명**(`aria-describedby`)으로 연결한다.
 * `IconButton` 처럼 `aria-label` 을 쓰는 버튼은 이름이 통째로 대체되어 안에 둔 글자가
 * 이름에 들어가지 않는다 — 설명은 `aria-label` 과 무관하게 이름 뒤에 읽힌다.
 * 안내 span 은 `aria-hidden` 이다. 그래야 `Button` 의 이름("저장")에 섞이지 않는다 —
 * `aria-describedby` 가 참조하는 hidden 요소의 글자는 설명 계산에 그대로 들어간다.
 */
export function getButtonContentElement({
  icon,
  children,
  isLoading = false,
}: Pick<ButtonBaseProps, "icon" | "children"> & ButtonLoadingProps) {
  const slot = isLoading ? <SpinnerIcon /> : icon;
  return (
    <span className={`${block}__wrap`}>
      {slot ? <span className={`${block}__icon`}>{slot}</span> : null}
      {children}
    </span>
  );
}

/** 소비자의 `aria-describedby` 를 지우지 않고 로딩 안내 id 를 뒤에 붙인다. */
export function getLoadingDescribedBy(
  isLoading: boolean,
  loadingLabel: string | undefined,
  loadingLabelId: string,
  consumerDescribedBy: string | undefined,
) {
  if (!isLoading || !loadingLabel) return consumerDescribedBy;
  return [consumerDescribedBy, loadingLabelId].filter(Boolean).join(" ");
}

/**
 * 로딩 중 클릭을 삼킨다. `type="submit"` 의 Enter/Space 와 필드 Enter 의 암묵 제출도
 * 클릭 이벤트를 거치므로 `preventDefault` 하나로 함께 막힌다.
 */
export function getLoadingGuardedClick(
  isLoading: boolean,
  onClick: ButtonHTMLAttributes<HTMLButtonElement>["onClick"],
) {
  if (!isLoading) return onClick;
  return (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
  };
}
