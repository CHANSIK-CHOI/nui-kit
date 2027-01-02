#!/usr/bin/env node
/**
 * 팝업 계열의 **브라우저에서만 드러나는 회귀**를 검사한다.
 *
 *   1. dim 을 누르면 닫힌다 (LayerPopup). 화면 전체를 덮는 positioner 가 dim 위에서
 *      클릭을 먹어 조용히 죽어 있던 적이 있다 (2026-09-09) — CSS 격리 · 콘솔 · 타입
 *      검사 전부 통과한 채였다.
 *   2. Alert · Confirm 은 dim 과 Esc 로 닫히지 않는다 (KRDS 398).
 *   3. 겹쳐 열면 Esc 는 맨 위만 닫는다.
 *   4. 닫히는 동안 같은 버튼을 마우스나 Enter 로 또 눌러도 한 번만 눌린다 (다섯 종 · 모션 감소 포함).
 *   5. 스크롤바가 자리를 차지하는 화면에서 열고 닫아도 뒤 페이지의 폭과 자리가 그대로다.
 *      연 채로 창 크기를 바꾸면 닫은 뒤와 같은 폭이다.
 *   6. 겹친 팝업에서 아래 팝업은 위가 사라진 뒤에야 포커스를 받는다. Esc 와 Tab 은 바로 되찾는다.
 *      아래가 먼저 사라졌으면 마지막 팝업이 닫힐 때 처음 연 버튼으로 돌아간다.
 *
 * 사용: dev server 기동 후  node scripts/check-popup.mjs [baseUrl]
 */
import { chromium } from "playwright";
import { onExitReceipt } from "../../../.github/scripts/lib/script-kit.mjs";

const BASE =
  process.argv.find((a) => a.startsWith("http")) ??
  `http://localhost:${process.env.PORT ?? 3000}`;
// 검출력 시험 (scripts.md §4) — 시트 절을 **드래그가 꺼진 시트**에 돌려 실패를 내는지 본다.
// 합성 반례가 곧 문서의 「정렬 바꾸기」 시트다. 실패가 다섯 미만이면 절이 못 보는 것이다.
const SELFTEST = process.argv.includes("--selftest");

try {
  await fetch(BASE, { signal: AbortSignal.timeout(3000) });
} catch {
  console.error(
    `❌ ${BASE} 에 접속할 수 없다. 먼저 \`npm run dev\` 로 서버를 띄울 것.`,
  );
  process.exit(1);
}

const failures = [];
// 시트 드래그 절이 본 수 — 0 이면 실패 (scripts.md §2). 아래 절이 올린다
let sheetChecks = 0;
// 스크롤 잠금 절이 본 수 — 0 이면 실패 (2026-09-17 · 다섯 종 전부)
let lockChecks = 0;
// 뒤 페이지 폭 절이 본 수 — 0 이면 실패
let widthChecks = 0;
// 주소가 바뀐 채 닫기 절이 본 수 — 0 이면 실패 (2026-09-17). 영수증 콜백이 읽으므로 여기서 선언한다
let routeChecks = 0;
// 닫히는 동안 또 누르기 절이 본 수 — 0 이면 실패
let pressChecks = 0;
// 영수증 — 어느 길로 끝나든 마지막 줄. dev server 가 없어 위에서 죽으면 이 줄이 없다 = 미실시 (2026-09-11)
onExitReceipt("check-popup", () => ({
  failures: failures.length,
  sheet: sheetChecks,
  lock: lockChecks,
  width: widthChecks,
  press: pressChecks,
  route: routeChecks,
  selftest: SELFTEST ? "on" : "off",
}));
const ok = (m) => console.log("  ✅", m);
const bad = (m) => {
  console.log("  ❌", m);
  failures.push(m);
};

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
const consoleMessages = [];
page.on("console", (m) => {
  if (["error", "warning"].includes(m.type())) {
    consoleMessages.push(`${m.type()}: ${m.text()}`);
  }
});
const panels = () => page.locator(".nui-popup__panel").count();
const wait = (ms) => page.waitForTimeout(ms);
// 실제 마우스로 화면 구석을 누른다 — locator.click 은 가로막는 요소를 기다리므로
// 「무엇이 클릭을 받는가」 자체를 재지 못한다.
const clickDim = async () => {
  await page.mouse.click(8, 8);
  await wait(600);
};

console.log("\n■ LayerPopup");
await page.goto(`${BASE}/components/layer-popup`, { waitUntil: "networkidle" });
await page.getByRole("button", { name: "약관 보기" }).click();
await wait(500);
(await panels()) === 1 ? ok("열린다") : bad("열리지 않는다");
const hit = await page.evaluate(
  () => document.elementFromPoint(8, 8)?.className,
);
hit === "nui-popup__dim"
  ? ok("화면 구석의 클릭은 dim 이 받는다")
  : bad(`화면 구석의 클릭을 ${hit} 이 받는다 — dim 에 닿지 않는다`);
await clickDim();
(await panels()) === 0
  ? ok("dim 을 누르면 닫힌다")
  : bad("dim 을 눌러도 닫히지 않는다");

await page.getByRole("button", { name: "겹쳐 열기" }).click();
await wait(500);
await page.getByRole("button", { name: "주소 찾기" }).click();
await wait(500);
(await panels()) === 2
  ? ok("둘이 겹쳐 열린다")
  : bad(`겹친 패널이 ${await panels()}`);
await page.keyboard.press("Escape");
await wait(600);
(await panels()) === 1
  ? ok("Esc 는 맨 위만 닫는다 (아래는 isTopmost=false)")
  : bad(`Esc 뒤 패널이 ${await panels()} (기대 1)`);
await page.keyboard.press("Escape");
await wait(600);

console.log("\n■ Confirm");
await page.goto(`${BASE}/components/confirm`, { waitUntil: "networkidle" });
await page.getByRole("button", { name: "발송" }).first().click();
await wait(500);
await page.keyboard.press("Escape");
await wait(400);
(await panels()) === 1 ? ok("Esc 로 닫히지 않는다") : bad("Esc 로 닫혔다");
await clickDim();
(await panels()) === 1 ? ok("dim 으로 닫히지 않는다") : bad("dim 으로 닫혔다");
await page.getByRole("button", { name: "취소" }).click();
await wait(600);
(await panels()) === 0
  ? ok("취소 버튼으로 닫힌다")
  : bad("취소를 눌러도 남아 있다");

// ── 스크롤 잠금 — 다섯 종 전부 (2026-09-17 · spec Popup.md §6-2 · §10)
//
// 팝업을 여는 길이 Host 하나가 되면서 「어느 길로 열어도 배경이 잠긴다」가 계약이 됐다.
// 예전에는 선언형으로 연 팝업이 잠기지 않았고 검사가 그것을 재지 못했다. 종류마다 열어
// `body.nui-is-prevent-scroll` 이 붙는지, 닫힌 뒤(퇴장 끝) 떨어지는지 본다.
// 절 안의 수(`lock=`)가 0 이면 실패다. `--selftest` 는 열지 않고 재서 붙지 않았을 때 실패를
// 내는지 본다 — 이 절이 실제 클래스를 읽는다는 증거다.
console.log("\n■ 스크롤 잠금 (다섯 종)");
const LOCK_CLASS = "nui-is-prevent-scroll";
const isLocked = () =>
  page.evaluate((c) => document.body.classList.contains(c), LOCK_CLASS);
const lockOk = (m) => {
  lockChecks += 1;
  ok(m);
};
const lockBad = (m) => {
  lockChecks += 1;
  bad(m);
};
const POPUPS = [
  ["Alert", "/components/alert", "저장", "확인"],
  ["Confirm", "/components/confirm", "발송", "취소"],
  ["LayerPopup", "/components/layer-popup", "약관 보기", "동의합니다"],
  ["BottomSheet", "/components/bottom-sheet", "정렬 바꾸기", "최신순"],
  ["FullPopup", "/components/full-popup", "상품 상세 보기", "장바구니 담기"],
];
for (const [label, url, opener, closer] of POPUPS) {
  await page.goto(`${BASE}${url}`, { waitUntil: "networkidle" });
  if (!SELFTEST) {
    await page.getByRole("button", { name: opener }).first().click();
    await wait(500);
  }
  (await isLocked())
    ? lockOk(`${label}: 열리면 body 스크롤이 잠긴다`)
    : lockBad(`${label}: 열렸는데 body.${LOCK_CLASS} 가 없다`);
  if (!SELFTEST) {
    await page.getByRole("button", { name: closer }).first().click();
    await wait(700);
  }
  !(await isLocked())
    ? lockOk(`${label}: 닫히면 잠금이 풀린다`)
    : lockBad(`${label}: 닫혔는데 잠금이 남아 있다`);
}

// ── 뒤 페이지 폭 — 스크롤바가 자리를 차지하는 화면
//
// 잠그면 스크롤바가 사라져 뒤 페이지가 그만큼 넓어졌다. 가운데 둔 내용이 옆으로 밀리고, container
// query 경계 바로 아래의 창에서는 열 수까지 바뀌었다. Playwright 는 스크롤바를 숨기고 띄우므로 이 절만
// 브라우저를 따로 띄운다. 창마다 페이지가 따로라 함께 돌리고 출력은 모아서 한다.
// 측정 조건(스크롤바 폭 · 내린 위치 · 열린 팝업 수)이 다르면 못 잰 것이라 실패다. 수(`width=`)가 0 이면 실패.
// `--selftest` 는 연 뒤 `--nui-scroll-lock-gap` 을 지워, 창 셋 모두 밀린 것을 잡는지 본다.
// 소비자가 `scrollbar-gutter: stable` 을 둔 경우는 이 절이 못 잰다(여기서 만든 스크롤바에는 크롬이 자리를
// 남기지 않는다). 맥의 「스크롤 막대 항상 보기」로 따로 쟀다.
console.log("\n■ 뒤 페이지 폭 (자리를 차지하는 스크롤바)");
const SCROLLBAR_WIDTH = 15;
const SCROLLBAR_CSS = `html::-webkit-scrollbar { width: ${SCROLLBAR_WIDTH}px }`;
const WIDTH_SCROLL_Y = 200;
/** 반올림 오차로 보는 폭(px) — 이보다 크게 달라지면 밀린 것이다 */
const SHIFT_TOLERANCE = 0.5;
const widthBrowser = await chromium.launch({
  ignoreDefaultArgs: ["--hide-scrollbars"],
});

const measureBackground = (p) =>
  p.evaluate(() => ({
    bodyWidth: document.body.getBoundingClientRect().width,
    /** 문서 맨 위에서 잰 body 상자의 위끝 */
    bodyTop: document.body.getBoundingClientRect().top + window.scrollY,
    bodyPosition: getComputedStyle(document.body).position,
    bodyBoxSizing: getComputedStyle(document.body).boxSizing,
    htmlPaddingRight: getComputedStyle(document.documentElement).paddingRight,
    htmlDirection: getComputedStyle(document.documentElement).direction,
    headingLeft: document.querySelector("h1").getBoundingClientRect().left,
    headingTop: document.querySelector("h1").getBoundingClientRect().top,
    scrollbar: window.innerWidth - document.documentElement.clientWidth,
    scrollY: Math.round(window.scrollY),
    panels: document.querySelectorAll(".nui-popup__panel").length,
    inlineStyle: `html 「${document.documentElement.style.cssText}」 body 「${document.body.style.cssText}」`,
  }));
const hasShifted = (before, after) =>
  Math.abs(after.bodyWidth - before.bodyWidth) > SHIFT_TOLERANCE ||
  Math.abs(after.headingLeft - before.headingLeft) > SHIFT_TOLERANCE ||
  Math.abs(after.headingTop - before.headingTop) > SHIFT_TOLERANCE;
const describeShift = (before, after) =>
  `body ${before.bodyWidth} → ${after.bodyWidth} · h1 왼끝 ${before.headingLeft} → ${after.headingLeft} · h1 위끝 ${before.headingTop} → ${after.headingTop}`;
// locator.click 은 버튼을 화면 안으로 스크롤한다 — 잠그기 전 위치가 바뀌므로 DOM 으로 누른다
const pressByText = async (p, text) => {
  await p.evaluate(
    (t) =>
      [...document.querySelectorAll("button")]
        .find((b) => b.textContent?.trim() === t)
        ?.click(),
    text,
  );
  await p.waitForTimeout(500);
};
const pressEscape = async (p) => {
  await p.keyboard.press("Escape");
  await p.waitForTimeout(700);
};
const openWidthPage = async (targetBrowser, viewportWidth, css) => {
  const p = await targetBrowser.newPage({
    viewport: { width: viewportWidth, height: 900 },
  });
  await p.goto(`${BASE}/components/layer-popup`, { waitUntil: "networkidle" });
  if (css) await p.addStyleTag({ content: css });
  return p;
};
const scrollDown = async (p) => {
  await p.evaluate((y) => window.scrollTo(0, y), WIDTH_SCROLL_Y);
  await p.waitForTimeout(150);
};
/** 측정 조건이 어긋난 까닭. 맞으면 null */
const findWrongCondition = (before, opened, expected) => {
  if (before.scrollbar !== expected.scrollbar) {
    return `스크롤바가 ${before.scrollbar} (기대 ${expected.scrollbar})`;
  }
  if (before.scrollY !== expected.scrollY) {
    return `scrollY 가 ${before.scrollY} (기대 ${expected.scrollY})`;
  }
  if (expected.bodyTop !== undefined && before.bodyTop !== expected.bodyTop) {
    return `body 위끝이 ${before.bodyTop} (기대 ${expected.bodyTop})`;
  }
  if (
    expected.bodyPosition !== undefined &&
    before.bodyPosition !== expected.bodyPosition
  ) {
    return `body 의 position 이 ${before.bodyPosition} (기대 ${expected.bodyPosition})`;
  }
  if (
    expected.bodyBoxSizing !== undefined &&
    before.bodyBoxSizing !== expected.bodyBoxSizing
  ) {
    return `body 의 box-sizing 이 ${before.bodyBoxSizing} (기대 ${expected.bodyBoxSizing})`;
  }
  if (
    expected.htmlPaddingRight !== undefined &&
    before.htmlPaddingRight !== expected.htmlPaddingRight
  ) {
    return `html 의 padding-right 가 ${before.htmlPaddingRight} (기대 ${expected.htmlPaddingRight})`;
  }
  if (
    expected.htmlDirection !== undefined &&
    before.htmlDirection !== expected.htmlDirection
  ) {
    return `html 의 direction 이 ${before.htmlDirection} (기대 ${expected.htmlDirection})`;
  }
  if (opened.panels !== 1) return `열린 팝업이 ${opened.panels} (기대 1)`;
  return null;
};

/** 「약관 보기」를 열고 Esc 로 닫으며 뒤 페이지를 잰다 */
const measureOpenAndClose = async (p, label, expected) => {
  const before = await measureBackground(p);
  await pressByText(p, "약관 보기");
  if (SELFTEST) {
    await p.evaluate(() =>
      document.body.style.removeProperty("--nui-scroll-lock-gap"),
    );
  }
  const opened = await measureBackground(p);
  await pressEscape(p);
  const closed = await measureBackground(p);
  const wrongCondition = findWrongCondition(before, opened, expected);
  if (wrongCondition) {
    return [
      {
        passed: false,
        isShiftDetected: false,
        message: `${label}: ${wrongCondition} — 못 쟀다`,
      },
    ];
  }
  const isShiftedOpen = hasShifted(before, opened);
  const isRestored =
    closed.panels === 0 &&
    !hasShifted(before, closed) &&
    closed.scrollY === before.scrollY;
  return [
    {
      passed: !isShiftedOpen,
      isShiftDetected: isShiftedOpen,
      message: `${label}: 열면 뒤 페이지가 ${isShiftedOpen ? "밀렸다" : "그대로다"} (${describeShift(before, opened)})`,
    },
    {
      passed: isRestored,
      isShiftDetected: false,
      message: `${label}: 닫은 뒤 ${isRestored ? "그대로다" : "달라졌다"} (${describeShift(before, closed)} · scrollY ${before.scrollY} → ${closed.scrollY} · 남은 패널 ${closed.panels})`,
    },
  ];
};

const measureViewport = async (viewportWidth) => {
  const p = await openWidthPage(widthBrowser, viewportWidth, SCROLLBAR_CSS);
  await scrollDown(p);
  return measureOpenAndClose(p, `창 ${viewportWidth}`, {
    scrollbar: SCROLLBAR_WIDTH,
    scrollY: WIDTH_SCROLL_Y,
  });
};
const measureStacked = async () => {
  const p = await openWidthPage(widthBrowser, 1440, SCROLLBAR_CSS);
  await scrollDown(p);
  const before = await measureBackground(p);
  await pressByText(p, "겹쳐 열기");
  await pressByText(p, "주소 찾기");
  const stacked = await measureBackground(p);
  await pressEscape(p);
  const upperClosed = await measureBackground(p);
  return [
    ["둘을 겹쳤을 때", stacked, 2],
    ["위만 닫았을 때", upperClosed, 1],
  ].map(([label, measured, expectedPanels]) => ({
    passed:
      before.scrollbar === SCROLLBAR_WIDTH &&
      measured.panels === expectedPanels &&
      !hasShifted(before, measured),
    isShiftDetected: false,
    message: `겹침 · ${label}: ${describeShift(before, measured)} (스크롤바 ${before.scrollbar} · 패널 ${measured.panels}, 기대 ${SCROLLBAR_WIDTH} · ${expectedPanels})`,
  }));
};
const measureWithoutScroll = async () => {
  const p = await openWidthPage(widthBrowser, 1440, SCROLLBAR_CSS);
  const documentHeight = await p.evaluate(
    () => document.documentElement.scrollHeight,
  );
  await p.setViewportSize({ width: 1440, height: documentHeight + 200 });
  await p.waitForTimeout(150);
  return measureOpenAndClose(p, "스크롤이 없는 페이지", {
    scrollbar: 0,
    scrollY: 0,
  });
};
const measureOverlayScrollbar = async () => {
  // 스크롤바를 숨긴 기본 브라우저로 연다 — OS 의 스크롤바 설정과 무관하게 0 이다
  const p = await openWidthPage(browser, 1440, null);
  await scrollDown(p);
  return measureOpenAndClose(p, "자리를 차지하지 않는 스크롤바", {
    scrollbar: 0,
    scrollY: WIDTH_SCROLL_Y,
  });
};
const measureAlwaysScrollable = async () => {
  const p = await openWidthPage(
    widthBrowser,
    1440,
    `${SCROLLBAR_CSS} html { overflow-y: scroll }`,
  );
  await scrollDown(p);
  return measureOpenAndClose(p, "소비자가 html 에 overflow-y: scroll", {
    scrollbar: SCROLLBAR_WIDTH,
    scrollY: WIDTH_SCROLL_Y,
  });
};

// 소비자가 `body` 에 둔 폭과 여백 — 잠그면 body 가 고정돼 폭과 가운데 맞춤이 무시되고 여백 겹침이 풀렸다.
// `bodyTop` 은 스타일이 정말 걸렸는지 보는 측정 조건이다. 겹치는 꼴은 8 과 20 이 겹쳐 20 이어야 한다.
// `bodyPosition` · `bodyBoxSizing` · `htmlPaddingRight` · `htmlDirection` 도 같은 조건이고, `bodyTop` 만으로는 걸렸는지 모르는 줄에만 적는다.
// `.doc-shell` 이 1440 에서 body 의 첫 흐름 자식이다(그 앞의 모바일 머리는 `display: none`)
// `display: contents` 로 감싼 상자는 높이가 0 이라, 첫 흐름 자식을 높이로 찾으면 겹친 여백을 놓친다.
// 소비자의 `position: relative` 는 `@layer` 밖이라 킷의 `fixed` 를 이긴다. 그때도 폭이 그대로여야 하고,
// 소비자가 `html` 에 둔 여백을 덮거나 지워서 맞추면 안 된다. `scrollY` 를 안 적으면 200 까지 내리고 연다.
// `position: absolute` 는 `html` 을 좁혀도 창 폭을 따르고, 함께 둔 `inset` 이나 `width` 가 킷의 `right` 를 이긴다.
// `html` 이 `width: 100%` 에 `content-box` 면 안쪽 여백을 늘려도 상자만 커지고 body 는 줄지 않는다.
// `htmlStyle` 과 `bodyStyle` 은 `html` 과 `body` 의 인라인이다. 묶음 속성에 `var()` 를 쓰면 낱개 값이 빈 문자열로 읽혀,
// 닫을 때 지우기 쉽다. 거기서 낱개 하나를 덮으면(`margin-left: 0`) 묶음까지 빈 문자열이라 덮어쓰면 되돌릴 수 없다.
// `%` 로 정한 폭은 넓어진 창에서 다시 계산되고, 그 차이가 스크롤바 폭과 다르다(`90%` 면 13.5).
// `content-box` 는 `revert-layer` 로 만든다. 문서 사이트의 `* { box-sizing: border-box }` 만 걷고 킷의 `@layer` 규칙은
// 남긴다. 값을 직접 적으면 킷을 이겨, 잠금 클래스가 `border-box` 로 바꾸는 것을 못 잡는다.
// `bodyClass` 는 소비자가 body 에 직접 건 킷 클래스다. 킷이 `border-box` 를 걸어 두므로, 잠글 때 그것이 걷히면 안쪽 여백만큼
// 넓어진다. 스크롤바 폭을 빼는 길이 이 넓어짐을 가리므로, 그 길을 안 타는 꼴 둘로 잰다. `scrollbar` 를 안 적으면 15 다
const CONSUMER_BODY_STYLES = [
  {
    label: "소비자 body 에 max-width 와 margin: 0 auto",
    css: "body { margin: 0 auto; max-width: 1000px }",
    bodyTop: 0,
  },
  {
    label: "소비자 body 에 margin: 8px",
    css: "body { margin: 8px }",
    bodyTop: 8,
  },
  {
    label: "소비자 body 의 여백과 첫 자식의 여백이 겹침",
    css: "body { margin: 8px } body > .doc-shell { margin-top: 20px }",
    bodyTop: 20,
  },
  {
    label: "소비자가 페이지를 display: contents 로 감싸고 여백이 겹침",
    css: "body { margin: 8px } body > .doc-shell { display: contents } .doc-shell > .doc-sidebar { display: none } .doc-shell > .doc-main { margin-top: 20px }",
    bodyTop: 20,
  },
  {
    label: "소비자 body 에 position: relative",
    css: "body { position: relative }",
    bodyTop: 0,
    bodyPosition: "relative",
  },
  {
    label: "소비자 body 에 position: relative · 맨 위에서 열기",
    css: "body { position: relative }",
    bodyTop: 0,
    bodyPosition: "relative",
    scrollY: 0,
  },
  {
    label:
      "소비자 html 에 padding-right: 40px !important · body 에 position: relative",
    css: "html { padding-right: 40px !important } body { position: relative }",
    bodyTop: 0,
    bodyPosition: "relative",
    htmlPaddingRight: "40px",
  },
  {
    label:
      "소비자 html 에 direction: rtl · body 에 position: relative · 맨 위에서 열기",
    css: "html { direction: rtl } body { position: relative }",
    bodyTop: 0,
    bodyPosition: "relative",
    htmlDirection: "rtl",
    scrollY: 0,
  },
  {
    label: "소비자 body 에 position: absolute · 맨 위에서 열기",
    css: "body { position: absolute }",
    bodyTop: 0,
    bodyPosition: "absolute",
    scrollY: 0,
  },
  {
    label: "소비자 body 에 position: absolute 와 inset: 0",
    css: "body { position: absolute; inset: 0 }",
    bodyTop: 0,
    bodyPosition: "absolute",
  },
  {
    label: "소비자 body 에 position: absolute 와 left: 0; right: 0",
    css: "body { position: absolute; left: 0; right: 0 }",
    bodyTop: 0,
    bodyPosition: "absolute",
  },
  {
    label: "소비자 body 에 position: absolute 와 width: 100%",
    css: "body { position: absolute; width: 100% }",
    bodyTop: 0,
    bodyPosition: "absolute",
  },
  {
    label: "소비자 html 에 direction: rtl · body 에 position: absolute",
    css: "html { direction: rtl } body { position: absolute }",
    bodyTop: 0,
    bodyPosition: "absolute",
    htmlDirection: "rtl",
  },
  {
    label:
      "소비자 html 에 direction: rtl · body 에 position: absolute 와 inset: 0",
    css: "html { direction: rtl } body { position: absolute; inset: 0 }",
    bodyTop: 0,
    bodyPosition: "absolute",
    htmlDirection: "rtl",
  },
  {
    label:
      "소비자 html 에 direction: rtl · body 에 position: absolute 와 width: 100%",
    css: "html { direction: rtl } body { position: absolute; width: 100% }",
    bodyTop: 0,
    bodyPosition: "absolute",
    htmlDirection: "rtl",
  },
  {
    label:
      "소비자 html 에 content-box 와 width: 100% · body 에 position: relative · 맨 위에서 열기",
    css: "html { box-sizing: content-box; width: 100% } body { position: relative }",
    bodyTop: 0,
    bodyPosition: "relative",
    scrollY: 0,
  },
  {
    label:
      "소비자 html 에 content-box 와 width: 100%, padding-right: 40px · body 에 position: relative",
    css: "html { box-sizing: content-box; width: 100%; padding-right: 40px } body { position: relative }",
    bodyTop: 0,
    bodyPosition: "relative",
    htmlPaddingRight: "40px",
  },
  {
    label:
      "소비자 html 인라인에 padding: var(--p) · body 에 position: relative",
    css: "body { position: relative }",
    htmlStyle: "--p: 20px; padding: var(--p)",
    bodyTop: 20,
    bodyPosition: "relative",
    htmlPaddingRight: "20px",
  },
  {
    label: "소비자 html 인라인에 margin: var(--m) · body 에 position: relative",
    css: "body { position: relative }",
    htmlStyle: "--m: 20px; margin: var(--m)",
    bodyTop: 20,
    bodyPosition: "relative",
  },
  {
    label:
      "소비자 html 에 border-box 와 width: 90% · body 에 position: relative · 맨 위에서 열기",
    css: "html { box-sizing: border-box; width: 90% } body { position: relative }",
    bodyTop: 0,
    bodyPosition: "relative",
    scrollY: 0,
  },
  {
    label:
      "소비자 html 에 border-box 와 max-width: 80% · body 에 position: relative",
    css: "html { box-sizing: border-box; max-width: 80% } body { position: relative }",
    bodyTop: 0,
    bodyPosition: "relative",
  },
  {
    label: "소비자 body 에 width: 100% · 맨 위에서 열기",
    css: "body { width: 100% }",
    bodyTop: 0,
    scrollY: 0,
  },
  {
    label: "소비자 html 에 direction: rtl · body 에 width: 100%",
    css: "html { direction: rtl } body { width: 100% }",
    bodyTop: 0,
    htmlDirection: "rtl",
  },
  {
    label: "소비자 body 에 width: 80% 와 margin: 0 auto",
    css: "body { margin: 0 auto; width: 80% }",
    bodyTop: 0,
  },
  {
    label: "소비자 body 가 content-box 이고 max-width 와 좌우 안쪽 여백",
    css: "body { box-sizing: revert-layer; margin: 0 auto; max-width: 1000px; padding: 0 20px }",
    bodyTop: 0,
    bodyBoxSizing: "content-box",
  },
  {
    label:
      "소비자 body 에 킷 클래스와 max-width, 좌우 안쪽 여백 · 자리를 차지하지 않는 스크롤바",
    css: "html { scrollbar-width: none } body { box-sizing: revert-layer; margin: 0 auto; max-width: 1000px; padding: 0 20px }",
    bodyClass: "nui-typography-16-400",
    bodyTop: 0,
    bodyBoxSizing: "border-box",
    scrollbar: 0,
  },
  {
    label:
      "소비자 body 에 킷 클래스와 max-width, 좌우 안쪽 여백 · position: relative",
    css: "body { box-sizing: revert-layer; margin: 0 auto; max-width: 1000px; padding: 0 20px; position: relative }",
    bodyClass: "nui-typography-16-400",
    bodyTop: 0,
    bodyPosition: "relative",
    bodyBoxSizing: "border-box",
  },
  {
    label:
      "소비자 html 인라인에 margin: var(--m) 와 margin-left: 0 · body 에 position: relative",
    css: "body { position: relative }",
    htmlStyle: "--m: 20px; margin: var(--m); margin-left: 0",
    bodyTop: 20,
    bodyPosition: "relative",
  },
  {
    label: "소비자 body 에 position: absolute · 인라인에 inset: var(--i)",
    css: "body { position: absolute }",
    bodyStyle: "--i: 20px; inset: var(--i)",
    bodyTop: 20,
    bodyPosition: "absolute",
  },
];
/** 소비자가 둔 인라인 스타일을 있던 것 뒤에 더한다 */
const appendInlineStyle = (p, selector, addedStyle) =>
  p.evaluate(
    ([targetSelector, style]) => {
      const element = document.querySelector(targetSelector);
      const previousStyle = element.getAttribute("style") ?? "";
      element.setAttribute("style", `${previousStyle}; ${style}`);
    },
    [selector, addedStyle],
  );
const measureConsumerBody = async ({
  label,
  css,
  htmlStyle,
  bodyStyle,
  bodyClass,
  bodyTop,
  bodyPosition,
  bodyBoxSizing,
  htmlPaddingRight,
  htmlDirection,
  scrollbar = SCROLLBAR_WIDTH,
  scrollY = WIDTH_SCROLL_Y,
}) => {
  const p = await openWidthPage(widthBrowser, 1440, `${SCROLLBAR_CSS} ${css}`);
  if (htmlStyle) await appendInlineStyle(p, "html", htmlStyle);
  if (bodyStyle) await appendInlineStyle(p, "body", bodyStyle);
  if (bodyClass) {
    await p.evaluate(
      (className) => document.body.classList.add(className),
      bodyClass,
    );
  }
  if (scrollY > 0) await scrollDown(p);
  return measureOpenAndClose(p, label, {
    scrollbar,
    scrollY,
    bodyTop,
    bodyPosition,
    bodyBoxSizing,
    htmlPaddingRight,
    htmlDirection,
  });
};

// 팝업을 연 채 창을 바꾼다 — 연 순간의 폭을 px 로 두면 `%` 로 정한 폭이 닫을 때까지 옛 창에 머문다.
// 맞는 값은 닫은 뒤의 폭과 h1 왼끝이다. 세로 자리는 글이 다시 흘러 달라지므로 보지 않는다.
// 둘이 함께 틀리면 같아 보이므로, 창을 바꾼 뒤에도 잠겨 있는지(스크롤바 0)와 닫은 뒤 인라인 스타일이
// 열기 전과 같은지도 본다.
// `bodyPosition` 은 잠그기 전 값이다. 마지막 줄은 스크롤바가 없을 때 열고, 창을 줄여 생기게 한다
const RESIZED_BODY_STYLES = [
  { label: "width: 100%", css: "body { width: 100% }", to: 1700 },
  { label: "width: 100%", css: "body { width: 100% }", to: 1100 },
  {
    label: "max-width: 90% 와 margin: 0 auto",
    css: "body { margin: 0 auto; max-width: 90% }",
    to: 1700,
  },
  {
    label: "max-width: min(1000px, 90%) 와 margin: 0 auto",
    css: "body { margin: 0 auto; max-width: min(1000px, 90%) }",
    to: 1050,
  },
  {
    label: "position: relative · html 에 width: 90%",
    css: "html { box-sizing: border-box; width: 90% } body { position: relative }",
    bodyPosition: "relative",
    to: 1700,
  },
  {
    label: "position: absolute 와 width: 100%, transition: all",
    css: "body { position: absolute; width: 100%; transition: all 0.3s }",
    bodyPosition: "absolute",
    to: 1700,
  },
  {
    label: "width: 100% · 스크롤이 없던 페이지",
    css: "body { width: 100% }",
    hasScrollbar: false,
    to: 1440,
  },
];
const measureResized = async ({
  label,
  css,
  to,
  bodyPosition = "static",
  hasScrollbar = true,
}) => {
  const p = await openWidthPage(widthBrowser, 1440, `${SCROLLBAR_CSS} ${css}`);
  if (!hasScrollbar) {
    const height = await p.evaluate(
      () => document.documentElement.scrollHeight + 200,
    );
    await p.setViewportSize({ width: 1440, height });
    await p.waitForTimeout(150);
  }
  const before = await measureBackground(p);
  await pressByText(p, "약관 보기");
  const opened = await measureBackground(p);
  await p.setViewportSize({ width: to, height: 900 });
  await p.waitForTimeout(500);
  const resized = await measureBackground(p);
  await pressEscape(p);
  const closed = await measureBackground(p);
  const wrongCondition =
    findWrongCondition(before, opened, {
      scrollbar: hasScrollbar ? SCROLLBAR_WIDTH : 0,
      scrollY: 0,
      bodyPosition,
    }) ??
    (resized.panels !== 1 || closed.panels !== 0
      ? `창을 바꾼 뒤 팝업 ${resized.panels}, 닫은 뒤 ${closed.panels} (기대 1, 0)`
      : null) ??
    (closed.scrollbar !== SCROLLBAR_WIDTH
      ? `닫은 뒤 스크롤바가 ${closed.scrollbar} (기대 ${SCROLLBAR_WIDTH})`
      : null);
  const isSame =
    Math.abs(resized.bodyWidth - closed.bodyWidth) <= SHIFT_TOLERANCE &&
    Math.abs(resized.headingLeft - closed.headingLeft) <= SHIFT_TOLERANCE;
  const isStillLocked = resized.scrollbar === 0;
  const isStyleRestored = closed.inlineStyle === before.inlineStyle;
  const change = hasScrollbar
    ? `창을 1440 에서 ${to} 로`
    : "창을 낮춰 스크롤바가 생기게";
  const title = `연 채로 ${change} · 소비자 body 에 ${label}`;
  return {
    passed: !wrongCondition && isSame && isStillLocked && isStyleRestored,
    isShiftDetected: false,
    message: wrongCondition
      ? `${title}: ${wrongCondition} — 못 쟀다`
      : `${title}: 닫은 뒤와 ${isSame ? "같다" : "다르다"} (body ${resized.bodyWidth}, 닫은 뒤 ${closed.bodyWidth} · h1 왼끝 ${resized.headingLeft}, 닫은 뒤 ${closed.headingLeft})${isStillLocked ? "" : " · 잠금이 풀렸다"}${isStyleRestored ? "" : ` · 인라인이 남았다: ${before.inlineStyle} → ${closed.inlineStyle}`}`,
  };
};

const WIDTH_VIEWPORTS = [775, 1335, 1440];
const widthMeasurements = WIDTH_VIEWPORTS.map(measureViewport);
if (!SELFTEST) {
  widthMeasurements.push(
    measureStacked(),
    measureWithoutScroll(),
    measureOverlayScrollbar(),
    measureAlwaysScrollable(),
  );
}
const widthResults = (await Promise.all(widthMeasurements)).flat();
if (!SELFTEST) {
  // 한꺼번에 많이 열면 닫힘이 고정 대기(700ms)를 넘길 수 있다 — 위가 끝난 뒤에 몇 개씩 나눠 연다
  const PAGES_AT_ONCE = 6;
  for (
    let start = 0;
    start < CONSUMER_BODY_STYLES.length;
    start += PAGES_AT_ONCE
  ) {
    const consumerBodyResults = await Promise.all(
      CONSUMER_BODY_STYLES.slice(start, start + PAGES_AT_ONCE).map(
        measureConsumerBody,
      ),
    );
    widthResults.push(...consumerBodyResults.flat());
  }
  widthResults.push(
    ...(await Promise.all(RESIZED_BODY_STYLES.map(measureResized))),
  );
}
await widthBrowser.close();
for (const { passed, message } of widthResults) {
  widthChecks += 1;
  if (passed) ok(message);
  else bad(message);
}
widthChecks > 0 || bad("뒤 페이지 폭 절이 아무것도 보지 않았다");
const widthDetected = widthResults.filter((r) => r.isShiftDetected).length;

// ── 닫히는 동안 또 누르기 — 다섯 종 전부 (spec Popup.md §6-2 · §10)
//
// 닫히는 200ms 동안 버튼이 살아 있어, 확인 버튼을 빠르게 두 번 누르면 `onConfirm` 이 두 번
// 실행됐다. 데모는 실행 수를 세지 않으므로 누름이 버튼에 닿은 수를 DOM 에서 센다.
// 둘째 누름 때 패널이 이미 없었으면 못 잰 것이라 실패다. 수(`press=`)가 0 이면 실패.
// `--selftest` 는 첫 누름이 React 에 닿지 않게 막아 팝업을 열어 둔 채 두 번 누른다 — 전부 실패해야 한다.
console.log("\n■ 닫히는 동안 또 누르기 (다섯 종)");
const pressFailuresBefore = failures.length;
const PRESS_GAP_MS = 90;
/** 겹친 둘을 아래부터 닫을 때의 사이 — 퇴장 200ms 보다 짧으면 위가 닫히는 도중에, 길면 위가 열린 채로 아래가 사라진다 */
// 짧은 쪽은 「위를 닫을 때 아래가 있었나」를 묻지 않는다 — 컴퓨터가 바빠 타이머가 퇴장보다 늦으면 킷이 맞아도 없다
const LOWER_FIRST_CASES = [
  {
    label: "위가 닫히는 중에 아래가 사라짐",
    gapMs: 120,
    isLowerGoneRequired: false,
  },
  {
    label: "위가 열린 채로 아래가 사라짐",
    gapMs: 500,
    isLowerGoneRequired: true,
  },
];
const PRESS_METHODS = ["마우스", "Enter", "터치"];
const pressResult = (passed, message) => {
  pressChecks += 1;
  if (passed) ok(message);
  else bad(message);
};

/** 버튼을 두 번 누르고, 버튼에 닿은 수와 누를 때마다의 패널 수, 닫힌 뒤 포커스를 돌려준다 */
const pressTwice = async (p, [, url, opener, closer], method) => {
  await p.goto(`${BASE}${url}`, { waitUntil: "networkidle" });
  const openButton = p.getByRole("button", { name: opener }).first();
  // 열고 나면 배경이 inert 라 역할로 못 찾는다 — 먼저 잡아 둔다
  await openButton.evaluate((el) => {
    window.__opener = el;
  });
  await openButton.click();
  await p.waitForTimeout(500);
  const button = p
    .locator(".nui-popup__panel")
    .getByRole("button", { name: closer })
    .first();
  await button.evaluate((el, keepOpen) => {
    window.__clicks = 0;
    window.__panelsAtPress = [];
    el.addEventListener("click", (event) => {
      window.__clicks += 1;
      if (keepOpen) event.stopPropagation();
    });
    // 누름이 어디에 닿든 그 순간의 패널 수를 적는다
    for (const type of ["pointerdown", "keydown"]) {
      window.addEventListener(
        type,
        () =>
          window.__panelsAtPress.push(
            document.querySelectorAll(".nui-popup__panel").length,
          ),
        true,
      );
    }
  }, SELFTEST);
  const box = await button.boundingBox();
  const centerX = box.x + box.width / 2;
  const centerY = box.y + box.height / 2;
  const press = new Map([
    ["마우스", () => p.mouse.click(centerX, centerY)],
    ["Enter", () => p.keyboard.press("Enter")],
    // 합성 이벤트가 아니라 브라우저가 처리하는 실제 터치 입력이다
    ["터치", () => p.touchscreen.tap(centerX, centerY)],
  ]).get(method);
  if (method === "Enter") await button.focus();
  await press();
  await p.waitForTimeout(PRESS_GAP_MS);
  await press();
  await p.waitForTimeout(700);
  return p.evaluate(() => ({
    clicks: window.__clicks,
    panelsAtPress: window.__panelsAtPress,
    panelsAfter: document.querySelectorAll(".nui-popup__panel").length,
    isFocusOnOpener: document.activeElement === window.__opener,
  }));
};

/** 한 모션 설정에서 다섯 종 × 세 방법을 잰다. 두 설정을 함께 돌리므로 출력은 모아서 한다 */
const measurePresses = async (reducedMotion) => {
  const context = await browser.newContext({
    reducedMotion,
    hasTouch: true,
    viewport: { width: 1280, height: 900 },
  });
  const p = await context.newPage();
  const results = [];
  for (const popup of POPUPS) {
    for (const method of PRESS_METHODS) {
      const measured = await pressTwice(p, popup, method);
      const motionLabel = reducedMotion === "reduce" ? " · 모션 감소" : "";
      results.push({
        name: `${popup[0]} · ${method}${motionLabel}`,
        ...measured,
      });
    }
  }
  await context.close();
  return results;
};

const pressResults = await Promise.all(
  ["no-preference", "reduce"].map(measurePresses),
);
for (const result of pressResults.flat()) {
  const { name, clicks, panelsAtPress, panelsAfter, isFocusOnOpener } = result;
  if (panelsAtPress.length !== 2 || panelsAtPress[1] === 0) {
    pressResult(
      false,
      `${name}: 닫히는 동안 두 번째로 누르지 못했다 (누를 때 패널 ${panelsAtPress.join(" → ")}) — 못 쟀다`,
    );
    continue;
  }
  pressResult(
    clicks === 1,
    `${name}: 이어서 두 번 눌러 버튼에 닿은 수 ${clicks} (기대 1)`,
  );
  pressResult(
    panelsAfter === 0 && isFocusOnOpener,
    `${name}: 닫힌 뒤 포커스가 연 버튼에 ${isFocusOnOpener ? "있다" : "없다"} · 남은 패널 ${panelsAfter}`,
  );
}

// 겹침 — 위 팝업이 닫히는 동안 그 자리를 또 눌러도 아래 팝업이 닫히지 않는다
if (!SELFTEST) {
  await page.goto(`${BASE}/components/layer-popup`, {
    waitUntil: "networkidle",
  });
  await page.getByRole("button", { name: "겹쳐 열기" }).click();
  await wait(500);
  await page.getByRole("button", { name: "주소 찾기" }).click();
  await wait(500);
  const upperButton = await page
    .getByRole("button", { name: "선택", exact: true })
    .boundingBox();
  const pressUpper = () =>
    page.mouse.click(
      upperButton.x + upperButton.width / 2,
      upperButton.y + upperButton.height / 2,
    );
  await pressUpper();
  await wait(PRESS_GAP_MS);
  const panelsWhileClosing = await panels();
  await pressUpper();
  await wait(700);
  const panelsAfter = await panels();
  pressResult(
    panelsWhileClosing === 2 && panelsAfter === 1,
    `겹침: 위 팝업 자리를 또 눌러도 아래 팝업은 남는다 (닫히는 중 ${panelsWhileClosing} → 뒤 ${panelsAfter} · 기대 2 → 1)`,
  );
}
// 겹침 — 아래 팝업은 위가 사라진 뒤에야 포커스를 받고, ESC 와 Tab 가두기는 위가 닫히기 시작할 때 바로 되찾는다.
// 아래 패널 맨 앞에 시험용 버튼을 넣어 「첫 요소」와 「위를 연 버튼」을 가른다
if (!SELFTEST) {
  /** 둘을 겹쳐 열고 위 팝업의 「선택」에 포커스를 둔다 */
  const openStacked = async () => {
    await page.goto(`${BASE}/components/layer-popup`, {
      waitUntil: "networkidle",
    });
    await page.getByRole("button", { name: "겹쳐 열기" }).click();
    await wait(500);
    const opener = page.getByRole("button", { name: "주소 찾기" });
    // 위가 열리면 역할로 못 찾을 수 있어 먼저 잡아 둔다
    await opener.evaluate((el) => {
      const lowerPanel = el.closest(".nui-popup__panel");
      const probe = document.createElement("button");
      probe.type = "button";
      probe.textContent = "첫 요소 탐침";
      window.__probeClicks = 0;
      probe.addEventListener("click", () => {
        window.__probeClicks += 1;
      });
      lowerPanel.prepend(probe);
      window.__lowerPanel = lowerPanel;
      window.__lowerOpener = el;
    });
    await opener.click();
    await wait(500);
    const upperButton = page.getByRole("button", { name: "선택", exact: true });
    await upperButton.focus();
    return upperButton;
  };
  const readStack = () =>
    page.evaluate(() => {
      const openPanels = [...document.querySelectorAll(".nui-popup__panel")];
      const focused = document.activeElement;
      return {
        panelCount: openPanels.length,
        probeClicks: window.__probeClicks,
        isFocusOnOpener: focused === window.__lowerOpener,
        isFocusInLower: window.__lowerPanel.contains(focused),
        isFocusInTop: openPanels.at(-1)?.contains(focused) ?? false,
        focusedText: focused?.textContent?.trim().slice(0, 20),
      };
    });

  await openStacked();
  await page.keyboard.press("Enter");
  await wait(PRESS_GAP_MS);
  const panelsAtSecondEnter = await panels();
  await page.keyboard.press("Enter");
  await wait(700);
  const afterEnters = await readStack();
  pressResult(
    panelsAtSecondEnter === 2 &&
      afterEnters.probeClicks === 0 &&
      afterEnters.panelCount === 1 &&
      afterEnters.isFocusOnOpener,
    `겹침 · Enter 두 번: 아래 팝업의 첫 요소가 눌린 수 ${afterEnters.probeClicks} (기대 0) · 패널 ${panelsAtSecondEnter} → ${afterEnters.panelCount} (기대 2 → 1) · 포커스가 위를 연 버튼에 ${afterEnters.isFocusOnOpener ? "있다" : `없다(「${afterEnters.focusedText}」)`}`,
  );

  await openStacked();
  await page.keyboard.press("Enter");
  const panelsAtEscape = await panels();
  await page.keyboard.press("Escape");
  await wait(700);
  const panelsAfterEscape = await panels();
  const isFocusOnPageOpener = await page
    .getByRole("button", { name: "겹쳐 열기" })
    .evaluate((el) => document.activeElement === el);
  pressResult(
    panelsAtEscape === 2 && panelsAfterEscape === 0 && isFocusOnPageOpener,
    `겹침 · 위가 닫히는 중 Esc: 아래 팝업도 닫힌다 (패널 ${panelsAtEscape} → ${panelsAfterEscape} · 기대 2 → 0) · 포커스가 「겹쳐 열기」에 ${isFocusOnPageOpener ? "있다" : "없다"}`,
  );

  await openStacked();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Tab");
  const afterTab = await readStack();
  pressResult(
    afterTab.panelCount === 2 && afterTab.isFocusInLower,
    `겹침 · 위가 닫히는 중 Tab: 포커스가 아래 팝업 안에 ${afterTab.isFocusInLower ? "있다" : "없다"} (그때 패널 ${afterTab.panelCount} · 기대 2)`,
  );

  // 확인 창의 `onConfirm` 이 알림 창을 이어서 여는 꼴 — 위가 닫히면서 새 팝업이 열린다
  const chainButton = await openStacked();
  await chainButton.evaluate((el) => {
    el.addEventListener("click", () => window.__lowerOpener.click(), {
      once: true,
    });
  });
  await page.keyboard.press("Enter");
  await wait(700);
  const afterChain = await readStack();
  pressResult(
    afterChain.panelCount === 2 && afterChain.isFocusInTop,
    `겹침 · 이어 열기: 포커스가 새로 열린 팝업 안에 ${afterChain.isFocusInTop ? "있다" : `없다(「${afterChain.focusedText}」)`} · 패널 ${afterChain.panelCount} (기대 2)`,
  );
  await page.keyboard.press("Escape");
  await wait(700);
  const afterChainClose = await readStack();
  pressResult(
    afterChainClose.panelCount === 1 && afterChainClose.isFocusOnOpener,
    `겹침 · 이어 연 팝업을 닫으면: 포커스가 위를 연 버튼에 ${afterChainClose.isFocusOnOpener ? "있다" : `없다(「${afterChainClose.focusedText}」)`} · 패널 ${afterChainClose.panelCount} (기대 1)`,
  );

  // 아래가 먼저 사라지는 차례 — 아래를 연 버튼은 그때 위 팝업 때문에 `inert` 라 포커스를 못 받는다. 위가 사라질 때
  // 그 버튼에 다시 시도해야 한다. 위가 열린 동안 아래는 마우스로 못 누르므로 스크립트로 이 차례를 만든다.
  // 위가 열린 채로 아래가 다 사라지면 그때 포커스가 위 팝업 안에 있다 — 거기서 되돌리기를 끝내 버리면 잊는다
  for (const { label, gapMs, isLowerGoneRequired } of LOWER_FIRST_CASES) {
    await openStacked();
    const wasLowerGone = await page.evaluate(async (waitMs) => {
      const lowerPanel = window.__lowerPanel;
      const upperPanel = [...document.querySelectorAll(".nui-popup__panel")].at(
        -1,
      );
      window.__removedOrder = [];
      new MutationObserver((records) => {
        for (const node of records.flatMap((r) => [...r.removedNodes])) {
          if (node.contains(lowerPanel)) window.__removedOrder.push("아래");
          if (node.contains(upperPanel)) window.__removedOrder.push("위");
        }
      }).observe(document.body, { childList: true, subtree: true });
      lowerPanel.querySelector(".nui-popup__close").click();
      await new Promise((resolve) => setTimeout(resolve, waitMs));
      const isGone = !lowerPanel.isConnected;
      upperPanel.querySelector(".nui-popup__close").click();
      return isGone;
    }, gapMs);
    await wait(700);
    const afterLowerFirst = await page.evaluate(() => {
      const focused = document.activeElement;
      return {
        removedOrder: window.__removedOrder.join(" → "),
        panelCount: document.querySelectorAll(".nui-popup__panel").length,
        focusedText:
          focused === document.body
            ? "body"
            : focused?.textContent?.trim().slice(0, 20),
      };
    });
    const isFocusOnFirstOpener = afterLowerFirst.focusedText === "겹쳐 열기";
    pressResult(
      (wasLowerGone || !isLowerGoneRequired) &&
        afterLowerFirst.removedOrder === "아래 → 위" &&
        afterLowerFirst.panelCount === 0 &&
        isFocusOnFirstOpener,
      `겹침 · 아래를 먼저 닫으면 · ${label}(${gapMs}ms): 위를 닫을 때 아래가 ${wasLowerGone ? "없었다" : "있었다"} (${isLowerGoneRequired ? "기대 없었다" : "참고"}) · 사라진 차례 ${afterLowerFirst.removedOrder || "없음"} (기대 아래 → 위) · 남은 패널 ${afterLowerFirst.panelCount} (기대 0) · 포커스가 「겹쳐 열기」에 ${isFocusOnFirstOpener ? "있다" : `없다(「${afterLowerFirst.focusedText}」)`}`,
    );
  }
}
// 페이지에서 연 확인 창이 이어 열기 — `onConfirm` 에서 알림을 열면, 알림을 연 버튼(확인 창의 「삭제」)이 확인 창과
// 함께 지워진다. 그래도 알림을 닫으면 확인 창을 연 페이지의 버튼으로 돌아가야 한다.
// 데모에 이어 여는 확인 창이 없어, 확인 창의 버튼이 눌릴 때 페이지의 버튼을 스크립트로 누른다
if (!SELFTEST) {
  for (const { label, delayMs } of [
    { label: "바로", delayMs: 0 },
    { label: "50ms 뒤", delayMs: 50 },
  ]) {
    await page.goto(`${BASE}/components/confirm`, { waitUntil: "networkidle" });
    // 열고 나면 뒤 페이지가 inert 라 역할로 못 찾을 수 있다 — 먼저 잡아 둔다
    const pageOpener = await page
      .getByRole("button", { name: "삭제", exact: true })
      .elementHandle();
    const nextOpener = await page
      .getByRole("button", { name: "발송", exact: true })
      .elementHandle();

    await pageOpener.click();
    await wait(500);
    const confirmButton = page
      .locator(".nui-popup__panel")
      .getByRole("button", { name: "삭제", exact: true });
    await confirmButton.evaluate(
      (el, { nextButton, openDelayMs }) => {
        window.__firstPanel = el.closest(".nui-popup__panel");
        const openNext = () => nextButton.click();
        el.addEventListener(
          "click",
          () => {
            if (openDelayMs === 0) openNext();
            else setTimeout(openNext, openDelayMs);
          },
          { once: true },
        );
      },
      { nextButton: nextOpener, openDelayMs: delayMs },
    );
    await confirmButton.focus();
    await page.keyboard.press("Enter");
    await wait(700);
    const afterChain = await page.evaluate(() => {
      const openPanels = [...document.querySelectorAll(".nui-popup__panel")];
      const newPanel = openPanels.find(
        (panel) => panel !== window.__firstPanel,
      );
      return {
        panelCount: openPanels.length,
        isFocusInNew: newPanel?.contains(document.activeElement) ?? false,
      };
    });

    await page.keyboard.press("Enter");
    await wait(700);
    const panelsAfterClose = await panels();
    const isFocusOnPageOpener = await pageOpener.evaluate(
      (el) => document.activeElement === el,
    );
    const focusedTag = await page.evaluate(
      () => document.activeElement?.tagName.toLowerCase() ?? "null",
    );
    pressResult(
      afterChain.panelCount === 1 &&
        afterChain.isFocusInNew &&
        panelsAfterClose === 0 &&
        isFocusOnPageOpener,
      `페이지에서 연 확인 창이 이어 열기 · ${label}: 포커스가 새 팝업 안에 ${afterChain.isFocusInNew ? "있었다" : "없었다"} (기대 있었다) · 패널 ${afterChain.panelCount} → ${panelsAfterClose} (기대 1 → 0) · 닫은 뒤 포커스가 처음 누른 「삭제」에 ${isFocusOnPageOpener ? "있다" : `없다(${focusedTag})`}`,
    );
  }
}
// 이어 연 팝업 위에 하나를 더 열었다 닫기 — 처음 연 버튼을 변수 하나로만 기억하면, 맨 위를 닫는 첫 Esc 에서
// 그 값을 써 버리거나 지워 둘째 Esc 뒤에 돌아갈 곳을 잊는다
if (!SELFTEST) {
  await page.goto(`${BASE}/components/layer-popup`, {
    waitUntil: "networkidle",
  });
  // 열고 나면 뒤 페이지가 inert 라 역할로 못 찾을 수 있다 — 먼저 잡아 둔다
  const pageOpener = await page
    .getByRole("button", { name: "프로필 수정" })
    .elementHandle();
  const stackOpener = await page
    .getByRole("button", { name: "겹쳐 열기" })
    .elementHandle();

  await pageOpener.click();
  await wait(500);
  const saveButton = page
    .locator(".nui-popup__panel")
    .getByRole("button", { name: "저장", exact: true });
  await saveButton.evaluate((el, nextButton) => {
    el.addEventListener("click", () => nextButton.click(), { once: true });
  }, stackOpener);
  await saveButton.focus();
  await page.keyboard.press("Enter");
  await wait(700);
  const panelsAfterChain = await panels();

  const upperOpener = await page
    .locator(".nui-popup__panel")
    .getByRole("button", { name: "주소 찾기" })
    .elementHandle();
  await upperOpener.click();
  await wait(500);
  const panelsWhileStacked = await panels();

  await page.keyboard.press("Escape");
  await wait(700);
  const panelsAfterFirstEscape = await panels();
  const isFocusOnUpperOpener = await upperOpener.evaluate(
    (el) => document.activeElement === el,
  );

  await page.keyboard.press("Escape");
  await wait(700);
  const panelsAfterSecondEscape = await panels();
  const isFocusOnPageOpener = await pageOpener.evaluate(
    (el) => document.activeElement === el,
  );
  const focusedTag = await page.evaluate(
    () => document.activeElement?.tagName.toLowerCase() ?? "null",
  );
  pressResult(
    panelsAfterChain === 1 &&
      panelsWhileStacked === 2 &&
      panelsAfterFirstEscape === 1 &&
      isFocusOnUpperOpener &&
      panelsAfterSecondEscape === 0 &&
      isFocusOnPageOpener,
    `이어 연 팝업 위에 하나 더 열고 Esc 두 번: 패널 ${panelsAfterChain} → ${panelsWhileStacked} → ${panelsAfterFirstEscape} → ${panelsAfterSecondEscape} (기대 1 → 2 → 1 → 0) · 첫 Esc 뒤 포커스가 「주소 찾기」에 ${isFocusOnUpperOpener ? "있었다" : "없었다"} (기대 있었다) · 둘째 뒤 처음 누른 「프로필 수정」에 ${isFocusOnPageOpener ? "있다" : `없다(${focusedTag})`}`,
  );
}
// 앞서 포커스를 못 돌려준 버튼을 기억해 두면, 나중 팝업이 닫힐 때 누르지 않은 그 버튼으로 포커스가 간다
if (!SELFTEST) {
  await page.goto(`${BASE}/components/layer-popup`, {
    waitUntil: "networkidle",
  });
  // 열고 나면 뒤 페이지가 inert 라 역할로 못 찾을 수 있다 — 먼저 잡아 둔다
  const earlierOpener = await page
    .getByRole("button", { name: "겹쳐 열기" })
    .elementHandle();
  const removedOpener = await page
    .getByRole("button", { name: "프로필 수정" })
    .elementHandle();

  await earlierOpener.click();
  await wait(500);
  const panelsWhileEarlierOpen = await panels();
  await earlierOpener.evaluate((el) => {
    el.disabled = true;
  });
  await page.keyboard.press("Escape");
  await wait(700);
  const panelsAfterEarlier = await panels();
  const isFocusOnBody = await page.evaluate(
    () => document.activeElement === document.body,
  );
  await earlierOpener.evaluate((el) => {
    el.disabled = false;
  });

  await removedOpener.click();
  await wait(500);
  const panelsWhileOpen = await panels();
  await removedOpener.evaluate((el) => el.remove());
  await page.keyboard.press("Escape");
  await wait(700);
  const panelsAfter = await panels();
  const isFocusOnEarlierOpener = await earlierOpener.evaluate(
    (el) => document.activeElement === el,
  );
  pressResult(
    panelsWhileEarlierOpen === 1 &&
      panelsAfterEarlier === 0 &&
      isFocusOnBody &&
      panelsWhileOpen === 1 &&
      panelsAfter === 0 &&
      !isFocusOnEarlierOpener,
    `연 버튼이 사라진 팝업을 닫으면: 포커스가 앞서 연 버튼에 ${isFocusOnEarlierOpener ? "있다" : "없다"} (기대 없다) · 패널 ${panelsWhileEarlierOpen} → ${panelsAfterEarlier} → ${panelsWhileOpen} → ${panelsAfter} (기대 1 → 0 → 1 → 0) · 앞 팝업을 닫은 뒤 포커스가 body 에 ${isFocusOnBody ? "있었다" : "없었다"} (기대 있었다)`,
  );
}
// 누르면 닫히는 제출 버튼 — 첫 제출은 살고, 닫히는 중에 스크립트나 보조기기가 보낸 click 은 버려진다.
// 데모에 팝업 안 폼이 없어 확인 버튼에 폼을 붙여 잰다
if (!SELFTEST) {
  await page.goto(`${BASE}/components/layer-popup`, {
    waitUntil: "networkidle",
  });
  await page.getByRole("button", { name: "약관 보기" }).click();
  await wait(500);
  const submitButton = page.getByRole("button", { name: "동의합니다" });
  await submitButton.evaluate((el) => {
    const form = document.createElement("form");
    form.id = "nui-press-probe";
    el.closest(".nui-popup__panel").append(form);
    el.type = "submit";
    el.setAttribute("form", form.id);
    window.__submits = 0;
    window.__clicks = 0;
    window.__closingButton = el;
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      window.__submits += 1;
    });
    el.addEventListener("click", () => {
      window.__clicks += 1;
    });
  });
  await submitButton.click();
  await wait(PRESS_GAP_MS);
  const measured = await page.evaluate(() => {
    const isStillClosing = window.__closingButton.isConnected;
    window.__closingButton.click();
    return {
      isStillClosing,
      submits: window.__submits,
      clicks: window.__clicks,
    };
  });
  pressResult(
    measured.isStillClosing && measured.submits === 1,
    `누르면 닫히는 제출 버튼: 제출 ${measured.submits}번 (기대 1)`,
  );
  pressResult(
    measured.isStillClosing && measured.clicks === 1,
    `닫히는 중의 element.click(): 버튼에 닿은 수 ${measured.clicks} (기대 1)`,
  );
  await wait(700);
}
// 닫기를 요청한 바로 뒤의 스크립트 click — 소비자의 `queueMicrotask(() => button.click())` 은 다음 태스크보다
// 먼저 돈다. React 가 닫기를 처리한 뒤에 돌도록 window 의 리스너에서 부른다
if (!SELFTEST) {
  await page.goto(`${BASE}/components/layer-popup`, {
    waitUntil: "networkidle",
  });
  await page.getByRole("button", { name: "약관 보기" }).click();
  await wait(500);
  const submitButton = page.getByRole("button", { name: "동의합니다" });
  await submitButton.evaluate((el) => {
    const form = document.createElement("form");
    form.id = "nui-press-probe";
    el.closest(".nui-popup__panel").append(form);
    el.type = "submit";
    el.setAttribute("form", form.id);
    window.__submits = 0;
    window.__clicks = 0;
    window.__wasConnectedInMicrotask = null;
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      window.__submits += 1;
    });
    el.addEventListener("click", () => {
      window.__clicks += 1;
    });
    window.addEventListener(
      "click",
      () =>
        queueMicrotask(() => {
          window.__wasConnectedInMicrotask = el.isConnected;
          el.click();
        }),
      { once: true },
    );
  });
  await submitButton.click();
  await wait(700);
  const measured = await page.evaluate(() => ({
    wasConnectedInMicrotask: window.__wasConnectedInMicrotask,
    submits: window.__submits,
    clicks: window.__clicks,
  }));
  pressResult(
    measured.wasConnectedInMicrotask === true &&
      measured.clicks === 1 &&
      measured.submits === 1,
    `닫기를 요청한 바로 뒤의 스크립트 click: 버튼에 닿은 수 ${measured.clicks} · 제출 ${measured.submits}번 (기대 1 · 1 · 그때 버튼이 DOM 에 있었나 ${measured.wasConnectedInMicrotask})`,
  );
}
// 닫힘이 커밋되기 전의 스크립트 click — 이어서 두 번 부르면 사이에 마이크로태스크가 못 돌아,
// store 는 닫혔는데 React 커밋은 아직인 틈이 된다. Confirm 의 `onConfirm` 이 예약한 click 이 이 틈에 온다
if (!SELFTEST) {
  await page.goto(`${BASE}/components/confirm`, { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "발송" }).first().click();
  await wait(500);
  const clicks = await page
    .locator(".nui-popup__panel")
    .getByRole("button", { name: "취소" })
    .evaluate((el) => {
      let clickCount = 0;
      el.addEventListener("click", () => {
        clickCount += 1;
      });
      el.click();
      el.click();
      return clickCount;
    });
  await wait(700);
  const panelsAfter = await panels();
  pressResult(
    clicks === 1 && panelsAfter === 0,
    `닫힘이 커밋되기 전의 스크립트 click: 버튼에 닿은 수 ${clicks} (기대 1) · 남은 패널 ${panelsAfter}`,
  );
}
// 라벨이 전하는 click 은 산다 — 라벨을 누르며 닫아도, 브라우저가 이어서 체크박스에 보내는 click 은 버리지 않는다
if (!SELFTEST) {
  await page.goto(`${BASE}/components/layer-popup`, {
    waitUntil: "networkidle",
  });
  await page.getByRole("button", { name: "약관 보기" }).click();
  await wait(500);
  await page.getByRole("button", { name: "동의합니다" }).evaluate((el) => {
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.id = "nui-label-probe";
    const label = document.createElement("label");
    label.htmlFor = checkbox.id;
    label.textContent = "라벨 탐침";
    el.closest(".nui-popup__panel").append(checkbox, label);
    window.__changes = 0;
    window.__wasClosingAtChange = null;
    label.addEventListener("click", () => el.click());
    checkbox.addEventListener("change", () => {
      window.__changes += 1;
      window.__wasClosingAtChange = checkbox.closest(
        ".nui-popup__positioner",
      ).inert;
    });
  });
  await page.getByText("라벨 탐침", { exact: true }).click();
  await wait(700);
  const measured = await page.evaluate(() => ({
    changes: window.__changes,
    wasClosingAtChange: window.__wasClosingAtChange,
  }));
  const panelsAfter = await panels();
  pressResult(
    measured.changes === 1 &&
      measured.wasClosingAtChange === true &&
      panelsAfter === 0,
    `라벨을 누르며 닫아도 체크박스가 바뀐다: change ${measured.changes}번 (기대 1 · 그때 닫히는 중이었나 ${measured.wasClosingAtChange} · 남은 패널 ${panelsAfter})`,
  );
}
// 닫기 시작하면 포커스가 다음 화면 갱신 전에 떠난다 — `inert` 만으로는 한 프레임 남아 Enter 가 샌다.
// `--selftest` 는 `blur()` 를 빈 함수로 바꿔, 포커스가 남은 것을 잡는지 본다
await page.goto(`${BASE}/components/layer-popup`, {
  waitUntil: "networkidle",
});
await page.getByRole("button", { name: "약관 보기" }).click();
await wait(500);
const isFocusLeftInside = await page
  .getByRole("button", { name: "동의합니다" })
  .evaluate(async (el, isBlurDisabled) => {
    if (isBlurDisabled) HTMLElement.prototype.blur = () => {};
    const panel = el.closest(".nui-popup__panel");
    el.focus();
    el.click();
    await new Promise((resolve) => setTimeout(resolve, 0));
    return panel.contains(document.activeElement);
  }, SELFTEST);
pressResult(
  !isFocusLeftInside,
  `닫기 시작한 직후 포커스가 닫히는 패널 안에 ${isFocusLeftInside ? "남아 있다" : "없다"}`,
);
await wait(700);
// 아래 낱개 항목이 늘 수를 올리므로 `pressChecks` 가 아니라 전수 반복이 본 수를 센다
const pressExpected = POPUPS.length * PRESS_METHODS.length * 2;
const pressMeasuredCount = pressResults.flat().length;
(pressMeasuredCount > 0 && pressMeasuredCount === pressExpected) ||
  bad(`또 누르기 절이 ${pressMeasuredCount}건만 봤다 (기대 ${pressExpected})`);
const pressDetected = failures.length - pressFailuresBefore;

// ── 주소가 바뀐 채 닫기 (2026-09-17 · spec LayerPopup.md §6 「스크롤 잠금과 주소」 · §10)
//
// 팝업 안 링크로 이동하면 잠금 해제가 **새 페이지에서** 이전 위치로 되돌렸다 — 문서 사이트 모바일
// 목차에서 3000 내린 페이지의 링크를 누르면 새 페이지가 3000 에서 열렸다. 지금은 pathname 이
// 다르면 되돌리지 않고, search · hash 만 바뀌면 되돌린다(필터 시트의 `?color=` 가 맨 위로 튀지 않게).
// 라우터를 거치지 않는 경로(`history.pushState`)와 실제 목차 링크 둘 다 잰다. 수(`route=`)가 0 이면 실패.
// `--selftest` 는 pathname 을 **바꾸지 않은 채** 「되돌리지 않는다」를 기대해 실패가 나는지 본다.
console.log("\n■ 주소가 바뀐 채 닫기");
const routeFailuresBefore = failures.length;
const routeOk = (m) => {
  routeChecks += 1;
  ok(m);
};
const routeBad = (m) => {
  routeChecks += 1;
  bad(m);
};
const LOCK_Y = 600;
/** 스크롤을 내리고 팝업을 연 뒤 주소를 바꾸고 Esc 로 닫아 scrollY 를 돌려준다 */
const closeAfterUrlChange = async (nextUrl) => {
  await page.goto(`${BASE}/components/layer-popup`, {
    waitUntil: "networkidle",
  });
  await page.evaluate((y) => window.scrollTo(0, y), LOCK_Y);
  await wait(150);
  // ⚠️ 측정 조건을 **측정하는 페이지에서** 확인한다 (2026-09-17 리뷰). 잠금 중에는 body 가 고정돼
  //    scrollY 가 늘 0 이라, 600 까지 못 내렸거나 · 팝업이 안 열렸거나 · 안 닫혔으면 「되돌리지 않는다」
  //    기대가 조용히 통과한다. 셋 다 직접 보고 아니면 그 측정을 실패로 둔다(null)
  const startY = await page.evaluate(() => Math.round(window.scrollY));
  if (Math.abs(startY - LOCK_Y) > 2) {
    routeBad(
      `layer-popup 을 ${LOCK_Y} 까지 못 내렸다 (${startY}) — 페이지가 짧아졌다. 측정 조건이 늙었다`,
    );
    return null;
  }
  // locator.click 은 버튼을 화면 안으로 스크롤한다 — 잠그기 전 위치가 바뀌므로 DOM 으로 누른다
  await page.evaluate(() =>
    [...document.querySelectorAll("button")]
      .find((b) => b.textContent?.trim() === "약관 보기")
      ?.click(),
  );
  await wait(500);
  if (!(await isLocked())) {
    routeBad(
      "「약관 보기」로 팝업이 열리지 않았다(잠금 없음) — 버튼 이름이 늙었다",
    );
    return null;
  }
  if (nextUrl) {
    await page.evaluate((u) => history.pushState(null, "", u), nextUrl);
  }
  await page.keyboard.press("Escape");
  await wait(700);
  if (await isLocked()) {
    routeBad(
      "Esc 로 팝업이 닫히지 않았다(잠금이 남음) — 닫힌 뒤의 위치를 잴 수 없다",
    );
    return null;
  }
  return page.evaluate(() => Math.round(window.scrollY));
};
{
  // 1) pathname 이 바뀌면 되돌리지 않는다 — selftest 는 바꾸지 않은 채 같은 기대로 잰다
  const y1 = await closeAfterUrlChange(
    SELFTEST ? null : "/components/__nui-route-probe",
  );
  // null 이면 closeAfterUrlChange 가 측정 조건 실패를 이미 적었다
  if (y1 !== null) {
    y1 < 50
      ? routeOk(
          `pathname 이 바뀐 채 닫으면 이전 위치(${LOCK_Y})로 되돌리지 않는다 (scrollY ${y1})`,
        )
      : routeBad(
          `pathname 이 바뀌었는데 scrollY ${y1} 로 되돌렸다 — 새 페이지가 이전 위치로 튄다`,
        );
  }
  // 2) search 만 바뀌면 되돌린다
  const y2 = await closeAfterUrlChange("/components/layer-popup?probe=1");
  if (y2 !== null) {
    Math.abs(y2 - LOCK_Y) < 5
      ? routeOk(`search 만 바뀌면 되돌린다 (scrollY ${y2})`)
      : routeBad(
          `search 만 바뀌었는데 ${y2} — 기대 ${LOCK_Y} (주소와 동기화되는 팝업이 맨 위로 튄다)`,
        );
  }
  // 3) hash 만 바뀌면 되돌린다
  const y3 = await closeAfterUrlChange("/components/layer-popup#probe");
  if (y3 !== null) {
    Math.abs(y3 - LOCK_Y) < 5
      ? routeOk(`hash 만 바뀌면 되돌린다 (scrollY ${y3})`)
      : routeBad(`hash 만 바뀌었는데 ${y3} — 기대 ${LOCK_Y}`);
  }
  // 4) 실제 경로 — 문서 사이트 모바일 목차(FullPopup) 링크로 이동
  if (!SELFTEST) {
    const mobileCtx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
    });
    const m = await mobileCtx.newPage();
    await m.goto(`${BASE}/components/select`, { waitUntil: "networkidle" });
    await m.evaluate(() => window.scrollTo(0, 3000));
    await m.waitForTimeout(200);
    const startY = await m.evaluate(() => Math.round(window.scrollY));
    await m.getByRole("button", { name: "문서 목차 열기" }).click();
    await m.waitForTimeout(500);
    await m
      .locator('a[href="/components/button"] >> visible=true')
      .first()
      .click();
    await m.waitForURL("**/components/button");
    await m.waitForTimeout(900);
    const y4 = await m.evaluate(() => Math.round(window.scrollY));
    startY < 1000
      ? routeBad(
          `목차 절: select 페이지를 ${startY} 까지만 내렸다 — 측정 조건이 늙었다`,
        )
      : y4 < 50
        ? routeOk(
            `모바일 목차 링크로 이동하면 새 페이지가 맨 위다 (${startY} → ${y4})`,
          )
        : routeBad(
            `모바일 목차 링크로 이동했는데 새 페이지가 scrollY ${y4} — 이전 위치(${startY})로 튀었다`,
          );
    await mobileCtx.close();
  }
}
routeChecks > 0 || bad("주소 절이 아무것도 보지 않았다");
const routeDetected = failures.length - routeFailuresBefore;

// ── BottomSheet 끌어서 닫기 (G1 · 2026-09-15 · spec Popup.md §6-7 · §10)
//
// 정적 검사가 전부 통과하고 브라우저에서만 드러나는 것 — 시트의 `transform` 문자열과
// 드래그의 `y` 가 겨뤄 안 따라오는 것 · 속도 문턱을 px/ms 로 적어 살짝만 움직여도 닫히는 것 ·
// 패널 전체가 리스너라 본문 스크롤이 죽는 것 · 손잡이·헤더의 pointerdown 이 닫기 버튼 탭을
// 삼키는 것. 절 안의 수(`sheet=`)가 0 이면 실패다 (scripts.md §2).
console.log("\n■ BottomSheet 끌어서 닫기");
const sheetOk = (m) => {
  sheetChecks += 1;
  ok(m);
};
const sheetBad = (m) => {
  sheetChecks += 1;
  bad(m);
};

const SHEET_URL = `${BASE}/components/bottom-sheet`;
const HANDLE = ".nui-popup__handle";
const PANEL = ".nui-popup__panel";
const BODY = ".nui-popup__body";

/** 패널의 세로 이동량(px). transform 이 `none` 이면 0 */
const panelY = (p) =>
  p.evaluate((sel) => {
    const el = document.querySelector(sel);
    if (!el) return null;
    return new DOMMatrixReadOnly(getComputedStyle(el).transform).m42;
  }, PANEL);
const near = (v, target, tol = 1) => v != null && Math.abs(v - target) <= tol;

const RELEASE_FRAME_COUNT = 6;
/**
 * 놓는 순간부터 프레임마다 패널의 세로 이동량을 적는 기록기를 건다. 놓기 바로 전(`dragDown` 의 `during`)에 부른다.
 * 프레임 안에서 `setTimeout` 으로 한 번 미뤄, 그 프레임에 도는 framer 콜백이 다 끝난 뒤의 값을 읽는다.
 */
const armReleaseRecorder = (p) =>
  p.evaluate(
    ({ sel, frameCount }) => {
      window.__releaseFrames = new Promise((resolve) => {
        const frames = [];
        const readFrame = () => {
          const el = document.querySelector(sel);
          frames.push(
            el
              ? new DOMMatrixReadOnly(getComputedStyle(el).transform).m42
              : null,
          );
          if (frames.length < frameCount) scheduleFrame();
          else resolve(frames);
        };
        const scheduleFrame = () =>
          requestAnimationFrame(() => setTimeout(readFrame, 0));
        window.addEventListener("pointerup", scheduleFrame, {
          once: true,
          capture: true,
        });
      });
    },
    { sel: PANEL, frameCount: RELEASE_FRAME_COUNT },
  );
/** 기록기가 모은 값(px). 패널이 없던 프레임은 null */
const readReleaseFrames = (p) => p.evaluate(() => window.__releaseFrames);
const formatFrames = (frames) =>
  frames.map((y) => (y === null ? "null" : Math.round(y))).join(" ");
/** 되올라갔는지 견주려면 그려진 프레임이 이만큼은 있어야 한다 */
const MIN_DRAWN_FRAMES = 2;
const getDrawnFrames = (frames) => frames.filter((y) => y !== null);

/**
 * 끌어서 닫는 동안 패널이 되올라가지 않는지 본다. 닫히는 것만 보면 원점으로 끌려가며 사라져도 통과한다.
 * 가장 내려간 자리보다 1px 넘게 위로 간 프레임이 있으면 실패다. 처음부터 안 끌렸거나 그려진 프레임이
 * 둘이 안 되면 잰 것이 없으니 그것도 실패다.
 */
const checkNoPullback = (label, frames) => {
  const drawnFrames = getDrawnFrames(frames);
  let lowestY = Number.NEGATIVE_INFINITY;
  let pullback = 0;
  for (const y of drawnFrames) {
    lowestY = Math.max(lowestY, y);
    pullback = Math.max(pullback, lowestY - y);
  }
  if (drawnFrames.length < MIN_DRAWN_FRAMES || drawnFrames[0] <= 10) {
    sheetBad(
      `${label}: 끌어 내린 패널을 못 쟀다 (프레임 ${formatFrames(frames)})`,
    );
    return;
  }
  pullback <= 1
    ? sheetOk(
        `${label}: 닫히는 동안 되올라가지 않는다 (프레임 ${formatFrames(frames)})`,
      )
    : sheetBad(
        `${label}: 닫히는 동안 원점 쪽으로 ${Math.round(pullback)}px 끌려갔다 (프레임 ${formatFrames(frames)})`,
      );
};

const SHEET_OPENER = SELFTEST ? "정렬 바꾸기" : "끌어서 닫는 시트 열기";
const openDragSheet = async (p) => {
  // 앞 검사가 못 닫고 남긴 시트(자기 시험의 반례)가 있으면 Esc 로 치운다 — 열린 채면 오프너가 dim 뒤다
  if ((await p.locator(PANEL).count()) > 0) {
    await p.keyboard.press("Escape");
    await p.waitForTimeout(600);
  }
  await p.getByRole("button", { name: SHEET_OPENER }).first().click();
  await p.locator(PANEL).waitFor({ state: "visible", timeout: 3000 });
  // 등장 스프링(visualDuration 0.3)이 앉을 때까지 — 값이 움직이는 동안 재지 않는다
  await p.waitForTimeout(600);
};
const center = (box) => ({
  x: box.x + box.width / 2,
  y: box.y + box.height / 2,
});
/** 끄는 자리 — 손잡이. 없으면(자기 시험) 헤더 왼쪽에서 끈다 */
const gripOf = async (p) => {
  // `boundingBox()` 는 요소가 붙을 때까지 기다린다 — 없는 손잡이는 먼저 센다
  if ((await p.locator(HANDLE).count()) > 0) {
    return center(await p.locator(HANDLE).boundingBox());
  }
  const head = await p.locator(".nui-popup__head").boundingBox();
  return { x: head.x + 40, y: head.y + head.height / 2 };
};

/**
 * 손가락처럼 끈다. 속도는 `pxPerStep / stepMs` 로 만든다 — framer 는 마지막 100ms 의
 * 이동으로 속도를 재므로(px/s) 「천천히」는 110 px/s 아래여야 한다. 2px/30ms ≈ 67 px/s.
 * `during` 을 주면 놓기 전에 부른다 — 끄는 도중의 값을 재는 자리.
 */
const dragDown = async (p, from, distance, pxPerStep, stepMs, during) => {
  await p.mouse.move(from.x, from.y);
  await p.mouse.down();
  const steps = Math.ceil(distance / pxPerStep);
  for (let i = 1; i <= steps; i += 1) {
    await p.mouse.move(from.x, from.y + Math.min(distance, i * pxPerStep));
    await p.waitForTimeout(stepMs);
  }
  if (during) await during();
  await p.mouse.up();
};

const DRAG_CLOSE_TRIES = 3;
/**
 * 시트를 열고 천천히 끌어 놓은 뒤, `measure` 가 잰 남은 패널 수와 프레임을 돌려준다.
 * 놓은 직후 화면이 멈추면 그려진 프레임이 둘이 안 되어 못 잰다. 그때만 새로 열어 다시 끈다.
 * 안 닫혔거나 원점 근처가 찍힌 끌기는 잰 것이라 다시 하지 않는다 — 다시 하면 실패가 지워진다.
 * 세 번 모두 못 재면 마지막 값을 돌려주고 `checkNoPullback` 이 실패로 센다.
 */
const dragToClose = async (p, from, distance, measure) => {
  for (let attempt = 1; ; attempt += 1) {
    await openDragSheet(p);
    await dragDown(p, from, distance, 2, 30, () => armReleaseRecorder(p));
    const result = await measure();
    const drawnFrames = getDrawnFrames(result.frames);
    const isUnmeasured =
      result.panelCount === 0 &&
      drawnFrames.length < MIN_DRAWN_FRAMES &&
      drawnFrames.every((y) => y > 10);
    if (!isUnmeasured || attempt === DRAG_CLOSE_TRIES) return result;
    console.log(
      `  ↻ 그려진 프레임이 모자라 다시 끈다 (${attempt}/${DRAG_CLOSE_TRIES} · 프레임 ${formatFrames(result.frames)})`,
    );
  }
};

const sheetFailuresBefore = failures.length;
await page.goto(SHEET_URL, { waitUntil: "networkidle" });
await openDragSheet(page);
(await panels()) === 1 && (await page.locator(HANDLE).count()) === 1
  ? sheetOk("shouldCloseOnDrag 를 켜면 손잡이가 보인다")
  : sheetBad("손잡이가 없거나 시트가 안 열렸다");

// 끄는 면은 위쪽 44 띠 하나다 — 보이는 막대(36×4)와 다른 것이다 (spec §6-7 · §9)
// ⚠️ 띠가 없을 때(자기 시험의 반례)도 죽지 않아야 절이 끝까지 돌아 검출 수를 센다.
const hasBand = (await page.locator(HANDLE).count()) > 0;
const band = hasBand ? await page.locator(HANDLE).boundingBox() : null;
const bar = hasBand
  ? await page.evaluate((sel) => {
      const s = getComputedStyle(document.querySelector(sel), "::before");
      return {
        w: Math.round(parseFloat(s.width)) || 0,
        h: Math.round(parseFloat(s.height)) || 0,
      };
    }, HANDLE)
  : { w: 0, h: 0 };
Math.round(band?.height ?? 0) === 44
  ? sheetOk("끄는 띠가 44 다 (SEED touchArea)")
  : sheetBad(`끄는 띠가 ${Math.round(band?.height ?? 0)} — 기대 44`);
bar.w === 36 && bar.h === 4
  ? sheetOk("보이는 막대는 36×4 다 (SEED root)")
  : sheetBad(`막대가 ${bar.w}×${bar.h} — 기대 36×4`);

// 드래그를 켜면 X 가 기본으로 사라진다 (2026-09-15 · SEED 「둘 중 하나」)
(await page.locator(".nui-popup__close").count()) === 0
  ? sheetOk("드래그를 켜면 닫기 버튼이 기본으로 없다")
  : sheetBad("드래그를 켰는데 닫기 버튼이 그대로 있다");

const panelBox = await page.locator(PANEL).boundingBox();
const grip = await gripOf(page);
const height = panelBox?.height ?? 0;
height > 0
  ? sheetOk(`패널 높이 ${Math.round(height)}px`)
  : sheetBad("패널 높이 0");

// 1) 20% 를 천천히 — 제자리
await dragDown(page, grip, height * 0.2, 2, 30);
await wait(700);
(await panels()) === 1 && near(await panelY(page), 0)
  ? sheetOk("20% 만 끌고 놓으면 제자리로 돌아온다")
  : sheetBad(
      `20% 뒤 패널 ${await panels()} · y=${await panelY(page)} (기대 1 · 0)`,
    );

// 2) 본문은 스크롤하고 시트는 안 움직인다
const overflow = await page.evaluate((sel) => {
  const el = document.querySelector(sel);
  return el ? el.scrollHeight - el.clientHeight : 0;
}, BODY);
overflow > 0
  ? sheetOk(`본문이 ${Math.round(overflow)}px 넘친다 (스크롤 검사의 전제)`)
  : sheetBad("본문이 넘치지 않는다 — 데모 목록이 짧아졌나");
const bodyBox = await page.locator(BODY).boundingBox();
await dragDown(page, center(bodyBox), 200, 20, 10);
await wait(400);
near(await panelY(page), 0)
  ? sheetOk("본문을 끌어도 시트는 움직이지 않는다")
  : sheetBad(`본문을 끌자 시트가 y=${await panelY(page)} 로 움직였다`);
await page.mouse.move(center(bodyBox).x, center(bodyBox).y);
await page.mouse.wheel(0, 200);
await wait(200);
const scrolled = await page.evaluate(
  (sel) => document.querySelector(sel)?.scrollTop ?? 0,
  BODY,
);
scrolled > 0
  ? sheetOk(`본문이 스크롤된다 (scrollTop ${Math.round(scrolled)})`)
  : sheetBad("본문이 스크롤되지 않는다 — touch-action 이 본문까지 걸렸나");

// 2-b) 본문 끝에 닿아도 뒤 페이지가 안 움직인다 — `overscroll-behavior: contain`
//      선언형 팝업은 배경 잠금이 없으므로(spec §6-2) 이 한 줄이 유일한 방어다.
await page.evaluate((sel) => {
  const el = document.querySelector(sel);
  el.scrollTop = el.scrollHeight;
}, BODY);
const pageScrollBefore = await page.evaluate(() => window.scrollY);
await page.mouse.move(center(bodyBox).x, center(bodyBox).y);
await page.mouse.wheel(0, 400);
await wait(300);
(await page.evaluate(() => window.scrollY)) === pageScrollBefore
  ? sheetOk("본문 끝에서 더 밀어도 뒤 페이지가 안 움직인다")
  : sheetBad(
      `스크롤이 뒤로 샜다 — window.scrollY ${pageScrollBefore} → ${await page.evaluate(() => window.scrollY)}`,
    );

// 3) 닫기 버튼 탭이 삼켜지지 않는다 — 띠가 X 를 덮지만 X 가 `z-index: 1` 로 이긴다.
//    기본값이 꺼짐으로 바뀌었으므로 `hasCloseButton` 을 켠 케이스에서 본다.
await page.keyboard.press("Escape");
await wait(600);
await page
  .getByRole("button", { name: "닫기 버튼도 함께 열기" })
  .first()
  .click();
await page.locator(PANEL).waitFor({ state: "visible", timeout: 3000 });
await wait(600);
(await page.locator(".nui-popup__close").count()) === 1
  ? sheetOk("hasCloseButton 을 켜면 X 가 다시 나온다")
  : sheetBad("hasCloseButton 을 켰는데 X 가 없다");
await page.locator(".nui-popup__close").click();
await wait(600);
(await panels()) === 0
  ? sheetOk("띠가 덮어도 닫기 버튼이 눌린다")
  : sheetBad("닫기 버튼 탭이 띠에 삼켜졌다");

// 3-b) 막대만 끄면 띠는 남는다 — `hasDragHandle={false}`
await page.getByRole("button", { name: "막대 없는 시트 열기" }).first().click();
await page.locator(PANEL).waitFor({ state: "visible", timeout: 3000 });
await wait(600);
const noBar = await page.evaluate((sel) => {
  const el = document.querySelector(sel);
  return el ? getComputedStyle(el, "::before").content : "(띠 없음)";
}, HANDLE);
(await page.locator(HANDLE).count()) === 1 && noBar === "none"
  ? sheetOk("hasDragHandle={false} — 막대는 없고 띠는 남는다")
  : sheetBad(
      `막대 끈 시트의 띠 ${await page.locator(HANDLE).count()}개 · ::before ${noBar}`,
    );
const noBarGrip = await gripOf(page);
await dragDown(page, noBarGrip, height * 0.45, 2, 30);
await wait(800);
(await panels()) === 0
  ? sheetOk("막대가 없어도 띠를 끌면 닫힌다")
  : sheetBad("막대 없는 시트가 끌리지 않는다");

// 4) 45% 를 천천히 — 닫힌다. 놓고 800ms 뒤에 먼저 센다. 프레임을 먼저 읽으면 그만큼 늦게 세어 늦게 닫히는
//    시트가 통과한다. 프레임은 페이지 안에 남아 있어 나중에 읽어도 같다.
const dragClose = await dragToClose(page, grip, height * 0.45, async () => {
  await wait(800);
  const panelCount = await panels();
  return { panelCount, frames: await readReleaseFrames(page) };
});
dragClose.panelCount === 0
  ? sheetOk("40% 를 넘겨 놓으면 닫힌다")
  : sheetBad(`45% 를 끌어 놓았는데 패널 ${dragClose.panelCount}`);
checkNoPullback("끌어서 닫기", dragClose.frames);

// 5) 짧게 빠르게 — 닫힌다 (20px/10ms ≈ 2000 px/s > 110)
await openDragSheet(page);
(await panelY(page)) != null && near(await panelY(page), 0)
  ? sheetOk("다시 열면 0 에서 시작한다")
  : sheetBad(`다시 열자 y=${await panelY(page)} 에서 시작했다`);
await dragDown(page, grip, 80, 20, 10);
await wait(800);
(await panels()) === 0
  ? sheetOk("짧아도 빠르게 튕기면 닫힌다")
  : sheetBad(`80px 튕김 뒤 패널 ${await panels()}`);

// 6) 띠 밖(제목)은 끌리지 않는다 ★ (2026-09-15에 헤더를 끄는 면에서 뺐다 · spec §6-7)
//    예전에는 헤더 전체가 끌렸다. 제목 길이에 따라 끄는 면이 달라지고 제목을 긁을 수 없었다.
//
//    ⚠️ 제목의 **맨 위**를 잡는다. 세로 중앙을 잡던 때는 띠 경계와 3px 차이로 통과해서,
//       띠가 제목을 실제로 덮고 있던 판을 놓쳤다(2026-09-15 리뷰). 막대를 끈 시트까지
//       돌리는 이유도 같다 — 그쪽이 덜 비우므로 겹치면 먼저 겹친다.
for (const [opener, label] of [
  ["끌어서 닫는 시트 열기", "막대 있는 시트"],
  ["막대 없는 시트 열기", "막대 없는 시트"],
]) {
  if ((await page.locator(PANEL).count()) > 0) {
    await page.keyboard.press("Escape");
    await wait(600);
  }
  await page.getByRole("button", { name: opener }).first().click();
  await page.locator(PANEL).waitFor({ state: "visible", timeout: 3000 });
  await wait(600);

  const titleBox = await page.locator(".nui-popup__title").boundingBox();
  const bandBox = await page.locator(HANDLE).boundingBox();
  bandBox && titleBox && bandBox.y + bandBox.height <= titleBox.y + 1
    ? sheetOk(`${label}: 띠가 제목을 덮지 않는다`)
    : sheetBad(
        `${label}: 띠가 제목을 ${Math.round((bandBox?.y ?? 0) + (bandBox?.height ?? 0) - (titleBox?.y ?? 0))}px 덮는다`,
      );

  let titleDragY = null;
  await dragDown(
    page,
    { x: titleBox.x + 20, y: titleBox.y + 2 },
    height * 0.2,
    2,
    30,
    async () => {
      titleDragY = await panelY(page);
    },
  );
  near(titleDragY, 0)
    ? sheetOk(`${label}: 제목을 끌어도 움직이지 않는다`)
    : sheetBad(`${label}: 제목을 끌자 y=${titleDragY} 로 움직였다`);
  await wait(700);
}
// 헤더가 손가락 조작을 가로채지 않는다 — 제목을 긁을 수 있다
const headTouch = await page.evaluate(
  () =>
    getComputedStyle(document.querySelector(".nui-popup__head")).touchAction,
);
headTouch === "auto"
  ? sheetOk("헤더에 touch-action 이 걸려 있지 않다")
  : sheetBad(`헤더 touch-action 이 ${headTouch} — 제목을 긁을 수 없다`);
await page.keyboard.press("Escape");
await wait(600);

// 7) 모션 감소 — 끌리고, 놓으면 즉시 제자리
const reducedCtx = await browser.newContext({
  reducedMotion: "reduce",
  viewport: { width: 1280, height: 900 },
});
const reduced = await reducedCtx.newPage();
await reduced.goto(SHEET_URL, { waitUntil: "networkidle" });
await openDragSheet(reduced);
const rGrip = await gripOf(reduced);
let reducedDragY = null;
await dragDown(reduced, rGrip, height * 0.2, 2, 30, async () => {
  reducedDragY = await panelY(reduced);
  await armReleaseRecorder(reduced);
});
reducedDragY != null && reducedDragY > 10
  ? sheetOk(`모션 감소에서도 끌린다 (y=${Math.round(reducedDragY)})`)
  : sheetBad(`모션 감소에서 안 끌린다 (y=${reducedDragY})`);
// 시각이 아니라 프레임으로 읽는다 — 화면 없는 브라우저는 한 프레임이 40~130ms 라, 50ms 뒤에는 놓은 뒤의
// 첫 프레임도 아직 안 그려진 때가 많다. 첫 프레임은 뺀다: framer 가 `onDragEnd` 를 그 프레임 끝에 불러
// 놓은 자리가 한 번 보인다. 스프링으로 되돌아가면 둘째 프레임부터 도중의 값이 남는다.
const returnFrames = await readReleaseFrames(reduced);
returnFrames.length === RELEASE_FRAME_COUNT &&
returnFrames.slice(1).every((y) => near(y, 0))
  ? sheetOk(
      `모션 감소: 놓으면 둘째 프레임부터 제자리 (프레임 ${formatFrames(returnFrames)})`,
    )
  : sheetBad(
      `모션 감소: 놓은 뒤 둘째 프레임부터 제자리가 아니다 (프레임 ${formatFrames(returnFrames)})`,
    );

// 8) 모션 감소 · 끌어서 닫힘 — 끌어 내린 자리에서 사라진다. 되돌아감을 걸면 다음 프레임에
//    0 으로 튀었다가 사라진다(리뷰 2회차). 놓은 뒤 여섯 프레임의 이동량을 찍어 0 이 없어야 한다.
const { panelCount: closingPanelCount, frames: closingFrames } =
  await dragToClose(reduced, rGrip, height * 0.45, async () => {
    const frames = await readReleaseFrames(reduced);
    await reduced.waitForTimeout(400);
    return { panelCount: await reduced.locator(PANEL).count(), frames };
  });
const closedWithoutSnap =
  closingPanelCount === 0 && closingFrames.every((v) => v === null || v > 10);
closedWithoutSnap
  ? sheetOk(
      `모션 감소: 끌어 내린 자리에서 사라진다 (프레임 ${formatFrames(closingFrames)})`,
    )
  : sheetBad(
      `모션 감소: 닫힐 때 제자리로 튀거나 안 닫혔다 (프레임 ${formatFrames(closingFrames)} · 패널 ${closingPanelCount})`,
    );
// framer 는 놓는 순간 원점으로 되돌리는 관성을 스스로 건다. 킷이 그것을 덮지 않으면 페이드되는 동안
// 318 → 120px 로 끌려간다. 여섯 프레임 안에는 0 까지 가지 않아 위 줄은 통과한다.
checkNoPullback("모션 감소로 끌어서 닫기", closingFrames);

// 9) 모션 감소 · 끌어 닫은 뒤 **다시 열면 0 에서** ★ (2026-09-15 · 실기기에서 잡혔다)
//    `onExitComplete` 가 값만 놓고(`set`) 애니메이션을 안 멈추면, framer 가 드래그 종료에
//    스스로 건 관성이 다음 프레임에 옛 값을 다시 써 손을 뗀 자리에서 열린다. `jump` 가 멈춘다.
//    모션 감소 절이 「끌고 놓기」만 보고 이것을 안 봐서 놓쳤던 자리다.
await openDragSheet(reduced);
const reopenY = await panelY(reduced);
near(reopenY, 0)
  ? sheetOk("모션 감소: 끌어 닫은 뒤 다시 열면 0 에서 시작한다")
  : sheetBad(`모션 감소: 다시 열자 y=${reopenY} 에서 시작했다 (기대 0)`);
await reducedCtx.close();

sheetChecks > 0 || bad("시트 절이 아무것도 보지 않았다");

if (SELFTEST) {
  // 드래그가 꺼진 시트에서는 손잡이 · 40% · 튕김 · 헤더 · 모션 감소 다섯과 「되올라가지 않는다」 둘이 실패해야 한다.
  const detected = failures.length - sheetFailuresBefore;
  console.log("\n■ 자기 시험 — 드래그 없는 시트에서 절이 실패를 내는가");
  await browser.close();
  // 주소 절은 pathname 을 안 바꾼 채 「되돌리지 않는다」를 기대했으니 그 한 줄이 실패해야 한다
  // 또 누르기 절은 팝업을 열어 둔 채 쟀으니 닿은 수가 전부 2 로 나와야 한다. 합계만 보면 못 잰 것도 섞인다
  const pressMeasured = pressResults.flat();
  const pressCaught = pressMeasured.filter((r) => r.clicks === 2).length;
  const passed =
    detected >= 5 &&
    routeDetected >= 1 &&
    widthDetected === WIDTH_VIEWPORTS.length &&
    pressMeasured.length > 0 &&
    pressCaught === pressMeasured.length &&
    isFocusLeftInside;
  console.log(
    passed
      ? `  ✅ 검출 시트 ${detected}건 (기대 5 이상) · 주소 ${routeDetected}건 (기대 1 이상) · 폭 ${widthDetected}/${WIDTH_VIEWPORTS.length} · 두 번 눌림 ${pressCaught}/${pressMeasured.length} — 절이 실제로 본다`
      : `  ❌ 검출 시트 ${detected}건 · 주소 ${routeDetected}건 · 폭 ${widthDetected}/${WIDTH_VIEWPORTS.length} · 두 번 눌림 ${pressCaught}/${pressMeasured.length} · 남은 포커스 ${isFocusLeftInside ? "잡음" : "못 잡음"} — 못 보는 절이 있다`,
  );
  console.log(
    `RECEIPT check-popup selftest=on detected=${detected} route-detected=${routeDetected} press-detected=${pressDetected} width-detected=${widthDetected}`,
  );
  process.exit(passed ? 0 : 1);
}

console.log("");
consoleMessages.length === 0
  ? ok("콘솔 에러·경고 0건")
  : bad(`콘솔 출력: ${consoleMessages.slice(0, 3).join(" | ")}`);

await browser.close();

if (failures.length > 0) {
  console.error(`\n❌ Popup 검사 실패 — ${failures.length}건`);
  process.exit(1);
}
console.log(
  "\n✅ Popup 검사 통과 — dim · Esc · 쌓임 · 뒤 페이지 폭 · 또 누르기 · 시트 드래그",
);
