#!/usr/bin/env node
// Pages Router 검사 — 묶은 킷을 Next 14, 15, 16 앱에 깔아 빌드하고, 서버가 보낸 `ButtonLink` 의 주소를 본다.
//
//   npm run build:ui && npm run verify:next-pages -w @nui-kit/react
//   node packages/ui/scripts/check-next-pages.mjs [--kit <.tgz>] [--next 14|15|16]
//
//   --kit   이미 묶어 둔 킷. 기본은 packages/ui 를 `npm pack` 한다(dist 가 있어야 한다)
//   --next  한 판만 본다. 기본은 셋 다
//
// 왜 있나: Pages Router 의 서버는 node_modules 의 `.js` 를 묶지 않고 Node 에 넘기고, Node 는 `next/link` 를 못 찾는다.
//   그래서 서버가 읽을 때(exports 의 `node`)만 `/next` 를 `dist/next.jsx` 로 줘서 Next 가 묶게 한다(tsup.config.ts).
//   확장자로 가르는 이 규칙은 Next 가 문서로 약속한 것이 아니라서, Next 를 올릴 때 그대로인지 여기서 본다.
// 왜 주소까지 보나: `next/link.js` 로 적으면 빌드는 되지만 서버가 보낸 주소에서 basePath 가 빠진다. 빌드만 보면 모른다.
//   문서 사이트는 `transpilePackages` 를 켜 두어서 이 결함이 드러나지 않는다.
// 저장소 밖 임시 폴더에 앱을 만들고 npm 에서 받는다. 통과하면 지우고, 실패하면 남기고 자리를 찍는다.
// 못 보는 것: 누른 뒤의 이동, `next dev`, i18n, 표에 없는 Next 판.
//
// 마지막 줄: RECEIPT next-pages versions= builds= links= failures= exit=
import { execFile, spawn } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { onExitReceipt } from "../../../.github/scripts/lib/script-kit.mjs";

const UI = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const { devDependencies } = JSON.parse(
  readFileSync(join(UI, "package.json"), "utf8"),
);

// 묶는 도구마다 규칙이 따로 있어 둘 다 본다. 16 은 저장소가 쓰는 판을 따라가서, Next 를 올리는 PR 이 여기서 걸린다
const TARGETS = {
  14: { next: "14.2.35", react: "18.3.1", bundlers: { webpack: [] } },
  15: {
    next: "15.5.31",
    react: "19.2.0",
    bundlers: { webpack: [], turbopack: ["--turbopack"] },
  },
  16: {
    next: devDependencies.next,
    react: "19.2.0",
    bundlers: { turbopack: [], webpack: ["--webpack"] },
  },
};
const BASE_PATH = "/base";
/** [라우터, 여는 주소, ButtonLink 의 href] */
const PAGES = [
  ["App", "/", "/static"],
  ["Pages 정적", "/static", "/ssr"],
  ["Pages 서버", "/ssr", "/static"],
];

const args = process.argv.slice(2);
const option = (name) =>
  args.includes(name) ? args[args.indexOf(name) + 1] : undefined;
const only = option("--next");
if (args.includes("--next") && !TARGETS[only])
  throw new Error(`--next 는 ${Object.keys(TARGETS).join(", ")} 가운데 하나다`);

const counts = { versions: 0, builds: 0, links: 0, failures: 0 };
onExitReceipt("next-pages", () => counts);

// `npm run -w` 가 넘긴 npm_config_* 를 걷는다. 남기면 임시 앱의 npm 이 이 저장소의 워크스페이스를 찾는다
const env = Object.fromEntries([
  ...Object.entries(process.env).filter(([name]) => !/^npm_/i.test(name)),
  ["NEXT_TELEMETRY_DISABLED", "1"],
]);
const run = (command, commandArgs, cwd) =>
  new Promise((done) => {
    execFile(
      command,
      commandArgs,
      { cwd, env, maxBuffer: 64 * 1024 * 1024, timeout: 300_000 },
      (error, stdout, stderr) =>
        done({ isOk: !error, stdout, output: `${stdout}\n${stderr}` }),
    );
  });
/** 실패한 명령의 출력에서 보일 줄. 오류 줄이 없으면 끝 줄들이다 */
const detailsOf = (text) => {
  const lines = text.split("\n").filter((line) => line.trim());
  const errors = lines.filter((line) => /error|cannot find/i.test(line));
  return errors.length > 0 ? errors.slice(0, 8) : lines.slice(-15);
};

const page = (href, extra = "") =>
  `import { ButtonLink } from "@nui-kit/react/next";\n${extra}export default function Page() {\n  return <ButtonLink href="${href}">이동</ButtonLink>;\n}\n`;
const FILES = {
  "package.json": JSON.stringify({ name: "next-pages-check", private: true }),
  // agentUpgrade 는 에이전트가 부른 16 의 빌드가 보안 올림 권고만으로 실패하는 것을 막는다(apps/docs 와 같은 까닭).
  // 14 와 15 는 이 칸을 몰라 경고만 낸다
  "next.config.mjs": `export default {
  basePath: "${BASE_PATH}",
  trailingSlash: true,
  experimental: { agentUpgrade: false },
};\n`,
  "app/layout.jsx":
    'import "@nui-kit/react/styles/index.css";\nexport default function Layout({ children }) {\n  return <html lang="ko"><body>{children}</body></html>;\n}\n',
  "app/page.jsx": page("/static"),
  "pages/_app.jsx":
    'import "@nui-kit/react/styles/index.css";\nexport default function App({ Component, pageProps }) {\n  return <Component {...pageProps} />;\n}\n',
  "pages/static.jsx": page("/ssr"),
  "pages/ssr.jsx": page(
    "/static",
    "export const getServerSideProps = async () => ({ props: {} });\n",
  ),
};

async function packKit(root) {
  const given = option("--kit");
  if (given) return resolve(given);
  if (!existsSync(join(UI, "dist/index.js")))
    throw new Error("dist 가 없다 — `npm run build:ui` 를 먼저 돌린다");
  const packed = await run(
    "npm",
    ["pack", "--json", "--pack-destination", root],
    UI,
  );
  if (!packed.isOk) throw new Error(`npm pack 실패\n${packed.output}`);
  return join(root, JSON.parse(packed.stdout)[0].filename);
}

const freePort = () =>
  new Promise((done, fail) => {
    const probe = createServer();
    probe.once("error", fail);
    probe.listen(0, () => {
      const { port } = probe.address();
      probe.close(() => done(port));
    });
  });

/** 빌드한 앱을 띄워 `visit(origin)` 을 부르고 끈다 */
async function withServer(app, visit) {
  const port = await freePort();
  const server = spawn(
    process.execPath,
    ["node_modules/next/dist/bin/next", "start", "-p", String(port)],
    { cwd: app, env, stdio: "ignore" },
  );
  const closed = new Promise((done) => server.once("exit", done));
  try {
    const origin = `http://localhost:${port}`;
    for (let attempt = 0; ; attempt += 1) {
      if (server.exitCode !== null || attempt === 120)
        throw new Error("next start 가 뜨지 않았다");
      try {
        await fetch(`${origin}${BASE_PATH}/`);
        break;
      } catch {
        await new Promise((done) => setTimeout(done, 500));
      }
    }
    await visit(origin);
  } finally {
    server.kill("SIGKILL");
    await closed;
  }
}

const withSlash = (path) => (path.endsWith("/") ? path : `${path}/`);

/** 세 화면을 받아 서버가 보낸 HTML 의 주소를 본다 */
async function checkLinks(origin, bundler, report) {
  for (const [router, path, href] of PAGES) {
    const response = await fetch(`${origin}${withSlash(BASE_PATH + path)}`);
    const html = await response.text();
    const anchor = html
      .match(/<a\b[^>]*>/g)
      ?.find((tag) => tag.includes("nui-button"));
    const actual = anchor?.match(/href="([^"]*)"/)?.[1];
    const expected = withSlash(BASE_PATH + href);
    if (actual) counts.links += 1;
    report(
      response.status === 200 && actual === expected,
      `${bundler} ${router} ${path} 의 주소가 ${expected} 다`,
      [`응답 ${response.status}, 주소 ${actual ?? "없음"}`],
    );
  }
}

/** 한 판의 앱을 만들어 묶는 도구마다 빌드하고 주소를 본다. 판끼리 나란히 돌아 줄은 모았다가 한 번에 찍는다 */
async function checkVersion(major, root, kit) {
  const { next, react, bundlers } = TARGETS[major];
  const lines = [`■ Next ${next}, React ${react}`];
  const report = (isPassed, message, details = []) => {
    if (!isPassed) counts.failures += 1;
    lines.push(`  ${isPassed ? "✅" : "❌"} ${message}`);
    if (!isPassed) lines.push(...details.map((line) => `     ${line}`));
  };
  try {
    const app = join(root, `next-${major}`);
    for (const [file, text] of Object.entries(FILES)) {
      mkdirSync(dirname(join(app, file)), { recursive: true });
      writeFileSync(join(app, file), text);
    }
    const installed = await run(
      "npm",
      [
        "install",
        // 저장소 .npmrc 와 같은 공급망 규칙. next 의 플랫폼 바이너리가 optional 이라 optional 은 빼지 않는다
        "--min-release-age=3",
        "--ignore-scripts",
        "--no-audit",
        "--no-fund",
        kit,
        `next@${next}`,
        `react@${react}`,
        `react-dom@${react}`,
        "lucide-react@1",
      ],
      app,
    );
    if (!installed.isOk) {
      report(false, "킷이 깔리지 않는다", detailsOf(installed.output));
      return;
    }
    counts.versions += 1;
    for (const [bundler, flags] of Object.entries(bundlers)) {
      // 앞 도구의 결과를 읽고 통과하지 않게 지우고 시작한다
      rmSync(join(app, ".next"), { recursive: true, force: true });
      const built = await run(
        process.execPath,
        ["node_modules/next/dist/bin/next", "build", ...flags],
        app,
      );
      counts.builds += 1;
      report(built.isOk, `${bundler} 빌드`, detailsOf(built.output));
      if (!built.isOk) continue;
      await withServer(app, (origin) => checkLinks(origin, bundler, report));
    }
  } catch (error) {
    report(false, "검사가 끝까지 돌지 못했다", [String(error.stack ?? error)]);
  } finally {
    console.log(lines.join("\n"));
  }
}

const root = mkdtempSync(join(tmpdir(), "nui-next-pages-"));
try {
  const kit = await packKit(root);
  const majors = only ? [only] : Object.keys(TARGETS);
  await Promise.all(majors.map((major) => checkVersion(major, root, kit)));
} catch (error) {
  counts.failures += 1;
  console.log(`❌ ${error.message}`);
}
if (counts.failures > 0) {
  console.log(`임시 앱을 남겼다: ${root}`);
  process.exitCode = 1;
} else {
  rmSync(root, { recursive: true, force: true });
}
