#!/usr/bin/env node
/**
 * Toast · Tooltip 의 **브라우저에서만 드러나는 회귀**를 검사한다.
 *
 *   1. Toast 의 `onOpenComplete` 는 열릴 때 한 번만 불린다. 닫힘 모션 끝에 한 번 더
 *      불리던 적이 있다 (2026-09-09) — AnimatePresence 가 얼려 둔 콜백이 통과했다.
 *   2. Toast 는 한 번에 하나만 보이고 error 는 role="alert" 다.
 *   3. Tooltip 은 하나가 열린 뒤 이웃에 닿으면 지연 없이 뜬다. 앞의 것이 완전히 닫힌
 *      뒤부터만 세어 툴바 쓸기에서 484ms 가 걸리던 적이 있다 (2026-09-09).
 *
 * 사용: dev server 기동 후  node scripts/check-feedback.mjs [baseUrl]
 */
import { chromium } from "playwright";
import { onExitReceipt } from "../../../.github/scripts/lib/script-kit.mjs";

const BASE = process.argv[2] ?? `http://localhost:${process.env.PORT ?? 3000}`;

try {
  await fetch(BASE, { signal: AbortSignal.timeout(3000) });
} catch {
  console.error(
    `❌ ${BASE} 에 접속할 수 없다. 먼저 \`npm run dev\` 로 서버를 띄울 것.`,
  );
  process.exit(1);
}

const failures = [];
// 영수증 — 어느 길로 끝나든 마지막 줄. dev server 가 없어 위에서 죽으면 이 줄이 없다 = 미실시 (2026-09-11)
onExitReceipt("check-feedback", () => ({ failures: failures.length }));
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
const wait = (ms) => page.waitForTimeout(ms);
const panelShown = (text) =>
  page.waitForFunction(
    (t) =>
      [...document.querySelectorAll(".nui-tooltip__panel")].some(
        (p) =>
          p.textContent?.trim() === t &&
          getComputedStyle(p).visibility !== "hidden" &&
          getComputedStyle(p).opacity !== "0",
      ),
    text,
    { timeout: 3000 },
  );

console.log("\n■ Toast");
await page.goto(`${BASE}/components/toast`, { waitUntil: "networkidle" });
await page.getByRole("button", { name: "토스트 열기" }).click();
await wait(3400);
const order = await page
  .locator(".doc-example code", { hasText: "→" })
  .first()
  .textContent()
  .catch(() => "");
order === "onOpenComplete → onRequestClose → onCloseComplete"
  ? ok("onOpenComplete 는 열릴 때 한 번만 불린다")
  : bad(`콜백 순서가 「${order}」`);

await page.getByRole("button", { name: "셋 한 번에 열기" }).click();
await wait(400);
const visible = await page.locator(".nui-toast").count();
visible === 1
  ? ok("셋을 열어도 한 번에 하나만 보인다")
  : bad(`동시에 ${visible}개가 보인다`);
await page.getByRole("button", { name: "전부 닫기" }).click();
await wait(600);
await page.getByRole("button", { name: "에러 토스트" }).click();
await wait(400);
const role = await page.locator(".nui-toast").first().getAttribute("role");
role === "alert"
  ? ok("error 는 role=alert 로 즉시 읽힌다")
  : bad(`error 의 role 이 ${role}`);
await page.getByRole("button", { name: "토스트 닫기" }).click();
await wait(600);

console.log("\n■ Tooltip");
await page.goto(`${BASE}/components/tooltip`, { waitUntil: "networkidle" });
await page.mouse.move(5, 5);
await wait(500);
await page.getByRole("button", { name: "검색" }).hover();
await panelShown("검색");
// 페이지 안에서 둘로 나눠 잰다.
//   ① 이웃 버튼에 pointerover 가 온 때부터 패널이 붙기까지 — 여는 지연은 여기서 드러난다.
//   ② 붙은 패널이 보이기 시작할 때까지 지난 프레임 수 — 붙은 뒤의 지연은 여기서 드러난다.
//      투명도가 0 을 벗어나면 보인 것으로 센다. 바로 시작하는 페이드의 길이는 재지 않는다.
// ② 를 시간으로 재지 않는 까닭 — headless 의 프레임 간격이 기계마다 다르다. 프레임 하나가
// 67ms 걸리는 맥에서는 바로 뜬 툴팁도 보이기까지 252ms 가 걸렸다 (2026-12-30 실측).
const neighbor = page.getByRole("button", { name: "달력" });
await neighbor.evaluate((button) => {
  const root = button.closest(".nui-tooltip");
  const findPanel = () => root.querySelector(".nui-tooltip__panel");
  window.__nuiNeighbor = new Promise((resolve) => {
    const measure = () => {
      const enteredAt = performance.now();
      let mountedMs = null;
      let hiddenFrames = 0;
      const observer = new MutationObserver(() => {
        if (!findPanel()) return;
        mountedMs = Math.round(performance.now() - enteredAt);
        observer.disconnect();
      });
      observer.observe(root, { childList: true, subtree: true });
      const tick = () => {
        const panel = findPanel();
        const style = panel && getComputedStyle(panel);
        if (style && style.visibility !== "hidden" && style.opacity !== "0") {
          resolve({ mountedMs, hiddenFrames });
          return;
        }
        if (panel) hiddenFrames += 1;
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    };
    button.addEventListener("pointerover", measure, {
      capture: true,
      once: true,
    });
  });
});
await neighbor.hover();
await panelShown("달력");
// 패널이 버튼의 .nui-tooltip 밖에 그려지면 측정이 끝나지 않는다. 3초 뒤 null 로 끊는다.
const measured = await page.evaluate(() =>
  Promise.race([
    window.__nuiNeighbor,
    new Promise((resolve) => setTimeout(() => resolve(null), 3000)),
  ]),
);
if (measured === null) {
  bad("이웃 툴팁을 재지 못했다 — 버튼의 .nui-tooltip 안에 패널이 없다");
} else {
  const { mountedMs, hiddenFrames } = measured;
  const neighborTook = `붙기까지 ${mountedMs}ms · 보이기까지 ${hiddenFrames}프레임`;
  mountedMs !== null && mountedMs < 200 && hiddenFrames <= 3
    ? ok(`이웃 툴팁이 지연 없이 뜬다 (${neighborTook})`)
    : bad(`이웃 툴팁이 늦게 뜬다 (${neighborTook}) — 지연이 남았다`);
}
await page.keyboard.press("Escape");
await wait(300);
const afterEsc = await page.evaluate(
  () =>
    [...document.querySelectorAll(".nui-tooltip__panel")].filter(
      (p) =>
        p.textContent?.trim() === "달력" &&
        getComputedStyle(p).visibility !== "hidden",
    ).length,
);
afterEsc === 0 ? ok("Esc 로 닫힌다") : bad("Esc 를 눌러도 남아 있다");

console.log("");
consoleMessages.length === 0
  ? ok("콘솔 에러·경고 0건")
  : bad(`콘솔 출력: ${consoleMessages.slice(0, 3).join(" | ")}`);

await browser.close();

if (failures.length > 0) {
  console.error(`\n❌ Feedback 검사 실패 — ${failures.length}건`);
  process.exit(1);
}
console.log("\n✅ Feedback 검사 통과 — 토스트 콜백·큐·role · 툴팁 이웃·Esc");
