// run.mjs 의 브라우저 쪽 — 시험 화면을 Chromium 으로 열어 ref, 초점, 팝업, 콘솔을 본다.
// `report(통과했나, 한 줄, [까닭 줄])` 은 run.mjs 가 준다.
const POPUPS = [
  ["알림 열기", "알림 닫기"],
  ["물음 열기", "물음 닫기"],
  ["레이어 열기", "레이어 닫기"],
  ["시트 열기", "시트 닫기"],
  ["전체 열기", "전체 닫기"],
];

/** 시험 화면을 열고, 그때부터 나온 콘솔 경고와 오류를 `logs` 에 모은다 */
export async function openFixture(browser, url) {
  const page = await browser.newPage({
    viewport: { width: 1200, height: 900 },
  });
  page.setDefaultTimeout(5000);
  const logs = [];
  page.on("console", (message) => {
    if (["error", "warning"].includes(message.type()))
      logs.push(message.text().replace(/\s+/g, " "));
  });
  page.on("pageerror", (error) => logs.push(`pageerror: ${error.message}`));
  await page.goto(url);
  await page
    .waitForFunction(() => window.react18Probe, null, { timeout: 20000 })
    .catch(() => {
      throw new Error(`시험 화면이 뜨지 않았다\n${logs.join("\n")}`);
    });
  return { page, logs };
}

/** 공개 컴포넌트마다 ref 가 잡혔거나, 받지 않는다고 적혀 있어야 한다. 본 수를 돌려준다 */
export async function checkRefs(page, major, report) {
  console.log("■ ref");
  const probe = await page.evaluate(() => window.react18Probe);
  report(
    probe.react.startsWith(`${major}.`),
    `시험 화면이 React ${probe.react} 로 돈다`,
  );
  const missing = probe.components.filter(
    (name) => !probe.refs.includes(name) && !probe.noRef.includes(name),
  );
  report(
    missing.length === 0 && probe.refs.length > 0,
    `공개 컴포넌트 ${probe.components.length}개 가운데 ref 가 잡힌 것 ${probe.refs.length}개, 받지 않는다고 적은 것 ${probe.noRef.length}개`,
    missing.map((name) => `${name} — ref 가 비었거나 fixture.tsx 에 없다`),
  );
  const stale = probe.noRef.filter((name) => !probe.components.includes(name));
  report(
    stale.length === 0,
    "ref 를 받지 않는다고 적은 이름이 모두 공개 컴포넌트다",
    stale,
  );
  report(
    probe.splitIconRefs.length === 0,
    "`icon` 이 들고 온 ref 와 `Icon` 에 준 ref 가 같은 SVG 를 받는다",
    probe.splitIconRefs,
  );
  return {
    react: probe.react,
    components: probe.components.length,
    refs: probe.refs.length,
  };
}

const button = (page, name) => page.getByRole("button", { name, exact: true });
const focusedText = (page) =>
  page.evaluate(() => document.activeElement?.textContent?.trim() ?? "");

/** `check` 가 까닭을 돌려주거나 던지면 그 줄만 실패로 적고 다음으로 간다 */
const stepper = (report) => async (message, check) => {
  let problem;
  try {
    problem = await check();
  } catch (error) {
    problem = String(error.message).split("\n")[0];
  }
  report(!problem, message, problem ? [problem] : []);
};

/** Tab 을 누른 뒤의 자리로 본다. 연 패널에서 들어가는 것까지 봐야 앞줄이 헛통과가 아니다 */
async function checkAccordion(page, step) {
  const tabFromHeading = async () => {
    await button(page, "남기는 질문").focus();
    await page.keyboard.press("Tab");
    return focusedText(page);
  };
  await step("닫힌 아코디언 패널 안으로 Tab 이 들어가지 않는다", async () => {
    // 패널이 DOM 에 없으면 들어갈 곳이 없어 늘 통과한다. 남아 있는지부터 본다
    if ((await page.getByText("패널 안 버튼").count()) !== 1)
      return "닫힌 패널이 DOM 에 없다(shouldKeepMounted)";
    const text = await tabFromHeading();
    return text === "패널 안 버튼" && `Tab 다음 자리: ${text}`;
  });
  await step("연 아코디언 패널 안으로는 Tab 이 들어간다", async () => {
    await button(page, "남기는 질문").click();
    await button(page, "패널 안 버튼").waitFor();
    const text = await tabFromHeading();
    return text !== "패널 안 버튼" && `Tab 다음 자리: ${text.slice(0, 40)}`;
  });
}

/** 두 상자가 위아래로 20px 안에 붙어 있고 가로로 겹치나 */
const isBeside = (from, to) =>
  Math.min(
    Math.abs(to.y - (from.y + from.height)),
    Math.abs(from.y - (to.y + to.height)),
  ) < 20 &&
  to.x < from.x + from.width &&
  from.x < to.x + to.width;

/** Radix 는 트리거의 ref 로 자리를 잡고 초점을 돌려준다 */
async function checkOtherLibrary(page, step) {
  const trigger = button(page, "팝오버 열기");
  const popover = page.locator("[data-popover]");
  await step("Radix Popover 가 킷 버튼 옆에 뜬다", async () => {
    await trigger.click();
    await popover.waitFor({ state: "attached" });
    let boxes = [];
    // 자리는 뜬 뒤에 잡힌다. 붙을 때까지 2초 읽는다
    for (let left = 20; left > 0; left -= 1) {
      boxes = [await trigger.boundingBox(), await popover.boundingBox()];
      if (isBeside(...boxes)) return;
      await page.waitForTimeout(100);
    }
    return `버튼과 팝오버의 자리: ${JSON.stringify(boxes)}`;
  });
  await step("Radix Popover 를 닫으면 초점이 킷 버튼으로 간다", async () => {
    // Radix 는 뜨자마자 온 Escape 를 놓칠 때가 있다. 닫힐 때까지 되풀이해 누른다
    for (let left = 20; left > 0 && (await popover.count()) > 0; left -= 1) {
      await page.keyboard.press("Escape");
      await page.waitForTimeout(100);
    }
    if ((await popover.count()) > 0) return "Escape 로 닫히지 않는다";
    const text = await focusedText(page);
    return text !== "팝오버 열기" && `닫은 뒤 자리: ${text.slice(0, 40)}`;
  });
}

export async function checkBehavior(page, report) {
  console.log("■ 동작");
  const step = stepper(report);
  await checkAccordion(page, step);
  await checkOtherLibrary(page, step);
  for (const [open, close] of POPUPS)
    await step(`${open}, ${close}`, async () => {
      await button(page, open).click();
      await button(page, close).click();
      await button(page, close).waitFor({ state: "detached" });
    });
  // 토스트는 다른 버튼을 덮을 수 있어 맨 뒤에 둔다
  await step("토스트 열기", async () => {
    await button(page, "토스트 열기").click();
    await page.getByText("토스트 글").first().waitFor();
  });
}
