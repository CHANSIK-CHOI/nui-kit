#!/usr/bin/env node
/**
 * `package.json` 의 `files` 에 적은 것이 tarball 에 정말 들어가는지, exports 가 브라우저에 `.jsx` 를 주지 않는지 본다.
 * `verify:pkg` 안에서 돈다.
 *
 * 왜 있나: npm 은 `files` 에 적힌 파일이 없어도 오류를 내지 않고 빼고 묶는다. publint 와 attw 는 exports 와 타입만
 * 보므로 이것을 모른다. 디자인 문서 두 장은 저장소 루트에서 prepack 이 가져오는 것이라(`design-docs.mjs`),
 * prepack 이 빠지거나 `ignore-scripts` 가 켜지면 README 가 말한 파일이 없는 패키지가 나간다.
 *
 * `.d.ts.map` 은 반대로 묶이면 실패한다. 편집기를 원본 `src/` 로 잇는 파일인데 패키지에 `src/` 가 없어 쓰이지
 * 않는다. 저장소 안에서는 쓰이므로 만들기는 하고, `files` 의 `!` 줄로 묶을 때만 뺀다. 다른 파일을 `!` 로 빼면 실패한다.
 *
 * exports 를 보는 까닭: Vite 개발 서버는 패키지의 `.jsx` 를 미리 묶지 않는다. 그러면 CommonJS 의존성이 그대로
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

/** `files` 에서 받아 주는 `!` 줄은 이것 하나다. 글자까지 같아야 한다. */
const MAP_EXCLUSION = "!dist/**/*.d.ts.map";

/** 그 밖의 `!` 줄. */
const wrongExclusions = (entries) =>
  entries.filter((entry) => entry.startsWith("!") && entry !== MAP_EXCLUSION);

/** 묶이면 안 되는 파일. */
const isDeclarationMap = (path) => path.endsWith(".d.ts.map");

/** `files` 항목마다 그 파일이거나 그 폴더 안인 경로가 하나는 있어야 한다. 없는 항목을 돌려준다. `!` 줄은 보지 않는다. */
const missingEntries = (entries, packed) =>
  entries.filter(
    (entry) =>
      !entry.startsWith("!") &&
      !packed.some((path) => path === entry || path.startsWith(`${entry}/`)),
  );

/** 조건을 끝까지 내려가 `[조건들, 파일]` 로 편다. 막아 둔 서브패스(null)는 비어 나온다. */
const targetsOf = (target, conditions = []) => {
  if (target === null) return [];
  if (typeof target === "string") return [[conditions, target]];
  return Object.entries(target).flatMap(([condition, inner]) =>
    targetsOf(inner, [...conditions, condition]),
  );
};

/** 브라우저가 받을 파일이 `.jsx` 같은 꼴이거나 없는 서브패스. `types` 와 `node` 는 Vite 가 브라우저용으로 고르지 않아 뺀다. */
const nonJsExports = (exportMap) =>
  Object.entries(exportMap)
    .filter(([, target]) => {
      const files = targetsOf(target)
        .filter(([on]) => !on.includes("types") && !on.includes("node"))
        .map(([, file]) => file);
      const isMissing = target !== null && files.length === 0;
      return (
        isMissing || files.some((file) => !/\.([cm]?js|css|json)$/.test(file))
      );
    })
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
  report(
    missingEntries([...entries, MAP_EXCLUSION], ["dist/index.js"]).join() ===
      "DESIGN.md",
    "`!` 줄은 빠진 파일로 치지 않고, 나머지는 그대로 잡는다",
  );
  report(
    wrongExclusions([...entries, MAP_EXCLUSION]).length === 0,
    "`.d.ts.map` 을 빼는 줄은 없음",
  );
  const wrongLines = ["!dist/**/*.d.ts", "!dist/**/*.d.ts.map*", "!DESIGN.md"];
  report(
    wrongExclusions([MAP_EXCLUSION, ...wrongLines]).join() ===
      wrongLines.join(),
    "그 밖의 `!` 줄은 잡는다",
  );
  report(
    ["dist/a.d.ts", "dist/a.js.map", "dist/b/a.d.ts.map"]
      .filter(isDeclarationMap)
      .join() === "dist/b/a.d.ts.map",
    "묶인 `.d.ts.map` 만 잡는다",
  );
  const exportCases = [
    [
      "node 만 .jsx 면 없음",
      { node: "./dist/next.jsx", default: "./dist/next.js" },
      "",
    ],
    ["default 가 .jsx 면 잡는다", { default: "./dist/next.jsx" }, "./next"],
    ["node 만 있으면 잡는다", { node: "./dist/next.js" }, "./next"],
    ["글자로만 적은 .jsx 도 잡는다", "./dist/next.jsx", "./next"],
    [
      "browser 가 .jsx 면 잡는다",
      { browser: "./dist/next.jsx", default: "./dist/next.js" },
      "./next",
    ],
    [
      "안쪽 조건의 .jsx 도 잡는다",
      { default: { import: "./dist/next.jsx" } },
      "./next",
    ],
    ["안쪽 조건이 .js 면 없음", { default: { import: "./dist/next.js" } }, ""],
    ["CSS 는 없음", "./styles/*.css", ""],
    ["null 로 막은 서브패스는 없음", null, ""],
  ];
  for (const [name, target, expected] of exportCases)
    report(nonJsExports({ "./next": target }).join() === expected, name);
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
  for (const entry of files.filter((name) => !name.startsWith("!")))
    report(!missing.includes(entry), `${entry} 가 tarball 에 있다`);
  const wrongLines = wrongExclusions(files);
  report(
    wrongLines.length === 0,
    `files 의 ! 줄은 ${MAP_EXCLUSION} 하나뿐이다${wrongLines.length > 0 ? ` (다른 것: ${wrongLines.join(", ")})` : ""}`,
  );
  const maps = packed.filter(isDeclarationMap);
  report(maps.length === 0, `.d.ts.map 이 tarball 에 없다 (${maps.length} 개)`);
  const wrong = nonJsExports(exportMap);
  const subpathCount = Object.keys(exportMap).length;
  report(
    subpathCount > 0 && wrong.length === 0,
    `exports 서브패스 ${subpathCount} 개가 브라우저에 .jsx 를 주지 않는다${wrong.length > 0 ? ` (주는 것: ${wrong.join(", ")})` : ""}`,
  );
}

if (checks === 0 || failures > 0) process.exitCode = 1;
