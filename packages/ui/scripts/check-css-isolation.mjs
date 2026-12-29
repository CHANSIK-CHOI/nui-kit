#!/usr/bin/env node
/**
 * 빌드된 CSS 가 "소비자 프로젝트를 오염시키지 않는다"는 이 라이브러리의 1원칙을
 * 실제로 지키고 있는지 검사한다.
 *
 * 사람이 눈으로 보고 놓치는 종류의 실수(프리픽스 누락, 전역 셀렉터 유입)를
 * 기계가 잡는다. 규칙 문서로 적어두는 대신 여기서 강제한다.
 *
 * 7) fallback 없이 참조한 `var(--nui-…)` 는 18 장 어딘가에 정의돼 있어야 한다. scss `v()` 는 이름을
 *    확인하지 않으므로 오타 하나면 그 속성이 브라우저에서 조용히 초기값이 된다. `--selftest` 로 검출력.
 *    못 보는 것 — JS 인라인 style 로만 넣는 변수는 CSS 정의나 fallback 이 있어야 이 검사를 지난다.
 * 8) container 이름도 전역이다. `card` 처럼 흔한 이름이면 프로젝트의 `@container card` 가 킷 상자를 재고,
 *    킷의 규칙이 프로젝트 상자를 잰다. `--selftest` 로 검출력.
 *    못 보는 것 — 이름 없는 `@container (…)` 와 `var()` 로 넣은 이름.
 */
import { readdirSync, readFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { onExitReceipt } from "../../../.github/scripts/lib/script-kit.mjs";

const PREFIX = "nui";
// ⚠️ import.meta.url 을 직접 pathname 으로 쓰면 한글 경로가 percent-encoding 되어 깨진다.
const STYLES_DIR = join(
  dirname(fileURLToPath(import.meta.url)),
  "..",
  "styles",
);
/** 전역 태그 셀렉터가 허용되는 유일한 파일 (opt-in reset) */
const GLOBAL_SELECTOR_ALLOWLIST = new Set(["preflight.css"]);
/** 변수 선언만 담아야 하는 파일 */
const DECLARATION_ONLY = new Set(["tokens.css"]);

const TAG_SELECTORS =
  "html|body|a|p|ul|ol|li|dl|dt|dd|table|tr|td|th|form|fieldset|legend|" +
  "input|button|select|textarea|label|img|svg|h1|h2|h3|h4|h5|h6|main|" +
  "header|footer|section|article|aside|nav|span|div";

const VAR_DEF = /[{;]\s*(--nui-[A-Za-z0-9_-]+)\s*:/g;
// CSS 함수 이름(var)은 대소문자를 가리지 않고, 사용자 정의 속성 이름(--nui-…)은 가린다 — 그래서 i 플래그 없이 함수 이름 자리만 넓힌다.
const VAR_REF_NO_FALLBACK = /[vV][aA][rR]\(\s*(--nui-[A-Za-z0-9_-]+)\s*\)/g;

/**
 * 7) fallback 없는 `var(--nui-…)` 참조 가운데 어느 파일에도 정의가 없는 것.
 * 정의는 모든 파일을 합친 집합이다 — 컴포넌트 CSS 가 tokens.css 의 정의를 쓴다. 주석은 먼저 걷는다.
 * @param {{ file: string, css: string }[]} sources
 * defs · refs(영수증 키도 같다)는 서로 다른 이름의 수다(같은 이름을 여러 번 써도 하나).
 * @returns {{ problems: string[], defs: number, refs: number }}
 */
function undefinedVarProblems(sources) {
  const stripped = sources.map(({ file, css }) => ({
    file,
    css: css.replace(/\/\*[\s\S]*?\*\//g, ""),
  }));
  const defined = new Set();
  for (const { css } of stripped) {
    for (const m of css.matchAll(VAR_DEF)) defined.add(m[1]);
  }
  const out = [];
  const referenced = new Set();
  for (const { file, css } of stripped) {
    const missing = new Set();
    for (const m of css.matchAll(VAR_REF_NO_FALLBACK)) {
      referenced.add(m[1]);
      if (!defined.has(m[1])) missing.add(m[1]);
    }
    for (const name of missing) {
      out.push(
        `${file}: 정의 없는 CSS 변수 참조 var(${name}) — fallback 이 없어 브라우저에서 초기값이 된다`,
      );
    }
  }
  return { problems: out, defs: defined.size, refs: referenced.size };
}

// 이름 자리에 오지만 이름이 아닌 낱말
const NOT_CONTAINER_NAMES = new Set([
  "none",
  "not",
  "and",
  "or",
  "inherit",
  "initial",
  "unset",
  "revert",
  "revert-layer",
]);

/**
 * 8) `container` · `container-name` 선언과 `@container` 가 쓰는 이름 가운데 프리픽스 없는 것.
 * `style(…)` · `scroll-state(…)` 처럼 괄호가 바로 붙은 낱말은 이름이 아니라 조건 함수다.
 * @param {{ file: string, css: string }} source
 * @returns {{ problems: string[], names: string[] }}
 */
function containerNameProblems({ file, css }) {
  const code = css.replace(/\/\*[\s\S]*?\*\//g, "");
  const names = new Set();
  const add = (text) => {
    for (const m of text.matchAll(/(?:^|\s)(-{0,2}[a-zA-Z_][\w-]*)(?![\w(-])/g))
      if (!NOT_CONTAINER_NAMES.has(m[1].toLowerCase())) names.add(m[1]);
  };
  // 축약형은 `/` 앞이 이름이다. 이름은 여럿일 수 있다
  for (const m of code.matchAll(
    /[{;]\s*container(?:-name)?\s*:\s*([^;}/!]+)/gi,
  ))
    add(m[1]);
  for (const m of code.matchAll(/@container\s+([a-zA-Z_-][\w-]*)(?![\w(-])/gi))
    add(m[1]);
  return {
    problems: [...names]
      .filter((name) => !name.startsWith(`${PREFIX}-`))
      .map((name) => `${file}: 프리픽스 없는 container 이름 ${name}`),
    names: [...names],
  };
}

// 검출력 시험 — `--selftest` (scripts.md §4). 변수 참조 12 사례(위반 5 · 함정 3 · 통과 4)와
// container 이름 11 사례(위반 5 · 함정 3 · 통과 3). 하나라도 어긋나면 exit 1.
// 사례 꼴 [label, sources, want] — want 는 문제 수. styles/ 있음 확인보다 먼저 돈다.
if (process.argv.includes("--selftest")) {
  const cases = [
    [
      "위반 오타",
      [
        {
          file: "a.css",
          css: ":root{--nui-text-primary:#000}.nui-a{color: var(--nui-text-primay);}",
        },
      ],
      1,
    ],
    [
      "위반 fallback 안쪽 오타",
      [
        {
          file: "a.css",
          css: ".nui-a{--nui-_button-main:red;background:var(--nui-button-bg, var(--nui-_button-mian))}",
        },
      ],
      1,
    ],
    [
      "위반 괄호 안 공백",
      [
        {
          file: "a.css",
          css: ":root{--nui-text-primary:#000}.nui-a{color: var( --nui-text-primay );}",
        },
      ],
      1,
    ],
    [
      "위반 대문자 함수 이름",
      [
        {
          file: "a.css",
          css: ":root{--nui-text-primary:#000}.nui-a{color: VAR(--nui-text-primay);}",
        },
      ],
      1,
    ],
    [
      "위반 fallback 안쪽 섞인 대소문자",
      [
        {
          file: "a.css",
          css: ".nui-a{--nui-_button-main:red;background:var(--nui-button-bg, Var(--nui-_button-mian))}",
        },
      ],
      1,
    ],
    [
      "함정 주석 속 정의만",
      [{ file: "a.css", css: "/* --nui-x: red; */.nui-a{color:var(--nui-x)}" }],
      1,
    ],
    [
      "함정 주석 속 참조",
      [{ file: "a.css", css: ".nui-a{color:red}/* var(--nui-text-danger) */" }],
      0,
    ],
    [
      "함정 앞이 같은 이름",
      [
        {
          file: "a.css",
          css: ":root{--nui-text-primary-hover:#111}.nui-a{color:var(--nui-text-primary)}",
        },
      ],
      1,
    ],
    [
      "통과 같은 파일 정의",
      [
        {
          file: "a.css",
          css: ":root{--nui-text-primary:#000}.nui-a{color:var(--nui-text-primary)}",
        },
      ],
      0,
    ],
    [
      "통과 다른 파일 정의",
      [
        { file: "tokens.css", css: ":root{--nui-text-primary:#000}" },
        {
          file: "button.css",
          css: ".nui-button{color:var(--nui-text-primary)}",
        },
      ],
      0,
    ],
    [
      "통과 공개 훅 fallback",
      [
        {
          file: "a.css",
          css: ".nui-a{--nui-_button-main:red;background:var(--nui-button-bg, var(--nui-_button-main))}",
        },
      ],
      0,
    ],
    [
      "통과 테마 셀렉터 안 정의",
      [
        { file: "tokens.css", css: ".nui-theme-dark{--nui-x:#fff}" },
        { file: "a.css", css: ".nui-a{color:var(--nui-x)}" },
      ],
      0,
    ],
  ];
  /** [label, css, want] */
  const containerCases = [
    ["위반 축약형", ".nui-a{container:card/inline-size}", 1],
    ["위반 container-name", ".nui-a{container-name:card}", 1],
    ["위반 이름 둘 가운데 하나", ".nui-a{container-name:nui-a card}", 1],
    ["위반 @container", "@container card (min-width: 1px){.nui-a{top:0}}", 1],
    ["위반 @container 뒤 not", "@container card not (width>1px){.nui-a{}}", 1],
    ["함정 앞이 같은 이름", ".nui-a{container:nuipage/inline-size}", 1],
    ["함정 주석 속 이름", ".nui-a{top:0}/* {container:card/size} */", 0],
    [
      "함정 이름 없는 조건",
      "@container (min-width: 1px){.nui-a{}}@container not (width>1px){.nui-a{}}@container style(--nui-x: 1){.nui-a{}}",
      0,
    ],
    [
      "통과 축약형과 @container",
      ".nui-page{container:nui-page/inline-size}@container nui-page (min-width: 768px){.nui-a{top:0}}",
      0,
    ],
    ["통과 종류만", ".nui-a{container-type:inline-size}", 0],
    ["통과 none", ".nui-a{container:none;container-name:none}", 0],
  ];
  let bad = 0;
  const results = [
    ...cases.map(([label, sources, want]) => [
      label,
      undefinedVarProblems(sources).problems.length,
      want,
    ]),
    ...containerCases.map(([label, css, want]) => [
      `container ${label}`,
      containerNameProblems({ file: "a.css", css }).problems.length,
      want,
    ]),
  ];
  for (const [label, got, want] of results) {
    const ok = got === want;
    if (!ok) bad += 1;
    console.log(`  ${ok ? "✅" : "❌"} ${label} — 검출 ${got} (기대 ${want})`);
  }
  console.log(
    `RECEIPT check-css-isolation selftest cases=${results.length} failed=${bad} exit=${bad ? 1 : 0}`,
  );
  process.exit(bad ? 1 : 0);
}

const problems = [];
// 영수증 — 어느 길로 끝나든 마지막 줄. 없으면 끝까지 안 돈 것이다 (2026-09-11 · 품질 게이트 규칙)
let receiptFiles = 0;
let varDefs = 0;
let varRefs = 0;
const containerNames = new Set();
onExitReceipt("check-css-isolation", () => ({
  files: receiptFiles,
  problems: problems.length,
  defs: varDefs,
  refs: varRefs,
  containers: containerNames.size,
}));

function check(file, css) {
  receiptFiles++;
  // 1) 클래스 셀렉터는 전부 프리픽스가 붙어야 한다.
  //    ('.' 앞이 영숫자인 경우는 `@layer nui.tokens` 같은 레이어 이름이므로 제외)
  const classes = new Set();
  for (const m of css.matchAll(
    /(^|[^A-Za-z0-9_-])(\.[a-zA-Z_][a-zA-Z0-9_-]*)/g,
  )) {
    classes.add(m[2]);
  }
  for (const cls of classes) {
    if (!cls.startsWith(`.${PREFIX}-`)) {
      problems.push(`${file}: 프리픽스 없는 클래스 셀렉터 ${cls}`);
    }
  }

  // 2) CSS 변수(선언·참조)는 전부 프리픽스가 붙어야 한다.
  const vars = new Set();
  for (const m of css.matchAll(/[{;]\s*(--[a-zA-Z0-9_-]+)\s*:/g))
    vars.add(m[1]);
  for (const m of css.matchAll(/[vV][aA][rR]\(\s*(--[a-zA-Z0-9_-]+)/g))
    vars.add(m[1]);
  for (const name of vars) {
    if (!name.startsWith(`--${PREFIX}-`)) {
      problems.push(`${file}: 프리픽스 없는 CSS 변수 ${name}`);
    }
  }

  // 3) 전역 태그 셀렉터는 preflight.css 에만 존재해야 한다.
  if (!GLOBAL_SELECTOR_ALLOWLIST.has(file)) {
    const globalRe = new RegExp(
      `(^|[{}])\\s*(\\*|${TAG_SELECTORS})\\s*[,{]`,
      "g",
    );
    for (const m of css.matchAll(globalRe)) {
      problems.push(
        `${file}: 전역 태그 셀렉터 '${m[2]}' — 소비자 프로젝트를 오염시킨다`,
      );
    }
  }

  // 4) 모든 CSS 는 @layer 안에 있어야 한다 (소비자 CSS 가 항상 우선하도록).
  if (!css.includes(`@layer ${PREFIX}`)) {
    problems.push(`${file}: @layer ${PREFIX}.* 선언 없음`);
  }

  // 5) @keyframes 이름은 전역이다 — @layer 로 격리되지 않으므로 프리픽스가 붙어야 한다.
  //    소비자의 `spin` 과 이름이 같으면 나중에 선언된 쪽이 양쪽 애니메이션을 바꾼다.
  for (const m of css.matchAll(
    /@(?:-webkit-)?keyframes\s+([a-zA-Z_][a-zA-Z0-9_-]*)/g,
  )) {
    if (!m[1].startsWith(`${PREFIX}-`)) {
      problems.push(`${file}: 프리픽스 없는 @keyframes ${m[1]}`);
    }
  }

  // 6) tokens.css 는 값 선언만 — 어떤 셀렉터에도 스타일을 적용하지 않아야 한다.
  if (DECLARATION_ONLY.has(file) && classes.size > 0) {
    problems.push(
      `${file}: 변수 전용 파일인데 클래스 셀렉터가 있다 (${[...classes].join(", ")})`,
    );
  }
}

if (!existsSync(STYLES_DIR)) {
  console.error(
    "❌ styles/ 가 없다. 먼저 `npm run build:styles` 를 실행할 것.",
  );
  process.exit(1);
}

const files = readdirSync(STYLES_DIR).filter((f) => f.endsWith(".css"));
if (files.length === 0) {
  console.error("❌ styles/ 에 CSS 가 없다.");
  process.exit(1);
}

const sources = files.map((file) => ({
  file,
  css: readFileSync(join(STYLES_DIR, file), "utf8"),
}));
for (const { file, css } of sources) check(file, css);

// 8) container 이름 — 글자 클래스가 nui-page 를 쓰므로 0 이면 정규식이 늙은 것이다 (scripts.md §2)
for (const source of sources) {
  const found = containerNameProblems(source);
  for (const name of found.names) containerNames.add(name);
  problems.push(...found.problems);
}
if (containerNames.size === 0)
  problems.push("8) container 이름을 0 개 셌다 — 정규식이 늙었다");

// 7) 정의 없는 CSS 변수 참조 — 정의나 참조가 0 이면 정규식이 늙은 것이다 (scripts.md §2)
const varResult = undefinedVarProblems(sources);
varDefs = varResult.defs;
varRefs = varResult.refs;
problems.push(...varResult.problems);
if (varDefs === 0)
  problems.push("7) CSS 변수 정의를 0 개 셌다 — 정규식이 늙었다");
if (varRefs === 0)
  problems.push("7) fallback 없는 CSS 변수 참조를 0 개 셌다 — 정규식이 늙었다");

if (problems.length > 0) {
  console.error("❌ CSS 격리 검사 실패\n");
  for (const p of problems) console.error("  - " + p);
  console.error(
    `\n총 ${problems.length}건. 격리 원칙 — 클래스와 container 이름은 nui- 프리픽스 · CSS 는 @layer nui.* 안 · 전역 셀렉터 금지 · fallback 없는 var() 는 정의가 있어야 한다.`,
  );
  process.exit(1);
}

console.log(`✅ CSS 격리 검사 통과 (${files.length}개 파일)`);
