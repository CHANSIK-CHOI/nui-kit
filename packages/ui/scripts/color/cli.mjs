#!/usr/bin/env node
/**
 * `npx nui-theme` — 소비자가 브랜드 색을 고르는 명령 하나.
 *
 *   npx nui-theme --preset 42            패키지 안의 styles/themes/preset-42.css 를 복사한다
 *   npx nui-theme --accent "#b1002a"     생성기로 계산한다 (목록에 없는 색)
 *   옵션  --out <경로>   기본 ./nui-theme.css   ·   --no-apply   layout 에 import 를 넣지 않는다
 *
 * 성공 — 파일을 만들고(있으면 덮어쓴다. 자동 생성 파일이다) 루트 layout 에 import 한 줄을
 *        넣는다. 자리는 마지막 `@nui-kit/react/styles/` import(프리셋 포함) 뒤, 내 CSS 앞이다.
 *        layout 이 이 명령이 앞서 다른 이름으로 만든 테마도 부르면 그 줄보다도 뒤에 둔다. 옛 줄은
 *        지우지 않고 지워도 된다고 알린다. import 가 하나도 없으면 파일 머리의 지시어(`"use client"`) 뒤다.
 *        layout 이 테마를 별칭(`@/nui-theme.css`)으로 불러도 알아본다. 어느 파일인지 풀지 못한 CSS
 *        import 는 stderr 로 알린다(exit 0).
 *        9번이 입력과 다르면 전후 hex 를 함께 찍는다 — 실패가 아니라 정보다.
 * 실패 — `gates.mjs` 의 기준(프리셋 검사와 같은 것)을 하나라도 못 넘으면 이유와 수치를 찍고
 *        exit 1. **파일도 layout 도 손대지 않는다.** 이전에 성공한 상태가 그대로 남는다.
 *
 * 종료 코드와 출력 자리는 공개 API 다(README 「버전 정책」). `verify:cli` 의 ■종료 코드 절이 지킨다.
 *   0 성공(`--help` 포함) · 1 이 입력으로는 만들 수 없다(명령 줄이 틀림, 없는 프리셋, 기준 미달)
 *   2 파일을 읽거나 쓰지 못했다(`--out` 자리, layout, 설치가 깨짐)
 *   결과(만든 파일, 넣은 import, `--no-apply` 의 넣을 줄)는 stdout, 오류와 경고는 stderr.
 *   실패 꼴이 늘면 값을 더하고, 있는 값의 뜻은 바꾸지 않는다.
 *
 * 프리셋을 계산하지 않고 **복사**하는 이유 — 문서 사이트의 미리보기와 같은 빌드에서 나온
 * 파일이 패키지에 들어 있다. 여기서 다시 계산하면 이 번들의 생성기 버전이 그 파일과
 * 어긋날 수 있다. 계산은 목록에 없는 색에만 쓴다.
 *
 * tsup 이 `dist/cli.js` 로 번들한다(`tsup.cli.config.ts`). 생성기와 그 의존성이 전부
 * 안에 들어가므로 소비자 node_modules 에는 아무것도 더 깔리지 않는다.
 */
import {
  accessSync,
  constants,
  existsSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { basename, dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { locateCssImport } from "./css-import-path.mjs";
import { generate, isThemeCss, themeFileName, toCss } from "./generate.mjs";
import { checkTheme } from "./gates.mjs";
import {
  INDEX_IMPORT,
  anchorImportLines,
  cssImportPaths,
  hasKitImport,
  hasUseClient,
  placeThemeImport,
  presetFiles,
  themeImport,
} from "./layout-import.mjs";
import { hexToOklch } from "./oklch.mjs";

/** 프리셋을 거른 기준과 같다 — presets.json 의 `rule`. 이 아래는 회색이라 색깔 값이 우연한 숫자다. */
const MIN_CHROMA = 0.05;

const HERE = dirname(fileURLToPath(import.meta.url));
/** 번들(dist/cli.js)에서도 소스(scripts/color/cli.mjs)에서도 패키지 루트를 찾는다. */
const PKG_ROOT = [join(HERE, ".."), join(HERE, "..", "..")].find((d) =>
  existsSync(join(d, "styles", "themes")),
);

const argv = process.argv.slice(2);
if (argv[0] === "theme") argv.shift(); // `npx @nui-kit/react theme --preset 42` 꼴도 받는다
const flag = (name) => argv.includes(`--${name}`);
const arg = (name) => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 ? argv[i + 1] : undefined;
};

const usage = `nui-theme — @nui-kit/react 브랜드 색 고르기

  npx nui-theme --preset <번호>        준비된 프리셋 중 하나. 문서 사이트의 번호
  npx nui-theme --accent <#hex>        목록에 없는 색. 6자리 hex

  --out <경로>    만들 파일. 기본 ./nui-theme.css (있으면 덮어쓴다)
  --no-apply      루트 layout 에 import 를 넣지 않는다

성공하면 파일을 만들고 app/layout 에 import 한 줄을 넣는다 (예: import "../nui-theme.css").
기준에 못 미치는 색이면 이유를 찍고 아무것도 바꾸지 않는다.`;

/** 종료 코드 — 값의 뜻은 공개 API 라 바꾸지 않는다. 새 실패 꼴은 새 값으로 더한다. */
const EXIT_INPUT = 1;
const EXIT_FILE = 2;

/** 이 입력으로는 만들 수 없다 — 명령 줄을 고치거나 다른 색을 고르면 된다 */
function fail(message) {
  console.error(`✗ ${message}`);
  process.exit(EXIT_INPUT);
}

/** 파일을 읽거나 쓰지 못했다 — 입력이 아니라 자리(폴더, 권한, 설치)를 고치면 된다 */
function failFile(message, error) {
  console.error(`✗ ${message}${error?.code ? ` (${error.code})` : ""}`);
  process.exit(EXIT_FILE);
}

if (flag("help")) {
  console.log(usage);
  process.exit(0);
}
if (argv.length === 0) {
  console.error(usage);
  process.exit(EXIT_INPUT);
}

// 모르는 옵션은 지금처럼 무시하되 알린다 — 오타 난 `--no-aply` 가 조용히 layout 을 고치지 않게.
// 실패로 바꾸면 되던 명령이 멈추므로, 바꾸려면 한 판 앞서 이 경고에 예고를 싣는다(README 「버전 정책」).
const VALUED = new Set(["--preset", "--accent", "--out"]);
const KNOWN = new Set([...VALUED, "--no-apply", "--help"]);
const unknown = argv.filter(
  (a, i) => !KNOWN.has(a) && !(i > 0 && VALUED.has(argv[i - 1])),
);
if (unknown.length > 0) {
  console.error(
    `⚠ 모르는 옵션이라 무시했다: ${unknown.join(" ")}. --help 로 사용법을 본다.`,
  );
}

if (!PKG_ROOT) {
  failFile("패키지 안의 styles/themes 를 찾지 못했다. 설치가 깨졌다.");
}

const out = resolve(arg("out") ?? "nui-theme.css");
const presetArg = arg("preset");
const accentArg = arg("accent");
if (presetArg && accentArg) fail("--preset 과 --accent 는 하나만 준다.");

// ── 1. 검사를 전부 끝낸다. 여기서 실패하면 아무것도 쓰지 않는다 ─────────────────────
let css;
let summary;
const notes = [];

if (presetArg) {
  const n = Number(presetArg);
  const src = join(PKG_ROOT, "styles", "themes", themeFileName(n));
  if (!Number.isInteger(n) || !existsSync(src)) {
    fail(
      `프리셋 ${presetArg} 번이 없다. 번호는 문서 사이트 「브랜드 색 고르기」에서 본다.`,
    );
  }
  css = readFileSync(src, "utf8");
  summary = `프리셋 ${n}`;
} else if (accentArg) {
  const hex = (
    accentArg.startsWith("#") ? accentArg : `#${accentArg}`
  ).toLowerCase();
  if (!/^#[0-9a-f]{6}$/.test(hex)) {
    fail(`"${accentArg}" 은 6자리 hex 가 아니다. 예: --accent "#b1002a"`);
  }
  const { C } = hexToOklch(hex);
  if (C < MIN_CHROMA) {
    fail(
      `${hex} 는 회색에 가깝다 (선명함 ${C.toFixed(3)} < ${MIN_CHROMA}). ` +
        "색깔 값이 우연한 숫자라 화면 전체가 엉뚱한 색조로 물든다. 더 선명한 색을 고른다.",
    );
  }
  const result = generate(hex);
  const g = checkTheme(result);
  if (g.fails.length > 0) {
    console.error(
      `✗ ${hex} 는 브랜드 색이 될 수 없다. 프리셋과 같은 기준이다.`,
    );
    for (const f of g.fails) console.error(`   ${f.message}`);
    console.error(
      "   파일은 만들지 않았다. 이전에 만든 파일이 있으면 그대로다.",
    );
    process.exit(1);
  }
  const { version } = JSON.parse(
    readFileSync(join(PKG_ROOT, "package.json"), "utf8"),
  );
  css = toCss(result, { compact: true, version });
  summary = hex;
  for (const theme of ["light", "dark"]) {
    const t = result[theme];
    notes.push(
      `   ${theme.padEnd(5)} 채움 ${t.brand[9]} 위 글자 ${t.contrast} ${t.contrastRatio}:1` +
        ` · 보조 ${t.secondary[9]} 위 글자 ${t.secondaryContrastRatio}:1`,
    );
  }
  for (const i of g.infos) {
    notes.push(
      `   ⓘ ${i.theme.padEnd(5)} 9번이 ${i.from} 가 아니라 ${i.to} 다 — ${i.reason}. ` +
        "페이지 배경과 구분되지 않아 같은 색조의 가장 가까운 채움이 앉았다",
    );
  }
} else {
  fail(
    "--preset <번호> 또는 --accent <#hex> 가 필요하다. --help 로 사용법을 본다.",
  );
}

// ── 2. layout 계획 — 쓰기 전에 읽고, 쓸 수 있는지까지 본다. 여기서 실패하면 아무것도 쓰지 않는다 ──
/** layout(`from`) 기준의 테마 파일 경로 */
const themePathFrom = (from) => {
  const rel = relative(dirname(from), out).split("\\").join("/");
  return rel.startsWith(".") ? rel : `./${rel}`;
};

function findRootLayouts() {
  const found = [];
  for (const dir of ["app", join("src", "app")]) {
    for (const ext of ["tsx", "jsx", "js"]) {
      const p = resolve(dir, `layout.${ext}`);
      if (existsSync(p)) found.push(p);
    }
  }
  return found;
}

const layouts = findRootLayouts();
const noApply = flag("no-apply");
const layout = layouts.length === 1 ? layouts[0] : undefined;
const themePath = layout ? themePathFrom(layout) : `./${basename(out)}`;
const shown = layout ? relative(process.cwd(), layout) : "";
/** layout 원문. layout 이 하나가 아니거나, `--no-apply` 인데 읽지 못했으면 undefined */
let layoutSrc;
if (layout) {
  try {
    layoutSrc = readFileSync(layout, "utf8");
    if (!noApply) accessSync(layout, constants.W_OK);
  } catch (error) {
    // `--no-apply` 는 layout 을 안내에만 쓴다. 못 읽으면 일반 안내로 간다
    if (!noApply) {
      failFile(
        `${shown} 을 읽거나 쓸 수 없어 멈췄다. 아무것도 바꾸지 않았다. --no-apply 로 부르면 테마 파일만 만든다.`,
        error,
      );
    }
  }
}

/** 이 명령이 만든 테마 파일인가. 읽지 못하는 파일은 아닌 것으로 본다 */
function isThemeFile(file) {
  try {
    return isThemeCss(readFileSync(file, "utf8"));
  } catch {
    return false;
  }
}

/** layout 이 부르는 이 CSS 는 무엇인가 — 지금 만드는 테마, 이름을 바꾸기 전에 만든 테마, 내 CSS, 모름 */
function roleOfCss(path) {
  const location = locateCssImport(path, {
    layout,
    rootDir: process.cwd(),
    out,
    isClientLayout: hasUseClient(layoutSrc),
  });
  if (location.kind === "unknown") return "unknown";
  if (location.kind === "package") return "other";
  if (location.file === out) return "theme";
  return isThemeFile(location.file) ? "oldTheme" : "other";
}

/** layout 이 부르는 CSS 의 경로(적힌 글자 그대로)와 그 구실 */
const cssImports =
  layoutSrc === undefined
    ? []
    : cssImportPaths(layoutSrc).map((path) => ({
        path,
        role: roleOfCss(path),
      }));
const cssPathsOf = (role) =>
  cssImports.filter((css) => css.role === role).map((css) => css.path);
const oldThemes = cssPathsOf("oldTheme");
/** 옛 테마의 파일 이름들. 한 파일을 별칭과 상대 경로로 다 불러도 한 번만 알린다 */
const oldThemeNames = [...new Set(oldThemes.map((path) => basename(path)))];
/** 테마 import 를 제자리에 둔 layout. layout 을 읽지 않았으면 undefined */
const placed =
  layoutSrc === undefined
    ? undefined
    : placeThemeImport(layoutSrc, {
        themePath,
        writtenThemePaths: cssPathsOf("theme"),
        oldThemePaths: oldThemes,
      });
/** 안내에 보일 테마 줄 */
const line = placed?.line ?? themeImport(themePath);
/** layout 에 할 일. 넣지 않을 때는 undefined */
const plan = noApply ? undefined : placed;

// ── 3. 쓴다 ────────────────────────────────────────────────────────────────────
const existed = existsSync(out);
try {
  writeFileSync(out, css, "utf8");
} catch (error) {
  failFile(
    `${out} 에 쓰지 못했다. 폴더가 있는지, 쓸 수 있는지 본다. 아무것도 바꾸지 않았다.`,
    error,
  );
}
if (plan && plan.action !== "kept") {
  try {
    writeFileSync(layout, plan.next, "utf8");
  } catch (error) {
    // 2 에서 쓸 수 있음을 봤으니 그 사이에 바뀐 경우뿐이다. 테마 파일은 이미 썼다
    failFile(
      `${shown} 에 쓰지 못해 import 를 넣지 않았다. 테마 파일 ${out} 은 만들었다. 직접 넣는다: ${line}`,
      error,
    );
  }
}

// ── 4. 알린다 — 한 일과 넣을 줄은 stdout, 하려다 못 한 일은 stderr(경고, exit 0) ──────────
console.log(`✅ ${summary} → ${out}${existed ? " (덮어썼다)" : ""}`);
for (const note of notes) console.log(note);
const PLACE_HINT =
  "  패키지 프리셋을 import 하고 있으면 테마 줄은 그 줄 뒤, 내 CSS 앞에 둔다.";
if (noApply) {
  // 넣지는 않되 경로와 자리는 정확히 — layout 을 읽었으면 그 파일의 킷 import 와 옛 테마 import 들 뒤에 보인다.
  // 제자리에 둔 글에서 뽑아야 프리셋과 한 줄이던 테마가 프리셋 앞에 한 번 더 보이지 않는다
  const anchorLines = placed ? anchorImportLines(placed.next, oldThemes) : [];
  const before = anchorLines.length > 0 ? anchorLines : [INDEX_IMPORT];
  console.log(
    `\n루트 layout 에서 라이브러리 CSS 뒤에 불러온다${layout ? ` (${shown} 기준)` : ""}.`,
  );
  for (const l of [...before, line]) console.log(`  ${l}`);
  if (layoutSrc === undefined) console.log(PLACE_HINT);
} else if (!plan) {
  console.error(
    layouts.length === 0
      ? "\n루트 layout(app/layout.tsx · src/app/layout.tsx)을 찾지 못해 import 를 넣지 않았다. 직접 넣는다."
      : `\n루트 layout 이 ${layouts.length}개라 어느 것인지 몰라 넣지 않았다 (${layouts.map((l) => relative(process.cwd(), l)).join(", ")}). 직접 넣는다.`,
  );
  console.error(`  ${INDEX_IMPORT}\n  ${line}\n${PLACE_HINT}`);
} else if (plan.action === "kept") {
  console.log(`\n${shown} 에 import 가 이미 있다. 그대로 둔다.`);
} else if (plan.action === "moved") {
  const passed = [
    ...(hasKitImport(layoutSrc)
      ? ["마지막 @nui-kit/react/styles/ import"]
      : []),
    ...oldThemeNames.map((name) => `${name} import`),
  ];
  console.log(
    `\n${shown} 의 테마 import 를 ${passed.join(" 와 ")} 뒤로 옮겼다.\n  ${line}`,
  );
} else {
  console.log(`\n${shown} 에 import 를 넣었다.\n  ${line}`);
}
/** 이 테마가 뒤에 와서 색이 더 쓰이지 않는 파일들 — 프리셋과 옛 테마 */
const overridden =
  layoutSrc === undefined ? [] : [...presetFiles(layoutSrc), ...oldThemeNames];
for (const file of overridden) {
  // `--no-apply` 는 아직 넣지 않았다. 넣기 전에 지우면 색이 사라진다
  const removable = noApply
    ? `${basename(out)} import 줄을 넣은 다음에는 ${file} import 줄을 지워도 된다.`
    : `${file} import 줄은 이제 지워도 된다.`;
  console.log(`  ${removable} 뒤에 오는 ${basename(out)} 의 색이 쓰인다.`);
}
for (const path of cssPathsOf("unknown")) {
  // `--no-apply` 는 아직 넣지 않았다. 넣기 전에 지우면 색이 사라진다
  const remedy = noApply ? "새 줄을 넣고 그 줄을 지운다" : "그 줄을 지운다";
  console.error(
    `⚠ ${shown} 의 import "${path}" 가 어느 파일인지 찾지 못했다. ` +
      `nui-theme 이 만든 테마 파일이면 ${remedy}. 남아 있으면 고른 색이 안 나올 수 있다.`,
  );
}
