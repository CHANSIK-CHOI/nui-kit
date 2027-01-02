#!/usr/bin/env node
/**
 * 쓰는 쪽이 받는 크기가 선을 넘었나 본다. `npm run build:ui` 뒤에 돈다.
 *
 *   npm run verify:size -w @nui-kit/react
 *   npm run verify:size -w @nui-kit/react -- --base <다른 체크아웃의 루트>   # 그 판과 견준 칸을 더한다
 *   node packages/ui/scripts/check-size.mjs --selftest                        # 검출력 시험
 *
 * 무엇을 재나
 *   JS 진입점  `exports` 의 진입점마다 모든 export 를 esbuild 로 묶고 줄여 gzip 9. peer 는 뺀다.
 *              쓰는 쪽이 그 진입점을 다 쓸 때의 위쪽 끝이다. 실제 앱에서는 이보다 작다
 *   CSS        `styles/*.css` 파일 그대로 gzip 9
 *   설치 크기  `npm pack` 의 `unpackedSize`. 의존 패키지는 세지 않는다
 *
 * 선: JS 와 CSS 는 기준값 + (5 % 와 500 B 가운데 큰 쪽), 설치 크기는 기준값 × 1.1. 기준값은 `size-baseline.mjs` 에 있다.
 * `exports` 나 `styles/` 에 새로 생긴 것이 기준값 표에 없거나, 표에만 남은 것이 있어도 실패한다.
 *
 * 왜 size-limit 을 쓰지 않나: 기준값을 이 esbuild 로 재서 같은 방법이면 값이 바로 맞고, 설치 크기는 size-limit 이
 * 재지 못한다. 새 개발 의존도 생기지 않는다.
 * 못 보는 것: 쓰는 쪽 번들러가 안 쓰는 export 를 덜어 낸 뒤의 크기, 의존 패키지까지 더한 설치 크기.
 */
import { execFileSync } from "node:child_process";
import {
  appendFileSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { gzipSync } from "node:zlib";
import { build } from "esbuild";
import {
  onExitReceipt,
  repoRoot,
} from "../../../.github/scripts/lib/script-kit.mjs";
import {
  CSS_BASELINE,
  INSTALL_BASELINE,
  JS_BASELINE,
} from "./size-baseline.mjs";

const { values: args } = parseArgs({
  options: { base: { type: "string" }, selftest: { type: "boolean" } },
});

const counts = { js: 0, css: 0, install: 0, over: 0, unlisted: 0, gone: 0 };
let selftestFailures = 0;
if (args.selftest)
  onExitReceipt("check-size-selftest", () => ({ failures: selftestFailures }));
else onExitReceipt("check-size", () => counts);

/** 정수로만 셈한다. `v * 1.1` 은 끝수 오차로 올림이 하나 커질 수 있다. */
const lineOf = (baseline) =>
  Math.max(Math.ceil((baseline * 105) / 100), baseline + 500);
const installLineOf = (baseline) => Math.ceil((baseline * 110) / 100);

const gzipSize = (bytes) => gzipSync(bytes, { level: 9 }).length;

/** 진입점의 모든 export 를 다시 내보내는 코드. `export *` 는 default 를 빼므로, 있으면 따로 적는다. */
async function reexportAll(ui, file) {
  const { metafile } = await build({
    entryPoints: [join(ui, file)],
    format: "esm",
    metafile: true,
    write: false,
    logLevel: "error",
  });
  const [{ exports }] = Object.values(metafile.outputs);
  const from = JSON.stringify(file);
  const all = `export * from ${from};`;
  return exports.includes("default")
    ? `${all} export { default } from ${from};`
    : all;
}

async function measureJs(ui, pkg) {
  const sizes = new Map();
  for (const [name, target] of Object.entries(pkg.exports)) {
    // CSS 글롭과 package.json 만 뺀다. 나머지를 모르는 꼴로 적으면 묶다가 실패한다. 재지 않고 지나가지 않는다
    if (name.includes("*") || name === "./package.json") continue;
    const { outputFiles } = await build({
      stdin: {
        contents: await reexportAll(ui, target.default ?? target),
        resolveDir: ui,
      },
      bundle: true,
      minify: true,
      format: "esm",
      platform: "browser",
      external: Object.keys(pkg.peerDependencies),
      define: { "process.env.NODE_ENV": '"production"' },
      write: false,
      logLevel: "error",
    });
    sizes.set(name, gzipSize(outputFiles[0].contents));
  }
  return sizes;
}

function measureCss(folder) {
  const files = readdirSync(folder).filter((file) => file.endsWith(".css"));
  return new Map(
    files.map((file) => [file, gzipSize(readFileSync(join(folder, file)))]),
  );
}

/** 저장소 루트 하나를 잰다. 그 루트는 `npm ci` 와 `build:ui` 가 끝나 있어야 한다. */
async function measure(root) {
  const ui = join(root, "packages/ui");
  const pkg = JSON.parse(readFileSync(join(ui, "package.json"), "utf8"));
  const [tarball] = JSON.parse(
    execFileSync("npm", ["pack", "--dry-run", "--json"], {
      cwd: ui,
      encoding: "utf8",
    }),
  );
  return {
    js: await measureJs(ui, pkg),
    css: measureCss(join(ui, "styles")),
    themes: measureCss(join(ui, "styles/themes")),
    install: new Map([["npm pack", tarball.unpackedSize]]),
  };
}

/**
 * 잰 값과 기준값을 맞댄다. 어느 한쪽에만 있는 이름도 행으로 낸다.
 * `state`: ok, over(선을 넘음), unlisted(기준값이 없음), gone(기준값만 남음)
 */
function judge({ sizes, baseline, line }) {
  const rows = [...sizes].map(([name, size]) => {
    const from = baseline.get(name);
    if (from === undefined) return { name, size, state: "unlisted" };
    const limit = line(from);
    return { name, size, from, limit, state: size > limit ? "over" : "ok" };
  });
  for (const name of baseline.keys())
    if (!sizes.has(name)) rows.push({ name, state: "gone" });
  return rows;
}

const format = (n) => n.toLocaleString("en-US");
const signed = (n) => (n > 0 ? `+${format(n)}` : format(n));
const MARK = { ok: "✅", over: "❌", unlisted: "❌", gone: "❌" };

function explain({ name, size, limit, state }) {
  if (state === "over")
    return `${name}: ${format(size)} B 가 선 ${format(limit)} B 를 ${format(size - limit)} B 넘었다`;
  if (state === "unlisted")
    return `${name}: 기준값이 없다. size-baseline.mjs 에 지금 값 ${format(size)} 을 적는다`;
  return `${name}: size-baseline.mjs 에만 있고 패키지에는 없다`;
}

/** 표 하나. `before` 는 견줄 판의 값이고 없으면 그 칸을 뺀다. */
function table(title, rows, before) {
  const head = ["", title, "지금", "선", "남은 몫", "기준값에서"];
  if (before) head.push("이 PR");
  const body = rows.map(({ name, size, from, limit, state }) => {
    const cells = [
      MARK[state],
      `\`${name}\``,
      size === undefined ? "없음" : format(size),
      limit === undefined ? "없음" : format(limit),
      limit === undefined ? "" : format(limit - size),
      from === undefined ? "" : signed(size - from),
    ];
    if (before) cells.push(prCell(before.get(name), size));
    return cells;
  });
  const rule = head.map((_, i) => (i < 2 ? "---" : "---:"));
  return [head, rule, ...body]
    .map((row) => `| ${row.join(" | ")} |`)
    .join("\n");
}

function prCell(before, now) {
  if (before === undefined) return now === undefined ? "" : "새로";
  if (now === undefined) return "없어짐";
  return now === before ? "0" : `**${signed(now - before)}**`;
}

/** 견줄 판을 못 재도 이 검사의 판정은 그대로다. 칸만 빠지고 그 사실을 알린다. */
async function measureBase(root) {
  try {
    return await measure(resolve(root));
  } catch (error) {
    console.log(`견줄 판을 재지 못해 「이 PR」 칸을 뺀다: ${error.message}`);
    return undefined;
  }
}

function publish(markdown, problems) {
  console.log(markdown);
  if (process.env.GITHUB_STEP_SUMMARY)
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${markdown}\n`);
  if (process.env.GITHUB_ACTIONS)
    for (const problem of problems)
      console.log(`::error title=크기 검사::${problem}`);
}

async function run() {
  const now = await measure(repoRoot());
  const base = args.base ? await measureBase(args.base) : undefined;
  const js = judge({ sizes: now.js, baseline: JS_BASELINE, line: lineOf });
  const css = judge({ sizes: now.css, baseline: CSS_BASELINE, line: lineOf });
  const install = judge({
    sizes: now.install,
    baseline: new Map([["npm pack", INSTALL_BASELINE]]),
    line: installLineOf,
  });

  Object.assign(counts, {
    js: now.js.size,
    css: now.css.size,
    install: now.install.size,
  });
  const failed = [...js, ...css, ...install].filter(({ state }) =>
    ["over", "unlisted", "gone"].includes(state),
  );
  for (const { state } of failed) counts[state] += 1;
  const problems = failed.map(explain);

  const themeSum = [...now.themes.values()].reduce((sum, n) => sum + n, 0);
  publish(
    [
      "## 크기 검사",
      problems.length === 0
        ? "모두 선 안이다. 단위는 바이트다."
        : [
            ...problems.map((problem) => `- ❌ ${problem}`),
            "",
            "줄여서 선 안으로 돌리거나, 늘어날 까닭이 있으면 PR 본문에 적고 `packages/ui/scripts/size-baseline.mjs` 의 기준값을 바꾼다.",
          ].join("\n"),
      table("JS 진입점 (묶어서 줄인 뒤 gzip)", js, base?.js),
      table("CSS (gzip)", css, base?.css),
      table("설치 크기 (압축을 푼 패키지)", install, base?.install),
      `테마 CSS ${now.themes.size} 개는 선 없이 합만 적는다: ${format(themeSum)} B (gzip).`,
    ].join("\n\n"),
    problems,
  );
  if (problems.length > 0) process.exitCode = 1;
}

/** default export 만 있는 파일을 재서, 빈 묶음보다 큰 값이 나오나 본다. */
async function seesDefaultOnly() {
  const folder = mkdtempSync(join(tmpdir(), "check-size-"));
  try {
    writeFileSync(join(folder, "entry.js"), 'export default "default-only";');
    const sizes = await measureJs(folder, {
      exports: { "./entry": { default: "./entry.js" } },
      peerDependencies: {},
    });
    return sizes.get("./entry") > gzipSize("");
  } finally {
    rmSync(folder, { recursive: true });
  }
}

async function selftest() {
  const baseline = new Map([
    ["small", 1_000],
    ["large", 100_000],
  ]);
  const stateOf = (sizes) =>
    judge({ sizes: new Map(Object.entries(sizes)), baseline, line: lineOf })
      .map(({ state }) => state)
      .join();
  const cases = [
    [
      "작은 것은 500 B 까지 받는다",
      stateOf({ small: 1_500, large: 1 }),
      "ok,ok",
    ],
    ["1 B 넘으면 잡는다", stateOf({ small: 1_501, large: 1 }), "over,ok"],
    ["큰 것은 5 % 까지 받는다", stateOf({ small: 1, large: 105_000 }), "ok,ok"],
    [
      "큰 것도 1 B 넘으면 잡는다",
      stateOf({ small: 1, large: 105_001 }),
      "ok,over",
    ],
    [
      "표에 없는 것을 잡는다",
      stateOf({ small: 1, large: 1, new: 1 }),
      "ok,ok,unlisted",
    ],
    ["표에만 남은 것을 잡는다", stateOf({ small: 1 }), "ok,gone"],
    [
      "default export 만 있는 진입점도 잰다",
      String(await seesDefaultOnly()),
      "true",
    ],
    ["전체 진입점의 선", String(lineOf(128_528)), "134955"],
    ["index.css 의 선", String(lineOf(16_533)), "17360"],
    ["설치 크기의 선", String(installLineOf(2_424_038)), "2666442"],
    ["설치 크기 선에 끝수 오차가 없다", String(installLineOf(100)), "110"],
  ];
  for (const [name, actual, expected] of cases) {
    const passed = actual === expected;
    if (!passed) selftestFailures += 1;
    console.log(
      `  ${passed ? "✅" : "❌"} ${name}${passed ? "" : `: ${actual}`}`,
    );
  }
  if (selftestFailures > 0) process.exitCode = 1;
}

if (args.selftest) await selftest();
else await run();
