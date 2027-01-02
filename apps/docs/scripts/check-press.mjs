#!/usr/bin/env node
/**
 * 눌림 검사 — 누르는 것들을 **실제로 누른 채로** 배율과 면을 잰다.
 *
 * 무엇을 못 보고 있었나 — 눌림은 문자열로 판정이 안 된다(`scripts.md §7`). `:active` 규칙이
 * SCSS 에 있어도 상세도에 밀려 안 걸릴 수 있고, 그 반대로 빼기로 한 면이 남아 있을 수도
 * 있다. 그런데 qa 에이전트가 쓰는 MCP 도구 세트에는 **누른 상태를 유지하는 프리미티브가
 * 없다** — `browser_click` 은 down·up 을 한 프레임에 처리한다. 그래서 눌림 항목이 두 판
 * 연속 「미실시 — 도구 제약」으로 남았고, 한 판은 우회로를 찾느라 12분을 썼다(2026-09-13).
 * Playwright 의 Node API 는 `page.mouse.down()` 을 갖고 있고 `check-a11y.mjs` 가 이미 그것으로
 * hover·active 색을 잰다. 같은 방법을 눌림 배율에 쓴다.
 *
 * 재는 것 — 누르는 자리마다 (1) 정말로 `:active` 가 걸렸나 (2) `transform` 의 배율이 토큰
 * 값과 같나 (3) 면이 있어야 하는 자리에 있고 없어야 하는 자리(ghost)에 없나 (4) 배율과 면의 전환 시간에
 * 지연을 더한 값이 토큰 값(150ms)과 **같나**. 넘으면 늦게 눌리고, 0 이면 한 번에 바뀐다.
 * (4) 는 흐른 시간이 아니라 계산된 스타일을 읽는다.
 *
 * 헛짚기 — 첫 실행(2026-09-13) 대상 8 · 헛짚기 0. 마우스가 중앙을 못 누르는 요소가 있으면
 * (1) 이 먼저 실패하므로 「셀렉터가 늙었다」와 「배율이 틀렸다」가 갈린다.
 * ⚠️ 첫 실행에서 Switch 의 첫 매치가 **보이지 않는 요소**라 스크롤 대기 30초 뒤 영수증 없이
 *    죽었다. 보이는 것만 고르고(`>> visible=true`), 한 대상이 실패해도 다음으로 간다 —
 *    어느 길로 끝나든 영수증을 찍는다(`scripts.md §1`).
 * 검출력 — `--selftest` 가 기대값을 일부러 틀리게 두어(배율 0.5 · square 면 없음 · 버튼 전체가
 * 줄어드는 자리에 `still` · root 에 면이 있는 자리에 `faceFrom: root` + `face: none`) 넷 다
 * 잡히는지 본다. 첫 실행 검출 2/2 (대상 8) · Accordion 을 더한 2026-09-13 부터 4/4 (대상 10) ·
 * Select 셋을 더한 2026-09-14 부터 6/6 (대상 13). **기대 수는 사례 수에서 센다** — 적어 두면
 * 사례를 더할 때마다 낡는다. 2026-12-30 부터 사례마다 따로 세고, 눌러서 잰 것만 잡았다고 센다.
 * 화면을 틀리게 만든 사례(눌림 배율을 뺌, 늦게 줄어듦, 한 번에 줄어듦, 면이 늦게 깔림)와 통과해야 하는
 * 사례(늦게 시작해도 배율은 맞음)도 본다. 사례마다 `reason` 의 까닭으로 실패해야 잡은 것이다.
 *
 * 사용:
 *   node scripts/check-press.mjs                 전체
 *   node scripts/check-press.mjs --page=checkbox  changed-scope 가 뽑은 슬러그만
 *   node scripts/check-press.mjs --selftest       검출력 시험
 *
 * dev server 가 없으면 영수증 없이 exit 1 — 그것이 「미실시」의 정의다(`scripts.md §8`).
 */
import { chromium } from "playwright";
import { requireDevServer } from "../../../.github/scripts/lib/script-kit.mjs";

const BASE = `http://localhost:${process.env.PORT ?? 3000}`;
const SELFTEST = process.argv.includes("--selftest");
const pageArg = process.argv.find((a) => a.startsWith("--page="));
const SCOPE = pageArg
  ? new Set(pageArg.slice("--page=".length).split(",").filter(Boolean))
  : null;
const inScope = (path) =>
  !SCOPE || SCOPE.has(path.replace(/^\/components\//, ""));

await requireDevServer(BASE);

/** 눌림 배율이 다 줄기까지의 시간. `duration-pressed` 토큰 값이다 */
const PRESS_MS = 150;

/** 누른 면이 다 깔리기까지의 시간. DESIGN.md Motion 표의 「색 전이(hover, 눌림 색 …)」 = `feedback` 값이다 */
const FACE_MS = 150;

/**
 * 누르는 자리. 값은 `tokens.md §3-10` 의 배율 토큰이고, 면은 `design-system.md §2-2-0 · §2-3-1`.
 *
 * ⚠️ ghost 만 `scale-90` 이고 면이 없다 — 「배경 없이 체크만」이 정의라 배율이 유일한 눌림
 *    신호다(spec SelectionControl §5-2). 나머지 24px 요소는 면이 있어 `scale-94` 그대로다.
 *    갈림의 기준은 크기가 아니라 **면의 유무**다.
 *
 * root       마우스가 누르는 요소(가운데를 누른다). 보이는 첫 매치. 실제 `:active` 는
 *            `input` 이 받으면 그것을 본다
 * opener     누르기 전에 클릭해 **대상을 화면에 띄우는** 요소 (2026-09-14). 메뉴 · 팝업처럼
 *            열어야 존재하는 자리를 잰다. opener 가 있으면 **페이지를 매번 새로 연다** —
 *            앞 대상이 열어 둔 것을 다시 클릭하면 닫히기 때문이다
 * read       transform 을 읽는 요소. 없으면 root 자신
 * scale      기대 배율
 * face       "none" 누르는 동안 면이 없어야 한다 · "yes" 있어야 한다 · "any" 있는지는 안 본다
 * faceFrom   면을 읽는 요소 — "read"(기본) · "root". 「내용만 줄어든다」 자리는 배율은 `read` 에,
 *            면은 `root` 에 있다 (Accordion 모드 A · design-system.md §2-3-1)
 * pressMs    배율 전환의 시간과 지연을 더한 기대값(ms). 없으면 PRESS_MS. 배율이 1 인 자리는 줄어들지
 *            않으므로 넘는지만 본다
 * faceMs     면 전환의 시간과 지연을 더한 기대값(ms). 없으면 FACE_MS. `face: "none"` 이면 안 본다
 * css        그 페이지에 얹는 CSS. 검출력 시험만 쓴다. 있으면 앞뒤로 페이지를 새로 연다
 * reason     실패 글에 들어 있어야 하는 말. 검출력 시험만 쓴다. 다른 까닭으로 실패하면 잡은 것으로 안 센다
 * still      true 면 root 의 transform 이 **없어야** 한다 — 면이 제자리인지 (Accordion 모드 A)
 *
 * 아직 안 재는 것 — Popup 닫기(0.96) · Toast 닫기(0.94) · Select 지우기(0.94). `opener` 로 열 수
 * 있게 됐지만 아직 범위에 넣지 않았다. 여기 적어 두는 것은 「통과」가 그 셋을 빼고 한 말임을
 * 남기기 위해서다(`scripts.md §9`).
 *
 * **잴 수 없는 것 둘** (2026-09-14 · 달력) — 이유가 다르다.
 *  · **비활성 날짜**는 진짜 `disabled` 속성이라 **브라우저가 `:active` 를 걸지 않는다.** 면도
 *    배율도 구조적으로 닿지 않으므로 잴 것이 없다. 여기서 재면 `active` 판정에 걸려 늘 실패한다
 *  · **월 경계의 이전/다음**(`aria-disabled` 뿐이라 `:active` 가 걸리는 **진짜 위험한 자리**)은
 *    `opener` 가 클릭 하나라 그 달까지 옮기지 못한다. `Datepicker.md §10` 이 「브라우저로 본다」로
 *    넘긴다. `opener` 를 체인으로 넓히면 여기서 잡을 수 있다
 */
const TARGETS = [
  {
    label: "Checkbox ghost 미선택",
    page: "/components/checkbox",
    root: ".nui-checkbox--ghost:not(.nui-is-error):not(.nui-is-disabled):not(.nui-is-readonly):has(input:not(:checked))",
    read: ".nui-checkbox__control",
    scale: 0.9,
    face: "none",
  },
  {
    label: "Checkbox ghost 선택",
    page: "/components/checkbox",
    root: ".nui-checkbox--ghost:not(.nui-is-error):not(.nui-is-disabled):not(.nui-is-readonly):has(input:checked)",
    read: ".nui-checkbox__control",
    scale: 0.9,
    face: "none",
  },
  {
    label: "Checkbox ghost 에러",
    page: "/components/checkbox",
    root: ".nui-checkbox--ghost.nui-is-error:not(.nui-is-disabled)",
    read: ".nui-checkbox__control",
    scale: 0.9,
    face: "none",
  },
  {
    label: "Checkbox square",
    page: "/components/checkbox",
    root: ".nui-checkbox:not(.nui-checkbox--ghost):not(.nui-is-disabled):not(.nui-is-readonly)",
    read: ".nui-checkbox__control",
    scale: 0.94,
    face: "yes",
  },
  {
    label: "Radio",
    page: "/components/radio",
    root: ".nui-radio:not(.nui-is-disabled):not(.nui-is-readonly)",
    read: ".nui-radio__control",
    scale: 0.94,
    face: "yes",
  },
  {
    label: "Switch",
    page: "/components/switch",
    root: ".nui-switch:not(.nui-is-disabled):not(.nui-is-readonly)",
    read: ".nui-switch__control",
    scale: 0.94,
    face: "yes",
  },
  {
    label: "Textfield 보조 버튼",
    page: "/components/textfield",
    root: ".nui-textfield__btn:not([disabled])",
    read: null,
    scale: 0.94,
    face: "any",
  },
  {
    label: "Button",
    page: "/components/button",
    root: ".nui-button:not([disabled]):not([aria-busy=true])",
    read: null,
    scale: 0.98,
    face: "any",
  },
  // Accordion (2026-09-13 · spec Accordion.md §9 「눌림 자리」) — 모드 A 는 내용만, 모드 B 는 버튼 전체
  {
    label: "Accordion 헤더 (모드 A · 내용만)",
    page: "/components/accordion",
    root: ".nui-accordion__button:not(.nui-accordion__button--icon):not([disabled])",
    read: ".nui-accordion__head",
    scale: 0.98,
    face: "yes",
    faceFrom: "root",
    still: true,
  },
  // 모드 B 는 면이 없다(2026-09-13) — 배율이 유일한 신호라 scale-90 · Checkbox ghost 와 같은 줄
  {
    label: "Accordion 화살표 (모드 B · 버튼 전체 · 면 없음)",
    page: "/components/accordion",
    root: ".nui-accordion__button--icon:not([disabled])",
    read: null,
    scale: 0.9,
    face: "none",
  },
  // Select 옵션 (2026-09-14 · spec Select.md §9 「눌림 자리」) — 메뉴 여백 안쪽에서 끝나
  // 둘레가 비므로 누르는 것 전체가 줄어든다. 열어야 존재하는 첫 `opener` 대상이다
  {
    label: "Select 옵션 (메뉴를 연다 · 칸 전체)",
    page: "/components/select",
    opener: ".nui-select__control",
    root: ".nui-select__option:not(.nui-select__option--is-disabled)",
    read: null,
    scale: 0.98,
    face: "yes",
  },
  // 선택된 옵션도 눌린다 — 면은 `control-accent-soft` 그대로고 배율만 말한다
  // (2026-09-14 사용자 결정). 값이 있는 Select 를 열어야 `--is-selected` 가 존재한다
  {
    label: "Select 선택된 옵션 (면은 그대로 · 배율만)",
    page: "/components/select",
    opener: ".nui-select:has(.nui-select__single-value) .nui-select__control",
    root: ".nui-select__option--is-selected",
    read: null,
    scale: 0.98,
    face: "yes",
  },
  // 비활성 옵션은 **아무것도 하지 않는다** (design-system.md §3-2). 옵션이 `<div>` 라
  // 브라우저가 `:active` 는 걸지만 배율도 면도 없어야 한다 — 면 규칙이 `:not(--is-disabled)`
  // 밖에 있던 시절에는 눌러도 면이 깔렸다(2026-09-14 수정). 되돌아오면 여기가 잡는다
  {
    label: "Select 비활성 옵션 (배율 없음 · 면 없음)",
    page: "/components/select",
    opener: '.doc-case:has-text("세종은 고를 수 없다") .nui-select__control',
    root: ".nui-select__option--is-disabled",
    read: null,
    scale: 1,
    face: "none",
  },
  // 달력 (2026-09-14 · spec Datepicker.md §9 「눌림 자리」) — 보이는 버튼(36)이 셀(44) 안에
  // 여백을 가져 누르는 것 전체가 줄어든다. 달력을 열어야 날짜가 존재한다
  {
    label: "달력 날짜 (달력을 연다 · 버튼 전체)",
    page: "/components/datepicker",
    opener: '.doc-case:has-text("칠 수 있다") .nui-textfield__btn--date',
    root: ".nui-daypicker__day:not(.nui-daypicker__selected) .nui-daypicker__day-button:not(:disabled)",
    read: null,
    scale: 0.96,
    face: "yes",
  },
  // 선택된 날짜도 눌린다 — 면은 `control-accent` 그대로고 배율만 말한다 (2026-09-14 결정).
  // 값이 있는 Datepicker 를 열어야 `__selected` 가 존재한다
  {
    label: "달력 선택된 날짜 (면은 그대로 · 배율만)",
    page: "/components/datepicker",
    opener: '.doc-case:has-text("달력으로만 고른다") .nui-textfield__btn--date',
    root: ".nui-daypicker__selected .nui-daypicker__day-button",
    read: null,
    scale: 0.96,
    face: "yes",
  },
  // 32px 짜리 작은 아이콘 버튼 — 히트는 `hit-area` 로 44 지만 둘레가 비어 있다
  {
    label: "달력 이전 (작은 아이콘 버튼)",
    page: "/components/datepicker",
    opener: '.doc-case:has-text("칠 수 있다") .nui-textfield__btn--date',
    root: '.nui-daypicker__button-previous:not([aria-disabled="true"])',
    read: null,
    scale: 0.94,
    face: "yes",
  },
];

/**
 * 검출력 시험 — 기대값을 일부러 틀리게 둔다. 사례마다 적어도 하나는 잡혀야 한다.
 *
 * ⚠️ **원본을 인덱스로 집지 않는다** (2026-09-14). `TARGETS[TARGETS.length - 1]` 로 쓰고
 *    있었는데 대상을 셋 더하자 「화살표에 still」이 **비활성 옵션**을 가리켰다 — 그 자리는
 *    배율 1 · 면 없음이라 `still` 이 참이 되어 **조용히 통과**했고, 「헤더 면 none」은
 *    Select 옵션을 가리켰는데 면 색(`control-bg-active`)과 배율(0.98)이 우연히 같아
 *    잡히기는 했다. 검출력 시험이 스스로 늙은 셈이다. 라벨로 찾는다.
 */
const from = (prefix) => {
  const t = TARGETS.find((x) => x.label.startsWith(prefix));
  if (!t) throw new Error(`selftest 원본을 못 찾았다 — "${prefix}"`);
  return t;
};

const SELFTEST_TARGETS = [
  {
    ...from("Checkbox ghost 미선택"),
    label: "[selftest] ghost 배율 0.5 기대",
    reason: "— 기대 0.5",
    scale: 0.5,
  },
  {
    ...from("Checkbox square"),
    label: "[selftest] square 면 없음 기대",
    reason: "면이 남아 있다",
    face: "none",
  },
  // 모드 B 화살표는 버튼 전체가 줄어든다 — `still` 을 걸면 잡혀야 한다
  {
    ...from("Accordion 화살표"),
    label: "[selftest] 화살표에 still 기대",
    reason: "면까지 줄었다",
    still: true,
  },
  // 모드 A 의 면은 root(`__button`)에 있다 — `faceFrom: root` 로 읽으면 「면 없음」 기대가 잡혀야 한다.
  // read(`__head`)에서 읽으면 투명이라 조용히 통과한다 — 그 구멍을 이 사례가 본다
  {
    ...from("Accordion 헤더"),
    label: "[selftest] 헤더 면 none 기대 (faceFrom root)",
    reason: "면이 남아 있다",
    face: "none",
  },
  // opener 로 연 대상도 기대값을 틀리게 두면 잡혀야 한다 — 축이 새로 생긴 자리다
  {
    ...from("Select 옵션"),
    label: "[selftest] Select 옵션 배율 0.5 기대",
    reason: "— 기대 0.5",
    scale: 0.5,
  },
  // 비활성 옵션에 면이 깔리던 결함이 되돌아오는 것을 잡는 자리 — 「면 있음」 기대로 뒤집는다
  {
    ...from("Select 비활성 옵션"),
    label: "[selftest] 비활성 옵션에 면 있음 기대",
    reason: "면이 없다",
    face: "yes",
  },
  // 달력을 열어 누른 날짜의 배율을 정말로 읽는지 본다. 「배율 없음」 기대로 뒤집는다. `transform` 이
  // 전환에서 빠지는 것은 배율이 그대로 0.96 이라 여기서 못 잡는다. 아래 「한 번에 줄어드는」 사례가 잡는다
  {
    ...from("달력 날짜"),
    label: "[selftest] 달력 날짜 배율 1 기대",
    reason: "— 기대 1",
    scale: 1,
  },
  // 선택된 날짜의 배율은 **면 규칙과 따로** 걸린다 — `:not(__selected)` 안으로 되돌아가면
  // 배율이 사라진다. 「버튼만 줄고 면은 제자리」 기대로 뒤집어 그 자리를 본다
  {
    ...from("달력 선택된 날짜"),
    label: "[selftest] 선택된 날짜에 still 기대",
    reason: "면까지 줄었다",
    still: true,
  },
  // 여기까지는 기대값을 틀리게 두었다. 아래는 기대값을 그대로 두고 **화면을** 틀리게 만든다.
  // 전환이 아예 없을 때 기다리다 통과시키거나 멈추지 않고, 배율 1 을 읽어 실패해야 한다
  {
    ...from("Button"),
    label: "[selftest] 눌림 배율을 뺀 Button",
    css: ".nui-button:active { transform: none !important; }",
    reason: "배율 1 — 기대",
  },
  {
    ...from("달력 날짜"),
    label: "[selftest] 눌림 배율을 뺀 달력 날짜",
    css: ".nui-daypicker__day-button:active { transform: none !important; }",
    reason: "배율 1 — 기대",
  },
  // 배율은 끝내 맞지만 늦다. 전환이 끝나기를 기다리므로 시간을 따로 보지 않으면 통과한다
  {
    ...from("Button"),
    label: "[selftest] 늦게 줄어드는 Button",
    css: ".nui-button { transition-delay: 600ms !important; }",
    reason: "배율이 750ms 걸려",
  },
  // `motion()` 으로 되돌아가 `transform` 이 전환 목록에서 빠진 화면. 배율은 맞지만 한 번에 튄다
  {
    ...from("Button"),
    label: "[selftest] 한 번에 줄어드는 Button",
    css: ".nui-button { transition-property: background-color, border-color, color !important; }",
    reason: "배율이 전환 없이",
  },
  {
    ...from("달력 날짜"),
    label: "[selftest] 한 번에 줄어드는 달력 날짜",
    css: ".nui-daypicker__day-button { transition-property: background-color, color, opacity !important; }",
    reason: "배율이 전환 없이",
  },
  // 기다렸다가 한 번에 튄다. 시간과 지연의 합은 150ms 로 맞는 화면과 같다
  {
    ...from("Button"),
    label: "[selftest] 150ms 뒤 한 번에 줄어드는 Button",
    css: ".nui-button { transition: background-color 150ms, transform 0s 150ms !important; }",
    reason: "배율이 전환 없이",
  },
  // 면만 늦다. 배율의 시간은 그대로 둔다. 헤더는 면이 root 에, 배율이 안쪽 요소에 있어 읽는 자리가 다르다
  {
    ...from("Button"),
    label: "[selftest] 면이 늦게 깔리는 Button",
    css: ".nui-button { transition: background-color 150ms 600ms, transform 150ms !important; }",
    reason: "면이 750ms 걸려",
  },
  {
    ...from("Accordion 헤더"),
    label: "[selftest] 면이 늦게 깔리는 헤더 (faceFrom root)",
    css: ".nui-accordion__button { transition-delay: 600ms !important; }",
    reason: "면이 750ms 걸려",
  },
];

/**
 * 전환이 늦게 시작해도 배율은 끝난 값을 읽어야 한다. 기대 시간을 얹은 CSS 에 맞춘다. **통과해야 한다.**
 * 얹은 CSS 가 안 걸리면 150ms 가 읽혀 실패한다. 늦지 않은 화면을 재고 통과하는 일이 없다.
 * 시간을 재서 「멈췄다」를 정하던 판은 여기서 시작 전의 1 을 두 번 읽고 실패했다 (2026-12-30).
 */
const LATE_TARGETS = [
  {
    ...from("Button"),
    label: "[selftest] 600ms 늦게 줄어드는 Button",
    css: ".nui-button { transition-delay: 600ms !important; }",
    pressMs: 750,
    faceMs: 750,
  },
  {
    ...from("Accordion 화살표"),
    label: "[selftest] 600ms 늦게 줄어드는 화살표",
    css: ".nui-accordion__button { transition-delay: 600ms !important; }",
    pressMs: 750,
  },
];

const TRANSPARENT = /rgba\(0, 0, 0, 0\)|transparent/;
const failures = [];
const ok = (m) => console.log("  ✅", m);
const bad = (m) => {
  console.log("  ❌", m);
  failures.push(m);
};

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
// 셀렉터가 늙었을 때 30초씩 기다리지 않는다 — 한 대상 8초 안에 답이 안 나오면 실패다
page.setDefaultTimeout(8000);

/** 누른 상태의 배율·면을 한 번 읽는다. */
async function readPressed(root, t) {
  return root.evaluate(
    (el, { readSel, faceFrom }) => {
      const target = readSel ? el.querySelector(readSel) : el;
      const scaleOf = (node) => {
        const m = getComputedStyle(node).transform.match(/matrix\(([-\d.]+),/);
        return m ? Number(m[1]) : 1;
      };
      // 그 속성에 걸린 전환의 시간 + 지연(ms). 전환이 없으면 0. 목록 길이가 다르면 CSS 처럼 돌려 쓰고,
      // 같은 속성이 두 번 걸리면 CSS 처럼 뒤의 것이 이긴다
      const transitionMs = (node, names) => {
        const style = getComputedStyle(node);
        const msAt = (list, i) => {
          const values = list.split(", ");
          return Number.parseFloat(values[i % values.length]) * 1000;
        };
        const i = style.transitionProperty
          .split(", ")
          .findLastIndex((property) => names.includes(property));
        const duration = i < 0 ? 0 : msAt(style.transitionDuration, i);
        // 시간이 0 이면 지연이 있어도 한 번에 튄다. 합만 보면 `0s 150ms` 가 통과한다
        if (duration === 0) return 0;
        return Math.round(duration + msAt(style.transitionDelay, i));
      };
      const face = faceFrom === "root" ? el : target;
      const activeEl = el.querySelector("input") ?? el;
      return {
        active: activeEl.matches(":active"),
        scale: scaleOf(target),
        rootScale: scaleOf(el),
        pressMs: transitionMs(target, ["transform", "all"]),
        faceMs: transitionMs(face, ["background-color", "background", "all"]),
        bg: getComputedStyle(face).backgroundColor,
      };
    },
    { readSel: t.read, faceFrom: t.faceFrom ?? "read" },
  );
}

/** 전환이 끝나지 않아 재지 못한 대상. 영수증에 수로 남기고 실패로 센다 */
let unstable = 0;

/**
 * 누른 뒤 전환이 끝나기를 기다리는 상한. 기대값이 아니라 포기하는 때다. 보통은 200ms 안에 끝난다.
 */
const SETTLE_LIMIT_MS = 5000;

/**
 * 누른 요소의 **전환이 끝날 때까지** 기다린다. 끝나면 true, 상한을 넘기면 false.
 *
 * 시간을 재서 짐작하지 않고 브라우저에 묻는다. 전환은 만들어진 뒤 다음 프레임이 그려져야 시작하고, 그때까지
 * 계산값은 시작값(1)이다. 맥이 바쁘면 그 프레임이 수백 ms 늦게 온다. 예전에는 170ms 와 230ms 에 읽은 값이
 * 같으면 「멈췄다」로 봤는데, 둘 다 시작 전이면 1 을 두 번 읽고 실패했다. 돌릴 때마다 자리가 달랐다 (2026-12-30).
 *
 *  · 프레임 둘을 먼저 기다린다. 눌림 스타일이 걸리고 전환이 만들어질 틈이다
 *  · `getAnimations()` 는 아직 시작하지 않은 전환도 돌려준다. 하나도 없으면 끝난 것이다. 눌림 스타일이 빠진
 *    화면이면 곧바로 끝나 배율 1 이 읽히고 실패한다
 */
async function settle(root, t) {
  return root.evaluate(
    async (el, { readSel, limit }) => {
      const target = readSel ? el.querySelector(readSel) : el;
      const deadline = performance.now() + limit;
      // 프레임이 아예 안 오면 rAF 만으로는 영원히 기다린다. 상한에서 함께 깬다
      const frame = () =>
        new Promise((resolve) => {
          const timer = setTimeout(
            () => resolve(false),
            Math.max(0, deadline - performance.now()),
          );
          requestAnimationFrame(() => {
            clearTimeout(timer);
            resolve(true);
          });
        });
      const moving = () =>
        [el, target].some((node) =>
          node.getAnimations().some((a) => a instanceof CSSTransition),
        );
      if (!(await frame()) || !(await frame())) return false;
      while (moving()) {
        if (!(await frame())) return false;
      }
      return true;
    },
    { readSel: t.read, limit: SETTLE_LIMIT_MS },
  );
}

/**
 * 가운데를 누른 채 **전환이 끝난 뒤** 한 번 읽는다. 토큰 계산으로 흉내내지 않는다.
 * 어떤 예외도 밖으로 던지지 않는다 — 한 대상이 실패해도 영수증까지 간다.
 */
async function pressAndRead(t) {
  const root = page.locator(`${t.root} >> visible=true`).first();
  try {
    if (!(await root.count())) return { missing: true };
    await root.scrollIntoViewIfNeeded();
    const box = await root.boundingBox();
    if (!box) return { missing: true };
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    if (!(await settle(root, t))) {
      unstable += 1;
      return { unsettled: true };
    }
    return await readPressed(root, t);
  } catch (e) {
    return { error: String(e.message ?? e).split("\n")[0] };
  } finally {
    await page.mouse.up().catch(() => {});
    await page.mouse.move(2, 2).catch(() => {});
    await page.waitForTimeout(60);
  }
}

/** 배율과 면의 전환 시간이 토큰 값과 같은지 본다. 맞으면 말하지 않는다. */
function checkTiming(t, r) {
  const wantPress = t.pressMs ?? PRESS_MS;
  const shrinks = t.scale !== 1;
  if (shrinks && r.pressMs === 0) {
    bad(
      `${t.label} 배율이 전환 없이 한 번에 바뀐다 — ${wantPress}ms 여야 한다 (transform 이 전환 목록에서 빠졌거나 시간이 0)`,
    );
  } else if (shrinks ? r.pressMs !== wantPress : r.pressMs > wantPress) {
    bad(
      `${t.label} 배율이 ${r.pressMs}ms 걸려 줄어든다 — ${wantPress}ms 여야 한다 (전환 시간 + 지연)`,
    );
  }
  if (t.face === "none") return;
  const wantFace = t.faceMs ?? FACE_MS;
  if (r.faceMs === 0) {
    bad(
      `${t.label} 면이 전환 없이 한 번에 깔린다 — ${wantFace}ms 여야 한다 (background-color 가 전환 목록에서 빠졌거나 시간이 0)`,
    );
  } else if (r.faceMs !== wantFace) {
    bad(
      `${t.label} 면이 ${r.faceMs}ms 걸려 깔린다 — ${wantFace}ms 여야 한다 (전환 시간 + 지연)`,
    );
  }
}

async function run(targets) {
  let pressed = 0;
  let current = null;
  for (const t of targets) {
    if (!inScope(t.page)) {
      console.log(
        `  ⏭️  ${t.label} — 범위 밖 (--page=${[...(SCOPE ?? [])].join(",")})`,
      );
      continue;
    }
    // opener 가 있으면 매번 새로 연다 — 앞 대상이 열어 둔 것을 다시 클릭하면 닫힌다
    if (current !== t.page || t.opener || t.css) {
      try {
        await page.goto(BASE + t.page, { waitUntil: "networkidle" });
        if (t.css) await page.addStyleTag({ content: t.css });
      } catch {
        bad(`${t.label}: 페이지를 못 열었다 — ${t.page}`);
        continue;
      }
      // 얹은 CSS 가 다음 대상에 남지 않게 다시 열게 한다
      current = t.css ? null : t.page;
    }
    if (t.opener) {
      try {
        await page.locator(`${t.opener} >> visible=true`).first().click();
        // 대상이 화면에 설 때까지. 등장 모션이 있으면 그 끝까지 기다린다
        await page.waitForSelector(`${t.root} >> visible=true`);
        await page.waitForTimeout(250);
      } catch (e) {
        bad(
          `${t.label}: 열지 못했다 — opener 가 늙었거나 대상이 안 뜬다 (${t.opener}) · ${String(e.message ?? e).split("\n")[0]}`,
        );
        continue;
      }
    }
    const r = await pressAndRead(t);
    if (r.missing) {
      bad(
        `${t.label}: 보이는 요소를 찾지 못했다 — 셀렉터가 늙었거나 데모가 접혀 있다 (${t.root})`,
      );
      continue;
    }
    if (r.error) {
      bad(`${t.label}: 누르지 못했다 — ${r.error}`);
      continue;
    }
    if (r.unsettled) {
      bad(
        `${t.label}: 재지 못했다 — ${SETTLE_LIMIT_MS}ms 안에 전환이 끝나지 않았다. 배율이 틀렸다는 뜻이 아니다`,
      );
      continue;
    }
    if (!r.active) {
      bad(
        `${t.label}: 눌림이 걸리지 않았다 — 가운데에 다른 요소가 있거나 셀렉터가 늙었다`,
      );
      continue;
    }
    pressed += 1;
    const scaleOk = Math.abs(r.scale - t.scale) < 0.005;
    const line = `${t.label} 배율 ${r.scale}`;
    scaleOk ? ok(line) : bad(`${line} — 기대 ${t.scale}`);
    checkTiming(t, r);
    if (t.still) {
      Math.abs(r.rootScale - 1) < 0.005
        ? ok(`${t.label} 면은 제자리`)
        : bad(
            `${t.label} 면까지 줄었다 (root 배율 ${r.rootScale}) — 내용만 줄어야 한다`,
          );
    }
    if (t.face === "none") {
      TRANSPARENT.test(r.bg)
        ? ok(`${t.label} 면 없음`)
        : bad(`${t.label} 면이 남아 있다 (${r.bg})`);
    } else if (t.face === "yes") {
      !TRANSPARENT.test(r.bg)
        ? ok(`${t.label} 면 있음`)
        : bad(`${t.label} 면이 없다 — 면이 있어야 하는 자리다`);
    }
  }
  return pressed;
}

let exit = 0;

if (SELFTEST) {
  console.log("\n■ 검출력 시험 — 기대값이나 화면을 일부러 틀리게 둔다");
  // 사례마다 따로 센다. 합으로 세면 한 사례가 둘을 내면서 못 잡은 사례를 가린다.
  // 눌러서 재지 못한 사례와 `reason` 이 아닌 까닭으로 실패한 사례는 잡은 것이 아니라 `caught` 에 넣지 않는다
  const countFailing = async (targets) => {
    let failing = 0;
    let caught = 0;
    for (const t of targets) {
      const before = failures.length;
      const measured = await run([t]);
      if (failures.length === before) continue;
      failing += 1;
      const why = failures.slice(before);
      if (!t.reason || why.some((m) => m.includes(t.reason))) {
        caught += measured;
      } else {
        console.log(`  ⚠️  다른 까닭으로 실패했다 — 기대한 말 「${t.reason}」`);
      }
    }
    return { failing, caught };
  };
  const scoped = (targets) => targets.filter((t) => inScope(t.page));
  const want = scoped(SELFTEST_TARGETS).length;
  const { caught: detected } = await countFailing(scoped(SELFTEST_TARGETS));
  console.log(
    "\n■ 헛짚기 시험 — 전환이 늦게 시작해도 배율은 끝난 값을 읽는다. 통과해야 한다",
  );
  const late = scoped(LATE_TARGETS).length;
  const { failing: falseAlarms } = await countFailing(scoped(LATE_TARGETS));
  const skipped = SELFTEST_TARGETS.length + LATE_TARGETS.length - want - late;
  console.log(
    `\n  검출 ${detected}/${want} · 헛짚기 ${falseAlarms}/${late} · 범위 밖이라 건너뜀 ${skipped}`,
  );
  if (want === 0) console.log("  이 범위에는 시험 사례가 없다");
  const passed =
    want > 0 && detected === want && falseAlarms === 0 && unstable === 0;
  exit = passed ? 0 : 1;
  failures.length = 0; // 시험에서 난 실패는 진짜가 아니다
  console.log(
    exit
      ? "❌ 검출력 시험 실패 — 틀린 것을 못 잡았거나 맞는 것을 틀렸다고 했다"
      : "✅ 검출력 시험 통과",
  );
  await browser.close();
  console.log(
    `RECEIPT check-press selftest detected=${detected}/${want} false-alarms=${falseAlarms}/${late} skipped=${skipped} unstable=${unstable} exit=${exit}`,
  );
  process.exit(exit);
}

console.log(
  "\n■ 눌림 — 누른 채로 배율과 면 (design-system §2-2-0 · §6-3 · tokens §3-10)",
);
const pressed = await run(TARGETS);
const targetsInScope = TARGETS.filter((t) => inScope(t.page)).length;
if (targetsInScope > 0 && pressed === 0) {
  bad("하나도 누르지 못했다 — 셀렉터가 전부 늙었거나 페이지가 비었다");
}

await browser.close();

exit = failures.length ? 1 : 0;
console.log(
  exit
    ? `\n❌ 눌림 검사 실패 — ${failures.length}건`
    : `\n✅ 눌림 검사 통과 — ${pressed}곳을 눌렀다`,
);
console.log(
  `RECEIPT check-press scope=${SCOPE ? [...SCOPE].join(",") : "all"} targets=${targetsInScope} pressed=${pressed} unstable=${unstable} failures=${failures.length} exit=${exit}`,
);
process.exit(exit);
