#!/usr/bin/env node
// React 18 검사 — 배포할 꼴로 묶은 킷을 React 18 앱에 깔아 타입, 서버 그리기, 브라우저 동작을 본다.
//
//   npm run build:ui && npm run verify:react18 -w @nui-kit/react
//   node packages/ui/scripts/react18/run.mjs [--kit <.tgz>] [--react 18|19]
//
//   --kit    이미 묶어 둔 킷. 기본은 packages/ui 를 `npm pack` 한다(dist 가 있어야 한다)
//   --react  기본 18. 19 는 견줌용이다 — 18 에서만 실패하면 React 판 차이, 둘 다 실패하면 킷이나 시험 화면의 문제다
//
// 왜 있나: peerDependencies 는 React 18 과 19 를 받치는데 저장소에는 19 만 깔려 있다. 19 는 ref 를 일반 prop 으로
//   넘기고 `inert={true}` 를 싣지만 18 은 둘 다 버린다. 19 에서만 보면 18 에서 ref 가 비고 닫힌 아코디언에 Tab 이
//   들어가도 모른다(0.2.0 이 그랬다).
// 저장소 밖 임시 폴더에 앱을 만들고 npm 에서 받는다. 통과하면 지우고, 실패하면 남기고 자리를 찍는다.
// 못 보는 것: React 18.0~18.2, Next 앱 안의 동작, Chromium 밖의 브라우저, 겉모습. ref 는 왔는지만 보고 어느 요소인지는
//   보지 않는다(`Icon` 에 ref 둘을 준 자리만 같은 요소인지 본다). Select 메뉴, 달력, 툴팁은 닫힌 채로만 그린다. NO_REF 에 적은 이름이 화면에 있는지는 보지 않는다.
// 나온 지 3일이 안 된 판으로 의존 하한을 올리면 설치에서 실패한다. 3일이 지난 뒤 다시 돌린다.
//
// 마지막 줄: RECEIPT react18 react= components= refs= checks= failures= exit=
import { execFileSync, spawnSync } from "node:child_process";
import {
  copyFileSync,
  existsSync,
  mkdtempSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { build } from "esbuild";
import { chromium } from "playwright";
import { onExitReceipt } from "../../../../.github/scripts/lib/script-kit.mjs";
import { checkBehavior, checkRefs, openFixture } from "./browser.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const UI = resolve(HERE, "../..");
const ROOT = resolve(UI, "../..");

// 앱에 까는 판. next 는 ButtonLink 가 쓰는 next/link 때문이다. Next 14 는 React 19 를 받치지 않아 판을 가른다
const VERSIONS = {
  18: { react: "18.3.1", types: "18", next: "14.2.35" },
  19: { react: "19.2.0", types: "19", next: "15.5.31" },
};
const args = process.argv.slice(2);
const option = (name) =>
  args.includes(name) ? args[args.indexOf(name) + 1] : undefined;
const major = option("--react") ?? "18";
const versions = VERSIONS[major];
if (!versions) throw new Error(`--react 는 18 이나 19 다: ${major}`);

const counts = {
  react: "-",
  components: 0,
  refs: 0,
  checks: 0,
  failures: 0,
};
onExitReceipt("react18", () => counts);

const report = (passed, message, details = []) => {
  counts.checks += 1;
  if (!passed) counts.failures += 1;
  console.log(`  ${passed ? "✅" : "❌"} ${message}`);
  if (!passed) for (const line of details) console.log(`     ${line}`);
};

// `npm run -w` 가 넘긴 npm_config_* 를 걷는다. 남기면 임시 앱의 npm 이 이 저장소의 워크스페이스를 찾는다
const cleanEnv = Object.fromEntries(
  Object.entries(process.env).filter(([name]) => !/^npm_/i.test(name)),
);
const run = (command, commandArgs, cwd) => {
  const result = spawnSync(command, commandArgs, {
    cwd,
    env: cleanEnv,
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
  });
  if (result.error) throw result.error;
  return result;
};
const linesOf = (text) => text.split("\n").filter((line) => line.trim());

function packKit(app) {
  const given = option("--kit");
  if (given) return resolve(given);
  if (!existsSync(join(UI, "dist/index.js")))
    throw new Error("dist 가 없다 — `npm run build:ui` 를 먼저 돌린다");
  const [{ filename }] = JSON.parse(
    execFileSync("npm", ["pack", "--json", "--pack-destination", app], {
      cwd: UI,
      env: cleanEnv,
      encoding: "utf8",
    }),
  );
  return join(app, filename);
}

/** 앱을 만들고 킷을 깐다. 못 깔면 뒤 검사를 할 수 없어 false 를 돌려준다 */
function install(app) {
  console.log(`■ 설치 — React ${versions.react}`);
  for (const file of ["fixture.tsx", "client.tsx", "server.tsx"])
    copyFileSync(join(HERE, file), join(app, file));
  writeFileSync(
    join(app, "package.json"),
    JSON.stringify({ name: "react18-check", private: true, type: "module" }),
  );
  const installed = run(
    "npm",
    [
      "install",
      // 저장소 .npmrc 와 같은 공급망 규칙. 설치 스크립트와 next 의 플랫폼 바이너리는 쓰지 않는다
      "--min-release-age=3",
      "--ignore-scripts",
      "--omit=optional",
      "--no-audit",
      "--no-fund",
      packKit(app),
      `react@${versions.react}`,
      `react-dom@${versions.react}`,
      `@types/react@${versions.types}`,
      `@types/react-dom@${versions.types}`,
      `next@${versions.next}`,
      "lucide-react@1",
      "react-hook-form@7",
      "@radix-ui/react-popover@1.1.15",
    ],
    app,
  );
  report(installed.status === 0, "킷이 깔린다", linesOf(installed.stderr));
  if (installed.status !== 0) return false;
  // npm 은 하위 의존의 peer 가 어긋나면 경고만 하고 깐다. `npm ls` 는 그것을 오류로 낸다
  const tree = run("npm", ["ls", "react", "react-dom"], app);
  report(
    tree.status === 0,
    "킷과 하위 의존의 peer 범위가 모두 맞는다",
    linesOf(tree.stderr),
  );
  return true;
}

function checkTypes(app) {
  console.log(`■ 타입 — @types/react@${versions.types}`);
  writeFileSync(
    join(app, "tsconfig.json"),
    JSON.stringify({
      compilerOptions: {
        strict: true,
        noEmit: true,
        jsx: "react-jsx",
        target: "es2022",
        module: "esnext",
        moduleResolution: "bundler",
        lib: ["es2022", "dom", "dom.iterable"],
        types: [],
        // 킷의 .d.ts 까지 본다. 남의 .d.ts 오류는 아래에서 뺀다
        skipLibCheck: false,
      },
      files: ["fixture.tsx", "client.tsx", "server.tsx"],
    }),
  );
  const { status, stdout } = run(
    process.execPath,
    [
      join(ROOT, "node_modules/typescript/bin/tsc"),
      "-p",
      ".",
      "--pretty",
      "false",
    ],
    app,
  );
  const errors = linesOf(stdout).filter((line) => /error TS\d+/.test(line));
  const ours = errors.filter(
    (line) =>
      !line.startsWith("node_modules/") ||
      line.startsWith("node_modules/@nui-kit/"),
  );
  const crashed = status !== 0 && errors.length === 0;
  report(
    ours.length === 0 && !crashed,
    `시험 화면과 킷의 타입 오류 ${ours.length}건 (남의 .d.ts ${errors.length - ours.length}건은 세지 않음)`,
    crashed ? linesOf(stdout) : ours,
  );
}

const bundle = (app, entry, options) =>
  build({
    absWorkingDir: app,
    entryPoints: [entry],
    bundle: true,
    jsx: "automatic",
    // 개발 판이라야 React 가 경고를 낸다. next/link 는 그 밖의 process.env 도 읽는다
    define: {
      "process.env.NODE_ENV": '"development"',
      "process.env": "{}",
    },
    logLevel: "error",
    ...options,
  });

async function renderOnServer(app) {
  console.log("■ 서버 그리기");
  await bundle(app, "server.tsx", {
    platform: "node",
    format: "cjs",
    outfile: join(app, "server.cjs"),
  });
  const { status, stdout, stderr } = run(process.execPath, ["server.cjs"], app);
  report(
    status === 0 && stdout.length > 0 && stderr === "",
    `오류와 경고 없이 그린다 (${stdout.length}자)`,
    linesOf(stderr).filter((line) => !line.trim().startsWith("at ")),
  );
  return stdout.trim();
}

/** 서버가 그린 글자에 React 를 붙이는 페이지. 주소를 돌려준다 */
async function writePage(app, html) {
  await bundle(app, "client.tsx", {
    format: "iife",
    outfile: join(app, "client.js"),
  });
  const file = join(app, "index.html");
  writeFileSync(
    file,
    `<!doctype html><html lang="ko"><head><meta charset="utf-8"><link rel="stylesheet" href="node_modules/@nui-kit/react/styles/index.css"></head><body><div id="root">${html}</div><script src="client.js"></script></body></html>`,
  );
  return pathToFileURL(file).href;
}

const app = mkdtempSync(join(tmpdir(), "nui-react18-"));
let browser;
try {
  if (install(app)) {
    checkTypes(app);
    const html = await renderOnServer(app);
    const url = await writePage(app, html);
    browser = await chromium.launch();
    const { page, logs } = await openFixture(browser, url);
    Object.assign(counts, await checkRefs(page, major, report));
    await checkBehavior(page, report);
    console.log("■ 콘솔");
    report(
      logs.length === 0,
      `React 의 경고와 오류 ${logs.length}건`,
      [...new Set(logs)].map((line) => line.slice(0, 300)),
    );
  }
} catch (error) {
  report(false, "검사가 끝까지 돌지 못했다", [String(error.stack ?? error)]);
} finally {
  await browser?.close();
}
if (counts.failures > 0) {
  console.log(`임시 앱을 남겼다: ${app}`);
  process.exitCode = 1;
} else {
  rmSync(app, { recursive: true, force: true });
}
