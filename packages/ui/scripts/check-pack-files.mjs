#!/usr/bin/env node
/**
 * `package.json` 의 `files` 에 적은 것이 tarball 에 정말 들어가는지, exports 의 `default` 가 `.js` 인지 본다.
 * `verify:pkg` 안에서 돈다.
 *
 * 왜 있나: npm 은 `files` 에 적힌 파일이 없어도 오류를 내지 않고 빼고 묶는다. publint 와 attw 는 exports 와 타입만
 * 보므로 이것을 모른다. 디자인 문서 두 장은 저장소 루트에서 prepack 이 가져오는 것이라(`design-docs.mjs`),
 * prepack 이 빠지거나 `ignore-scripts` 가 켜지면 README 가 말한 파일이 없는 패키지가 나간다.
 *
 * `default` 를 보는 까닭: Vite 개발 서버는 패키지의 `.jsx` 를 미리 묶지 않는다. 그러면 CommonJS 의존성이 그대로
 * 브라우저에 가서 화면이 그려지지 않는다. 빌드한 화면은 멀쩡해서 다른 검사는 모른다(tsup.config.ts 의 `next`).
 *
 * 검출력 시험: `node scripts/check-pack-files.mjs --selftest`
 */
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { onExitReceipt } from "../../../.github/scripts/lib/script-kit.mjs";

const SELFTEST = process.argv.includes("--selftest");
let checks = 0;
let failures = 0;
onExitReceipt(`check-pack-files${SELFTEST ? "-selftest" : ""}`, () => ({
  checks,
  failures,
}));

/** `files` 항목마다 그 파일이거나 그 폴더 안인 경로가 하나는 있어야 한다. 없는 항목을 돌려준다. */
const missingEntries = (entries, packed) =>
  entries.filter(
    (entry) =>
      !packed.some((path) => path === entry || path.startsWith(`${entry}/`)),
  );

/** exports 에서 `default` 가 `.js`, `.mjs`, `.cjs` 가 아닌 서브패스. 글자로만 적은 것(CSS, package.json)은 보지 않는다. */
const nonJsDefaults = (exportMap) =>
  Object.entries(exportMap)
    .filter(
      ([, target]) =>
        typeof target === "object" && !/\.[cm]?js$/.test(target.default),
    )
    .map(([subpath]) => subpath);

const report = (passed, message) => {
  checks += 1;
  if (!passed) failures += 1;
  console.log(`  ${passed ? "✅" : "❌"} ${message}`);
};

if (SELFTEST) {
  const entries = ["dist", "DESIGN.md"];
  const cases = [
    ["다 있으면 없음", ["dist/index.js", "DESIGN.md"], ""],
    ["파일이 빠지면 잡는다", ["dist/index.js"], "DESIGN.md"],
    ["폴더가 비면 잡는다", ["DESIGN.md"], "dist"],
    [
      "이름 앞부분만 같은 것은 치지 않는다",
      ["distx/a.js", "DESIGN.md.bak"],
      "dist,DESIGN.md",
    ],
  ];
  for (const [name, packed, expected] of cases)
    report(missingEntries(entries, packed).join() === expected, name);
  const exportCases = [
    [
      "node 만 .jsx 면 없음",
      { node: "./dist/next.jsx", default: "./dist/next.js" },
      "",
    ],
    ["default 가 .jsx 면 잡는다", { default: "./dist/next.jsx" }, "./next"],
    ["default 가 없으면 잡는다", { node: "./dist/next.js" }, "./next"],
    ["글자로만 적은 CSS 는 보지 않는다", "./styles/*.css", ""],
  ];
  for (const [name, target, expected] of exportCases)
    report(nonJsDefaults({ "./next": target }).join() === expected, name);
} else {
  const { files, exports: exportMap } = JSON.parse(
    readFileSync("package.json", "utf8"),
  );
  const [tarball] = JSON.parse(
    execFileSync("npm", ["pack", "--dry-run", "--json"], { encoding: "utf8" }),
  );
  const packed = tarball.files.map((file) => file.path);
  const missing = missingEntries(files, packed);
  console.log(
    `■ files 항목 ${files.length} 개, tarball 파일 ${packed.length} 개`,
  );
  for (const entry of files)
    report(!missing.includes(entry), `${entry} 가 tarball 에 있다`);
  const wrong = nonJsDefaults(exportMap);
  report(
    wrong.length === 0,
    `exports 의 default 가 모두 .js 다${wrong.length > 0 ? ` (아닌 것: ${wrong.join(", ")})` : ""}`,
  );
}

if (checks === 0 || failures > 0) process.exitCode = 1;
