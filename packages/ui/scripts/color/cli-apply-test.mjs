#!/usr/bin/env node
/**
 * `nui-theme` 이 루트 layout 에 넣는 테마 import 의 **자리** 시험 — 임시 폴더의 layout 에 명령을 돌려 본다.
 *
 *   node scripts/color/cli-apply-test.mjs              소스 cli.mjs 와 번들 dist/cli.js 둘 다
 *   node scripts/color/cli-apply-test.mjs --selftest   layout 판정 함수의 검출력
 *
 * 못 보던 것 — 패키지 프리셋을 import 한 layout 에서 테마 줄이 프리셋 **앞**에 들어갔다. 둘 다 레이어 밖
 * `:root{}` 라 프리셋이 이겨 고른 색이 조용히 안 먹었다(exit 0, 경고 없음). 생성 바이트, 패키지 쓰기,
 * 종료 코드는 `check-cli-bundle.mjs` 가 보고, 이 시험은 `verify:cli` 안에서 그 뒤에 돈다. 종료 코드와
 * 출력 자리의 단언은 그쪽과 같은 `judge` 를 쓴다.
 *
 * 시나리오는 동시에 돌린다. 명령을 백 번 넘게 불러 하나씩이면 이것만 20초를 넘고, 명령이 멈추는 결함이면
 * RUN_TIMEOUT_MS 가 부른 수만큼 쌓인다.
 *
 * 임시 폴더는 os.tmpdir() 아래에 만들고 끝나거나 끊기면 지운다. 패키지 폴더에는 아무것도 남기지 않는다.
 */
import { spawn } from "node:child_process";
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { availableParallelism, tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { onExitReceipt } from "../../../../.github/scripts/lib/script-kit.mjs";
import { judge } from "../cli-contract.mjs";

const SELFTEST = process.argv.includes("--selftest");
const PKG = join(dirname(fileURLToPath(import.meta.url)), "..", "..");

let checks = 0;
let runs = 0;
let skipped = 0;
let failures = 0;
onExitReceipt(`cli-apply-test${SELFTEST ? "-selftest" : ""}`, () => ({
  checks,
  runs,
  skipped,
  failures,
}));

const INDEX = `import "@nui-kit/react/styles/index.css";`;
const PRESET = `import "@nui-kit/react/styles/themes/preset-42.css";`;
const THEME = `import "../nui-theme.css";`;
const THEME_COMMENTED = `${THEME} // 브랜드`;
const HOOKS = `import "../nui-hooks.css";`;
const BODY = "\nexport default function L({ children }) { return children; }\n";

const layoutOf = (...imports) => `${imports.join("\n")}\n${BODY}`;
const crlf = (src) => src.replaceAll("\n", "\r\n");

const ACCENT = ["--accent", "#1d4ed8"];
const NO_APPLY = ["--preset", "7", "--no-apply"];
const NOTICE =
  "  preset-42.css import 줄은 이제 지워도 된다. 뒤에 오는 nui-theme.css 의 색이 쓰인다.";
const PLACE_HINT = "패키지 프리셋을 import 하고 있으면";

const GEIST = `import {\n  Geist,\n} from "next/font/google";`;
const GEIST_COMMENTED = `import {\n  Geist, // it's "main"\n} from "next/font/google";`;
const UNCLOSED_IMPORT = `import {\n${"  Geist, // it's\n".repeat(5000)}`;

const BRAND = `import "../brand.css";`;
const TO_BRAND = [...ACCENT, "--out", "brand.css"];
/** 0.2.0 이 만든 테마 파일의 머리 주석 꼴 */
const OLD_THEME_CSS =
  "/* @nui-kit/react@0.2.0 — 브랜드 색 #b1002a. 자동 생성. 손으로 고치지 말 것 */\n:root{}\n";
const OLD_NOTICE =
  "  nui-theme.css import 줄은 이제 지워도 된다. 뒤에 오는 brand.css 의 색이 쓰인다.";

const ALIAS_THEME = `import "@/nui-theme.css";`;
/** `@/*` 를 이 자리들로 푸는 설정 파일 */
const aliasConfig = (...targets) =>
  JSON.stringify({ compilerOptions: { paths: { "@/*": targets } } });
const TSCONFIG = { "tsconfig.json": aliasConfig("./*") };
const MY_CSS = ":root{}\n";
const UNKNOWN_ALIAS_WARNING =
  '⚠ app/layout.tsx 의 import "@/nui-theme.css" 가 어느 파일인지 찾지 못했다. nui-theme 이 만든 테마 파일이면 그 줄을 지운다. 남아 있으면 고른 색이 안 나올 수 있다.\n';
const SWIPER = `import "swiper/swiper.css";`;

const HASH_THEME = `import "#theme.css";`;
/** 알림은 파일 이름이 아니라 layout 에 적힌 경로의 끝 이름으로 부른다 */
const HASH_NOTICE = OLD_NOTICE.replace("nui-theme.css", "#theme.css");
/** `#theme.css` 를 조건마다 다른 파일로 보내는 package.json. 조건은 적은 차례대로 본다 */
const hashThemeImports = (conditions) => ({
  "package.json": JSON.stringify({ imports: { "#theme.css": conditions } }),
});
/** 옛 테마와 내 CSS. 조건이 어느 쪽을 골랐는지 가린다 */
const OLD_THEME_AND_MY_CSS = {
  "nui-theme.css": OLD_THEME_CSS,
  "other.css": MY_CSS,
};

const USE_CLIENT = `"use client";`;
const BOM = "\uFEFF";
/** 지시어처럼 시작하지만 주석 수천 개 뒤에서 식으로 이어진다 */
const LONG_EXPRESSION = `"use client" ${"/* a */ ".repeat(5000)}\n.length;`;

/** 고친 뒤의 layout 이 기대와 다른 점들. 빈 배열이면 통과 */
function layoutViolations(after, expected) {
  const broken = [];
  const importsOf = (src) =>
    src.split(/\r?\n/).filter((l) => /^\s*import/.test(l));
  const got = importsOf(after).join(" | ");
  const want = importsOf(expected).join(" | ");
  if (got !== want) broken.push(`import 줄이 [${got}], 기대 [${want}]`);
  if (expected.includes("\r\n") && /(?<!\r)\n/.test(after)) {
    broken.push("CRLF 파일에 LF 단독 줄");
  }
  if (broken.length === 0 && after !== expected) {
    broken.push("import 가 아닌 자리의 바이트가 다르다");
  }
  return broken;
}

function check(name, broken) {
  checks++;
  if (broken.length > 0) failures++;
  console.log(
    broken.length > 0 ? `  ❌ ${name} — ${broken.join(" · ")}` : `  ✅ ${name}`,
  );
}

// ── --selftest — 판정 함수에 위반과 통과 사례 ─────────────────────────────────────
if (SELFTEST) {
  const plain = layoutOf(INDEX, PRESET, THEME, HOOKS);
  const commented = layoutOf(INDEX, PRESET, THEME_COMMENTED, HOOKS);
  const noPreset = layoutOf(INDEX, THEME, HOOKS);
  const cases = [
    ["테마가 프리셋 앞", layoutOf(INDEX, THEME, PRESET, HOOKS), plain, false],
    ["고친 순서", layoutOf(INDEX, PRESET, THEME, HOOKS), plain, true],
    ["프리셋 없는 layout", layoutOf(INDEX, THEME, HOOKS), noPreset, true],
    ["테마 줄 2번", layoutOf(INDEX, PRESET, THEME, THEME, HOOKS), plain, false],
    [
      "주석 달린 줄에 주석 없는 테마 줄이 더 있다",
      layoutOf(INDEX, PRESET, THEME_COMMENTED, THEME, HOOKS),
      commented,
      false,
    ],
    [
      "주석 달린 줄이 프리셋 앞",
      layoutOf(INDEX, THEME_COMMENTED, PRESET, HOOKS),
      commented,
      false,
    ],
    [
      "주석 달린 줄이 프리셋 뒤, hooks 앞에 1번",
      layoutOf(INDEX, PRESET, THEME_COMMENTED, HOOKS),
      commented,
      true,
    ],
    [
      "CRLF 파일의 테마 줄만 LF",
      crlf(plain).replace(`${THEME}\r\n`, `${THEME}\n`),
      crlf(plain),
      false,
    ],
    ["본문이 바뀜", plain.replace("children;", "null;"), plain, false],
  ];
  console.log("■ layout 판정 검출력");
  for (const [name, after, expected, wantPass] of cases) {
    const broken = layoutViolations(after, expected);
    const isRight = (broken.length === 0) === wantPass;
    check(
      `${wantPass ? "통과" : "위반"} · ${name}`,
      isRight ? [] : [broken.join(" · ") || "위반을 못 잡았다"],
    );
  }
  process.exit(failures > 0 ? 1 : 0);
}

// ── 시나리오 ─────────────────────────────────────────────────────────────────
// layout 처음 내용(없으면 파일을 안 만든다) · after 기대 내용 · stdout, stderr 는 꼭 있어야 할 글 ·
// noStdout 은 없어야 할 글 · mode 는 layout 권한 · isRepeated 면 한 번 더 부른다 ·
// files 는 layout 말고 미리 둘 파일(경로 → 내용, 폴더가 없으면 만든다) · out 은 만들 테마 파일 이름(기본 nui-theme.css) ·
// firstArgs 는 args 로 부르기 앞서 한 번 부를 인자
const SCENARIOS = [
  {
    name: "A 프리셋을 import 한 layout 이면 테마 줄이 프리셋 뒤, 내 CSS 앞에 온다",
    layout: layoutOf(INDEX, PRESET, HOOKS),
    args: ACCENT,
    after: layoutOf(INDEX, PRESET, THEME, HOOKS),
    stdout: ["import 를 넣었다", NOTICE],
  },
  {
    name: "B 0.2.0 이 프리셋 앞에 넣은 테마 줄은 뒤로 옮긴다",
    layout: layoutOf(INDEX, THEME, PRESET, HOOKS),
    args: ACCENT,
    after: layoutOf(INDEX, PRESET, THEME, HOOKS),
    stdout: ["뒤로 옮겼다", NOTICE],
  },
  {
    name: "C --no-apply 는 layout 을 두고 그 킷 import 들 뒤에 테마 줄을 보인다",
    layout: layoutOf(INDEX, PRESET, HOOKS),
    args: NO_APPLY,
    after: layoutOf(INDEX, PRESET, HOOKS),
    stdout: [
      `  ${INDEX}\n  ${PRESET}\n  ${THEME}\n`,
      "  nui-theme.css import 줄을 넣은 다음에는 preset-42.css import 줄을 지워도 된다. 뒤에 오는 nui-theme.css 의 색이 쓰인다.",
    ],
    noStdout: ["이제 지워도 된다"],
  },
  {
    name: "D 주석 달린 테마 줄은 주석째 옮긴다",
    layout: layoutOf(INDEX, THEME_COMMENTED, PRESET, HOOKS),
    args: ACCENT,
    after: layoutOf(INDEX, PRESET, THEME_COMMENTED, HOOKS),
    stdout: ["뒤로 옮겼다"],
  },
  {
    name: "E 두 번 돌리면 두 번째는 layout 을 바꾸지 않는다",
    layout: layoutOf(INDEX, PRESET, HOOKS),
    args: ACCENT,
    isRepeated: true,
    after: layoutOf(INDEX, PRESET, THEME, HOOKS),
    stdout: ["이미 있다", NOTICE],
  },
  {
    name: "F CRLF layout 에는 CRLF 로 넣는다",
    layout: crlf(layoutOf(INDEX, PRESET, HOOKS)),
    args: ACCENT,
    after: crlf(layoutOf(INDEX, PRESET, THEME, HOOKS)),
    stdout: ["import 를 넣었다"],
  },
  {
    name: "G 작은따옴표에 세미콜론 없는 킷 import 도 알아본다",
    layout: layoutOf(
      `import '@nui-kit/react/styles/index.css'`,
      `import '@nui-kit/react/styles/themes/preset-42.css'`,
      HOOKS,
    ),
    args: ACCENT,
    after: layoutOf(
      `import '@nui-kit/react/styles/index.css'`,
      `import '@nui-kit/react/styles/themes/preset-42.css'`,
      THEME,
      HOOKS,
    ),
    stdout: ["import 를 넣었다", NOTICE],
  },
  {
    name: "H 프리셋 없는 layout 은 index 뒤에 넣고 프리셋을 말하지 않는다",
    layout: layoutOf(INDEX, HOOKS),
    args: ACCENT,
    after: layoutOf(INDEX, THEME, HOOKS),
    stdout: ["import 를 넣었다"],
    noStdout: ["지워도 된다", PLACE_HINT],
  },
  {
    name: "I layout 이 없으면 넣을 줄과 자리를 stderr 로 알린다",
    args: ACCENT,
    hasWarning: true,
    stderr: [INDEX, `import "./nui-theme.css";`, PLACE_HINT],
    noStdout: [PLACE_HINT, INDEX],
  },
  {
    name: "J 읽기 전용 layout 이면 아무것도 쓰지 않고 2 로 끝난다",
    layout: layoutOf(INDEX, PRESET, HOOKS),
    mode: 0o444,
    args: ACCENT,
    exit: 2,
    after: layoutOf(INDEX, PRESET, HOOKS),
    stderr: ["--no-apply"],
  },
  {
    name: "K --no-apply 는 layout 을 읽지 못해도 테마 파일을 만든다",
    layout: layoutOf(INDEX, PRESET, HOOKS),
    mode: 0o000,
    args: NO_APPLY,
    after: layoutOf(INDEX, PRESET, HOOKS),
    stdout: [INDEX, THEME, PLACE_HINT],
  },
  {
    name: "L 테마 줄이 프리셋 앞뒤에 다 있으면 앞의 것만 지운다",
    layout: layoutOf(INDEX, THEME, PRESET, THEME_COMMENTED, HOOKS),
    args: ACCENT,
    after: layoutOf(INDEX, PRESET, THEME_COMMENTED, HOOKS),
    stdout: ["뒤로 옮겼다"],
  },
  {
    name: "M 프리셋 앞의 테마가 다른 import 와 한 줄이면 테마 문장만 떼어 뒤로 옮긴다",
    layout: layoutOf(INDEX, `${THEME} import "./my.css";`, PRESET, HOOKS),
    args: ACCENT,
    after: layoutOf(INDEX, `import "./my.css";`, PRESET, THEME, HOOKS),
    stdout: ["뒤로 옮겼다"],
  },
  {
    name: "N 킷 import 가 없으면 index 줄과 테마 줄을 마지막 import 뒤에 넣는다",
    layout: layoutOf(`import "./my.css";`),
    args: ACCENT,
    after: layoutOf(`import "./my.css";`, INDEX, THEME),
    stdout: ["import 를 넣었다"],
  },
  {
    name: "O 킷 import 와 내 CSS 가 한 줄이면 그 사이에 넣는다",
    layout: layoutOf(INDEX, `${PRESET} ${HOOKS}`),
    args: ACCENT,
    after: layoutOf(INDEX, PRESET, THEME, HOOKS),
    stdout: ["import 를 넣었다", NOTICE],
  },
  {
    name: "P 킷 import 둘과 내 CSS 가 모두 한 줄이면 마지막 킷 import 뒤에서만 나눈다",
    layout: layoutOf(`${INDEX} ${PRESET} ${HOOKS}`),
    args: ACCENT,
    after: layoutOf(`${INDEX} ${PRESET}`, THEME, HOOKS),
    stdout: ["import 를 넣었다", NOTICE],
  },
  {
    name: "Q 앞에 있던 주석 달린 테마 줄도 한 줄이던 킷 import 와 내 CSS 사이로 옮긴다",
    layout: layoutOf(INDEX, THEME_COMMENTED, `${PRESET} ${HOOKS}`),
    args: ACCENT,
    after: layoutOf(INDEX, PRESET, THEME_COMMENTED, HOOKS),
    stdout: ["뒤로 옮겼다", NOTICE],
  },
  {
    name: "R CRLF layout 의 한 줄은 CRLF 로 나누고 두 번째는 바꾸지 않는다",
    layout: crlf(layoutOf(INDEX, `${PRESET} ${HOOKS}`)),
    args: ACCENT,
    isRepeated: true,
    after: crlf(layoutOf(INDEX, PRESET, THEME, HOOKS)),
    stdout: ["이미 있다", NOTICE],
  },
  {
    name: "S 한 줄에 킷 import 만 둘이고 사이에 주석이 있으면 나누지 않는다",
    layout: layoutOf(`${INDEX} /* 프리셋 */ ${PRESET}`, HOOKS),
    args: ACCENT,
    after: layoutOf(`${INDEX} /* 프리셋 */ ${PRESET}`, THEME, HOOKS),
    stdout: ["import 를 넣었다"],
  },
  {
    name: "T 킷 import 뒤가 줄 끝 주석뿐이면 주석을 떼지 않는다",
    layout: layoutOf(INDEX, `${PRESET} // 설명; import "./x.css";`, HOOKS),
    args: ACCENT,
    after: layoutOf(
      INDEX,
      `${PRESET} // 설명; import "./x.css";`,
      THEME,
      HOOKS,
    ),
    stdout: ["import 를 넣었다", NOTICE],
  },
  {
    name: "U --no-apply 는 킷 import 와 한 줄인 내 CSS 를 테마 앞에 보이지 않는다",
    layout: layoutOf(INDEX, `${PRESET} ${HOOKS}`),
    args: NO_APPLY,
    after: layoutOf(INDEX, `${PRESET} ${HOOKS}`),
    stdout: [`  ${INDEX}\n  ${PRESET}\n  ${THEME}\n`],
    noStdout: [HOOKS],
  },
  {
    name: "V 경로 뒤에 속성이 있는 킷 import 는 속성 뒤에서 나눈다",
    layout: layoutOf(
      `import "@nui-kit/react/styles/index.css" with { type: "css" }; ${HOOKS}`,
    ),
    args: ACCENT,
    after: layoutOf(
      `import "@nui-kit/react/styles/index.css" with { type: "css" };`,
      THEME,
      HOOKS,
    ),
    stdout: ["import 를 넣었다"],
  },
  {
    name: "W 킷 import 뒤에서 여러 줄 주석이 시작하면 테마 줄을 주석 앞에 넣는다",
    layout: layoutOf(`${INDEX} /* 설명`, "이어짐 */", HOOKS),
    args: ACCENT,
    after: layoutOf(INDEX, THEME, "/* 설명", "이어짐 */", HOOKS),
    stdout: ["import 를 넣었다"],
  },
  {
    name: "X 테마가 킷 import 와 한 줄에서 이미 뒤에 있으면 그대로 둔다",
    layout: layoutOf(INDEX, `${PRESET} ${THEME} ${HOOKS}`),
    args: ACCENT,
    after: layoutOf(INDEX, `${PRESET} ${THEME} ${HOOKS}`),
    stdout: ["이미 있다", NOTICE],
  },
  {
    name: "Y 줄 끝 주석 안에 적힌 킷 import 에서는 나누지 않는다",
    layout: layoutOf(INDEX, `import "./a.css" // 옛 줄; ${PRESET} ${HOOKS}`),
    args: ACCENT,
    after: layoutOf(
      INDEX,
      THEME,
      `import "./a.css" // 옛 줄; ${PRESET} ${HOOKS}`,
    ),
    stdout: ["import 를 넣었다"],
    noStdout: ["지워도 된다"],
  },
  {
    name: "Z import 와 주석이 수백 번 이어진 줄이 있어도 끝난다",
    layout: layoutOf(
      `${`import "./a.css"; /* a */ `.repeat(300)}export const a = 1;`,
      INDEX,
      HOOKS,
    ),
    args: ACCENT,
    after: layoutOf(
      `${`import "./a.css"; /* a */ `.repeat(300)}export const a = 1;`,
      INDEX,
      THEME,
      HOOKS,
    ),
    stdout: ["import 를 넣었다"],
  },
  // 테마가 다른 import 와 한 줄
  {
    name: "AA 0.2.0 이 한 줄이던 프리셋과 내 CSS 앞에 넣은 테마는 그 사이로 옮기고 두 번째는 바꾸지 않는다",
    layout: layoutOf(INDEX, `${THEME} ${PRESET} ${HOOKS}`),
    args: ACCENT,
    isRepeated: true,
    after: layoutOf(INDEX, PRESET, THEME, HOOKS),
    stdout: ["이미 있다", NOTICE],
  },
  {
    name: "AB 킷 import 들과 테마와 내 CSS 가 모두 한 줄이면 테마만 마지막 킷 import 뒤로 옮긴다",
    layout: layoutOf(`${INDEX} ${THEME} ${PRESET} ${HOOKS}`),
    args: ACCENT,
    after: layoutOf(`${INDEX} ${PRESET}`, THEME, HOOKS),
    stdout: ["뒤로 옮겼다", NOTICE],
  },
  {
    name: "AC 줄 끝에 있던 테마를 떼면 그 줄 끝에 공백이 남지 않는다",
    layout: layoutOf(`${INDEX} ${THEME}`, PRESET, HOOKS),
    args: ACCENT,
    after: layoutOf(INDEX, PRESET, THEME, HOOKS),
    stdout: ["뒤로 옮겼다", NOTICE],
  },
  {
    name: "AD 프리셋과 한 줄인 테마 말고 뒤에도 테마 줄이 있으면 앞의 문장만 뗀다",
    layout: layoutOf(INDEX, `${THEME} ${PRESET}`, THEME_COMMENTED, HOOKS),
    args: ACCENT,
    after: layoutOf(INDEX, PRESET, THEME_COMMENTED, HOOKS),
    stdout: ["뒤로 옮겼다", NOTICE],
  },
  {
    name: "AE 킷 import 다음 줄에서 테마가 내 CSS 와 한 줄이면 그대로 둔다",
    layout: layoutOf(INDEX, `${THEME} ${HOOKS}`),
    args: ACCENT,
    after: layoutOf(INDEX, `${THEME} ${HOOKS}`),
    stdout: ["이미 있다"],
  },
  {
    name: "AF 프리셋 앞 한 줄에 테마가 둘이면 둘 다 떼고 하나만 뒤에 둔다",
    layout: layoutOf(INDEX, `${THEME} ${THEME}`, PRESET, HOOKS),
    args: ACCENT,
    after: layoutOf(INDEX, PRESET, THEME, HOOKS),
    stdout: ["뒤로 옮겼다", NOTICE],
  },
  {
    name: "AG 떼는 테마 곁의 주석은 그 줄에 남긴다",
    layout: layoutOf(INDEX, `/* 색 */ ${THEME} /* 프리셋 */ ${PRESET}`, HOOKS),
    args: ACCENT,
    after: layoutOf(INDEX, `/* 색 */ /* 프리셋 */ ${PRESET}`, THEME, HOOKS),
    stdout: ["뒤로 옮겼다", NOTICE],
  },
  {
    name: "AH --no-apply 는 프리셋과 한 줄인 테마를 프리셋 앞에 다시 보이지 않는다",
    layout: layoutOf(INDEX, `${THEME} ${PRESET} ${HOOKS}`),
    args: NO_APPLY,
    after: layoutOf(INDEX, `${THEME} ${PRESET} ${HOOKS}`),
    stdout: [`  ${INDEX}\n  ${PRESET}\n  ${THEME}\n`],
  },
  // 킷 import 가 없고 마지막 import 가 한 줄이 아니다
  {
    name: "BA 마지막 import 가 여러 줄이면 그 문장이 끝난 뒤에 넣는다",
    layout: layoutOf(GEIST),
    args: ACCENT,
    after: layoutOf(GEIST, INDEX, THEME),
    stdout: ["import 를 넣었다"],
  },
  {
    name: "BB CRLF layout 의 여러 줄 import 뒤에도 CRLF 로 넣는다",
    layout: crlf(layoutOf(GEIST)),
    args: ACCENT,
    after: crlf(layoutOf(GEIST, INDEX, THEME)),
    stdout: ["import 를 넣었다"],
  },
  {
    name: "BC 여러 줄 import 의 중괄호 안 주석에 따옴표가 있어도 문장 끝을 찾는다",
    layout: layoutOf(GEIST_COMMENTED),
    args: ACCENT,
    after: layoutOf(GEIST_COMMENTED, INDEX, THEME),
    stdout: ["import 를 넣었다"],
  },
  {
    name: "BD 마지막 import 뒤에 줄바꿈 없이 파일이 끝나도 새 줄을 따로 세운다",
    layout: `import "./my.css";`,
    args: ACCENT,
    after: `import "./my.css";\n${INDEX}\n${THEME}\n`,
    stdout: ["import 를 넣었다"],
  },
  {
    name: "BE 줄 머리의 동적 import 는 import 문으로 보지 않는다",
    layout: layoutOf(`import "./my.css";`, "", `import("./late");`),
    args: ACCENT,
    after: layoutOf(
      `import "./my.css";`,
      INDEX,
      THEME,
      "",
      `import("./late");`,
    ),
    stdout: ["import 를 넣었다"],
  },
  {
    name: "BF 세미콜론 없이 속성이 여러 줄인 마지막 import 도 속성 뒤에 넣는다",
    layout: layoutOf(
      `import data from "./a.json" with {`,
      `  type: "json",`,
      "}",
    ),
    args: ACCENT,
    after: layoutOf(
      `import data from "./a.json" with {`,
      `  type: "json",`,
      "}",
      INDEX,
      THEME,
    ),
    stdout: ["import 를 넣었다"],
  },
  {
    name: "BG 마지막 import 뒤에서 여러 줄 주석이 시작하면 새 줄을 주석 앞에 넣는다",
    layout: layoutOf(`import "./my.css"; /* 설명`, "이어짐 */"),
    args: ACCENT,
    after: layoutOf(`import "./my.css";`, INDEX, THEME, "/* 설명", "이어짐 */"),
    stdout: ["import 를 넣었다"],
  },
  {
    name: "BH 닫히지 않은 import 중괄호 뒤에 수천 줄이 있어도 끝난다",
    layout: layoutOf(`import "./my.css";`, UNCLOSED_IMPORT),
    args: ACCENT,
    after: layoutOf(`import "./my.css";`, INDEX, THEME, UNCLOSED_IMPORT),
    stdout: ["import 를 넣었다"],
  },
  // 이름을 바꿔 다시 부른다 — layout 이 앞서 만든 테마도 부른다
  {
    name: "CA 옛 테마를 부르는 layout 이면 새 테마 줄이 옛 줄 뒤에 온다",
    layout: layoutOf(INDEX, THEME, HOOKS),
    files: { "nui-theme.css": OLD_THEME_CSS },
    out: "brand.css",
    args: TO_BRAND,
    after: layoutOf(INDEX, THEME, BRAND, HOOKS),
    stdout: ["import 를 넣었다", OLD_NOTICE],
  },
  {
    name: "CB 옛 테마 뒤에 넣은 다음 두 번째는 layout 을 바꾸지 않는다",
    layout: layoutOf(INDEX, THEME, HOOKS),
    files: { "nui-theme.css": OLD_THEME_CSS },
    out: "brand.css",
    args: TO_BRAND,
    isRepeated: true,
    after: layoutOf(INDEX, THEME, BRAND, HOOKS),
    stdout: ["이미 있다", OLD_NOTICE],
  },
  {
    name: "CC 0.2.0 이 옛 테마 앞에 넣은 새 테마 줄은 뒤로 옮긴다",
    layout: layoutOf(INDEX, BRAND, THEME, HOOKS),
    files: { "nui-theme.css": OLD_THEME_CSS },
    out: "brand.css",
    args: TO_BRAND,
    after: layoutOf(INDEX, THEME, BRAND, HOOKS),
    stdout: [
      "마지막 @nui-kit/react/styles/ import 와 nui-theme.css import 뒤로 옮겼다",
      OLD_NOTICE,
    ],
  },
  {
    name: "CD 옛 테마가 내 CSS 와 한 줄이면 그 사이에 넣는다",
    layout: layoutOf(INDEX, `${THEME} ${HOOKS}`),
    files: { "nui-theme.css": OLD_THEME_CSS },
    out: "brand.css",
    args: TO_BRAND,
    after: layoutOf(INDEX, THEME, BRAND, HOOKS),
    stdout: ["import 를 넣었다", OLD_NOTICE],
  },
  {
    name: "CE 지금 명령이 만든 테마도 이름을 바꿔 부르면 옛 테마로 본다",
    layout: layoutOf(INDEX, HOOKS),
    firstArgs: ACCENT,
    out: "brand.css",
    args: TO_BRAND,
    after: layoutOf(INDEX, THEME, BRAND, HOOKS),
    stdout: ["import 를 넣었다", OLD_NOTICE],
  },
  {
    name: "CF 버전 없는 머리 주석의 테마도 옛 테마로 본다",
    layout: layoutOf(INDEX, THEME, HOOKS),
    files: { "nui-theme.css": OLD_THEME_CSS.replace("@0.2.0", "") },
    out: "brand.css",
    args: TO_BRAND,
    after: layoutOf(INDEX, THEME, BRAND, HOOKS),
    stdout: ["import 를 넣었다", OLD_NOTICE],
  },
  {
    name: "CG 머리 주석이 없는 내 CSS 는 옛 테마로 보지 않는다",
    layout: layoutOf(INDEX, THEME, HOOKS),
    files: { "nui-theme.css": ":root{}\n" },
    out: "brand.css",
    args: TO_BRAND,
    after: layoutOf(INDEX, BRAND, THEME, HOOKS),
    stdout: ["import 를 넣었다"],
    noStdout: ["지워도 된다"],
  },
  {
    name: "CH 테마 머리 주석이 파일 맨 앞이 아니면 옛 테마로 보지 않는다",
    layout: layoutOf(INDEX, THEME, HOOKS),
    files: { "nui-theme.css": `/* 내 색 */\n${OLD_THEME_CSS}` },
    out: "brand.css",
    args: TO_BRAND,
    after: layoutOf(INDEX, BRAND, THEME, HOOKS),
    stdout: ["import 를 넣었다"],
    noStdout: ["지워도 된다"],
  },
  {
    name: "CI layout 이 부르는 CSS 파일이 없으면 옛 테마가 아닌 것으로 보고 넘어간다",
    layout: layoutOf(INDEX, THEME, HOOKS),
    out: "brand.css",
    args: TO_BRAND,
    after: layoutOf(INDEX, BRAND, THEME, HOOKS),
    stdout: ["import 를 넣었다"],
    noStdout: ["지워도 된다"],
  },
  {
    name: "CJ 킷 import 없이 옛 테마만 있으면 새 테마 줄만 그 뒤에 넣는다",
    layout: layoutOf(`import "./globals.css";`, THEME, HOOKS),
    files: { "nui-theme.css": OLD_THEME_CSS },
    out: "brand.css",
    args: TO_BRAND,
    after: layoutOf(`import "./globals.css";`, THEME, BRAND, HOOKS),
    stdout: ["import 를 넣었다", OLD_NOTICE],
  },
  {
    name: "CK 킷 import 가 없는 layout 에서 옮기면 킷 import 를 말하지 않는다",
    layout: layoutOf(BRAND, THEME, HOOKS),
    files: { "nui-theme.css": OLD_THEME_CSS },
    out: "brand.css",
    args: TO_BRAND,
    after: layoutOf(THEME, BRAND, HOOKS),
    stdout: ["테마 import 를 nui-theme.css import 뒤로 옮겼다", OLD_NOTICE],
    noStdout: ["@nui-kit/react/styles/"],
  },
  {
    name: "CL --no-apply 는 킷 줄과 옛 테마 줄 뒤에 새 테마 줄을 보인다",
    layout: layoutOf(INDEX, THEME, HOOKS),
    files: { "nui-theme.css": OLD_THEME_CSS },
    out: "brand.css",
    args: [...TO_BRAND, "--no-apply"],
    after: layoutOf(INDEX, THEME, HOOKS),
    stdout: [
      `  ${INDEX}\n  ${THEME}\n  ${BRAND}\n`,
      "  brand.css import 줄을 넣은 다음에는 nui-theme.css import 줄을 지워도 된다. 뒤에 오는 brand.css 의 색이 쓰인다.",
    ],
    noStdout: ["이제 지워도 된다"],
  },
  // layout 이 테마를 별칭으로 부른다
  {
    name: "DA 프리셋 앞의 별칭 테마 줄은 적힌 글자 그대로 뒤로 옮긴다",
    layout: layoutOf(INDEX, ALIAS_THEME, PRESET, HOOKS),
    files: { ...TSCONFIG, "nui-theme.css": OLD_THEME_CSS },
    args: ACCENT,
    after: layoutOf(INDEX, PRESET, ALIAS_THEME, HOOKS),
    stdout: [`뒤로 옮겼다.\n  ${ALIAS_THEME}\n`, NOTICE],
    noStdout: [THEME],
  },
  {
    name: "DB 옛 테마를 별칭으로 부르는 layout 이면 새 테마 줄이 옛 줄 뒤에 온다",
    layout: layoutOf(INDEX, ALIAS_THEME, HOOKS),
    files: { ...TSCONFIG, "nui-theme.css": OLD_THEME_CSS },
    out: "brand.css",
    args: TO_BRAND,
    after: layoutOf(INDEX, ALIAS_THEME, BRAND, HOOKS),
    stdout: ["import 를 넣었다", OLD_NOTICE],
  },
  {
    name: "DC 별칭 테마 줄을 옮긴 다음 두 번째는 layout 을 바꾸지 않는다",
    layout: layoutOf(INDEX, ALIAS_THEME, PRESET, HOOKS),
    files: TSCONFIG,
    args: ACCENT,
    isRepeated: true,
    after: layoutOf(INDEX, PRESET, ALIAS_THEME, HOOKS),
    stdout: ["이미 있다", NOTICE],
  },
  {
    name: "DD 이미 제자리인 별칭 테마는 그대로 두고 상대 경로 줄을 더하지 않는다",
    layout: layoutOf(INDEX, PRESET, ALIAS_THEME, HOOKS),
    files: { ...TSCONFIG, "nui-theme.css": OLD_THEME_CSS },
    args: ACCENT,
    after: layoutOf(INDEX, PRESET, ALIAS_THEME, HOOKS),
    stdout: ["이미 있다", NOTICE],
  },
  {
    name: "DE 별칭 줄이 프리셋 앞에, 상대 경로 줄이 뒤에 있으면 앞의 별칭 줄만 지운다",
    layout: layoutOf(INDEX, ALIAS_THEME, PRESET, THEME, HOOKS),
    files: { ...TSCONFIG, "nui-theme.css": OLD_THEME_CSS },
    args: ACCENT,
    after: layoutOf(INDEX, PRESET, THEME, HOOKS),
    stdout: [`뒤로 옮겼다.\n  ${THEME}\n`, NOTICE],
  },
  {
    name: "DF 테마 파일이 아직 없어도 먼저 적어 둔 별칭 줄을 알아본다",
    layout: layoutOf(INDEX, ALIAS_THEME, HOOKS),
    files: TSCONFIG,
    args: ACCENT,
    after: layoutOf(INDEX, ALIAS_THEME, HOOKS),
    stdout: ["이미 있다"],
  },
  {
    name: "DG extends 한 파일의 paths 는 그 파일의 폴더 기준으로 풀고 주석과 끝 쉼표를 넘긴다",
    layout: layoutOf(INDEX, ALIAS_THEME, PRESET, HOOKS),
    files: {
      "tsconfig.json": `// 앱 설정\n{\n  "extends": "./config/base", /* 공통 */\n  "include": ["**/*.ts",],\n}\n`,
      "config/base.json": `{\n  "compilerOptions": {\n    // "paths": {},\n    "paths": { "@/*": ["../*",], }, // 별칭\n  },\n}\n`,
    },
    args: ACCENT,
    after: layoutOf(INDEX, PRESET, ALIAS_THEME, HOOKS),
    stdout: ["뒤로 옮겼다"],
  },
  {
    name: "DH extends 가 배열이면 뒤에 적은 파일의 paths 가 이긴다",
    layout: layoutOf(INDEX, ALIAS_THEME, PRESET, HOOKS),
    files: {
      "tsconfig.json": `{"extends":["./one.json","./two.json"]}`,
      "one.json": aliasConfig("./styles/*"),
      "two.json": aliasConfig("./*"),
      "styles/nui-theme.css": MY_CSS,
    },
    args: ACCENT,
    after: layoutOf(INDEX, PRESET, ALIAS_THEME, HOOKS),
    stdout: ["뒤로 옮겼다"],
  },
  {
    name: "DI extends 가 서로를 가리켜도 끝나고 그 안의 paths 를 쓴다",
    layout: layoutOf(INDEX, ALIAS_THEME, PRESET, HOOKS),
    files: {
      "tsconfig.json": `{"extends":"./base.json"}`,
      "base.json": `{"extends":"./tsconfig.json","compilerOptions":{"paths":{"@/*":["./*"]}}}`,
    },
    args: ACCENT,
    after: layoutOf(INDEX, PRESET, ALIAS_THEME, HOOKS),
    stdout: ["뒤로 옮겼다"],
  },
  {
    name: "DJ extends 가 패키지 이름이면 그 tsconfig.json 을 읽고 ${configDir} 는 앱 폴더로 푼다",
    layout: layoutOf(INDEX, ALIAS_THEME, PRESET, HOOKS),
    files: {
      "tsconfig.json": `{"extends":"@acme/tsconfig"}`,
      "node_modules/@acme/tsconfig/package.json": `{"name":"@acme/tsconfig"}`,
      "node_modules/@acme/tsconfig/tsconfig.json":
        aliasConfig("${configDir}/*"),
    },
    args: ACCENT,
    after: layoutOf(INDEX, PRESET, ALIAS_THEME, HOOKS),
    stdout: ["뒤로 옮겼다"],
  },
  {
    name: "DK baseUrl 과 paths 가 함께 있으면 paths 를 baseUrl 기준으로 푼다",
    layout: layoutOf(INDEX, ALIAS_THEME, PRESET, HOOKS),
    files: {
      "tsconfig.json": `{"compilerOptions":{"baseUrl":"./styles","paths":{"@/*":["./*"]}}}`,
      "styles/nui-theme.css": OLD_THEME_CSS,
    },
    out: "styles/nui-theme.css",
    args: [...ACCENT, "--out", "styles/nui-theme.css"],
    after: layoutOf(INDEX, PRESET, ALIAS_THEME, HOOKS),
    stdout: ["뒤로 옮겼다", NOTICE],
  },
  {
    name: "DL baseUrl 만 있으면 앞에 점이 없는 경로를 그 폴더 기준으로 푼다",
    layout: layoutOf(INDEX, `import "nui-theme.css";`, PRESET, HOOKS),
    files: { "tsconfig.json": `{"compilerOptions":{"baseUrl":"."}}` },
    args: ACCENT,
    after: layoutOf(INDEX, PRESET, `import "nui-theme.css";`, HOOKS),
    stdout: ["뒤로 옮겼다", NOTICE],
  },
  {
    name: "DM paths 의 첫 후보에 파일이 없으면 둘째 후보에서 찾는다",
    layout: layoutOf(INDEX, ALIAS_THEME, HOOKS),
    files: {
      "tsconfig.json": aliasConfig("./src/*", "./*"),
      "nui-theme.css": OLD_THEME_CSS,
    },
    out: "brand.css",
    args: TO_BRAND,
    after: layoutOf(INDEX, ALIAS_THEME, BRAND, HOOKS),
    stdout: ["import 를 넣었다", OLD_NOTICE],
  },
  {
    name: "DN 별표 없는 paths 로 부른 테마도 알아본다",
    layout: layoutOf(INDEX, `import "theme.css";`, PRESET, HOOKS),
    files: {
      "tsconfig.json": `{"compilerOptions":{"paths":{"*":["./none/*"],"theme.css":["./nui-theme.css"]}}}`,
    },
    args: ACCENT,
    after: layoutOf(INDEX, PRESET, `import "theme.css";`, HOOKS),
    stdout: ["뒤로 옮겼다", NOTICE],
  },
  {
    name: "DO tsconfig.json 이 없으면 jsconfig.json 의 paths 를 읽는다",
    layout: layoutOf(INDEX, ALIAS_THEME, PRESET, HOOKS),
    files: { "jsconfig.json": aliasConfig("./*") },
    args: ACCENT,
    after: layoutOf(INDEX, PRESET, ALIAS_THEME, HOOKS),
    stdout: ["뒤로 옮겼다"],
  },
  {
    name: "DP package.json 의 imports 로 부른 테마도 알아본다",
    layout: layoutOf(INDEX, `import "#css/nui-theme.css";`, PRESET, HOOKS),
    files: {
      "package.json": `{"imports":{"#css/*":"./*"}}`,
      "nui-theme.css": OLD_THEME_CSS,
    },
    args: ACCENT,
    after: layoutOf(INDEX, PRESET, `import "#css/nui-theme.css";`, HOOKS),
    stdout: ["뒤로 옮겼다", NOTICE],
  },
  {
    name: "DQ 별칭이 가리키는 파일이 내 CSS 면 옛 테마로 보지 않고 경고하지 않는다",
    layout: layoutOf(INDEX, ALIAS_THEME, HOOKS),
    files: { ...TSCONFIG, "nui-theme.css": MY_CSS },
    out: "brand.css",
    args: TO_BRAND,
    after: layoutOf(INDEX, BRAND, ALIAS_THEME, HOOKS),
    stdout: ["import 를 넣었다"],
    noStdout: ["지워도 된다"],
  },
  {
    name: "DR 별칭의 뿌리가 styles 면 styles 에 만드는 테마를 부르는 줄로 본다",
    layout: layoutOf(INDEX, ALIAS_THEME, PRESET, HOOKS),
    files: {
      "tsconfig.json": aliasConfig("./styles/*"),
      "styles/nui-theme.css": OLD_THEME_CSS,
    },
    out: "styles/nui-theme.css",
    args: [...ACCENT, "--out", "styles/nui-theme.css"],
    after: layoutOf(INDEX, PRESET, ALIAS_THEME, HOOKS),
    stdout: ["뒤로 옮겼다", NOTICE],
  },
  {
    name: "DS 별칭의 뿌리가 styles 면 앱 뿌리에 만드는 테마와 같은 파일로 보지 않는다",
    layout: layoutOf(INDEX, ALIAS_THEME, HOOKS),
    files: {
      "tsconfig.json": aliasConfig("./styles/*"),
      "styles/nui-theme.css": MY_CSS,
    },
    args: ACCENT,
    after: layoutOf(INDEX, THEME, ALIAS_THEME, HOOKS),
    stdout: ["import 를 넣었다"],
  },
  {
    name: "DT tsconfig 가 없어 별칭을 풀지 못하면 상대 경로 줄을 넣고 stderr 로 알린다",
    layout: layoutOf(INDEX, ALIAS_THEME, PRESET, HOOKS),
    args: ACCENT,
    hasWarning: true,
    after: layoutOf(INDEX, ALIAS_THEME, PRESET, THEME, HOOKS),
    stdout: ["import 를 넣었다", NOTICE],
    stderr: [UNKNOWN_ALIAS_WARNING],
  },
  {
    name: "DU tsconfig 가 깨져 별칭을 풀지 못해도 멈추지 않고 stderr 로 알린다",
    layout: layoutOf(INDEX, ALIAS_THEME, PRESET, HOOKS),
    files: { "tsconfig.json": `{"compilerOptions":{"paths":` },
    args: ACCENT,
    hasWarning: true,
    after: layoutOf(INDEX, ALIAS_THEME, PRESET, THEME, HOOKS),
    stdout: ["import 를 넣었다", NOTICE],
    stderr: [UNKNOWN_ALIAS_WARNING],
  },
  {
    name: "DV --no-apply 는 풀지 못한 별칭 줄을 새 줄을 넣은 다음에 지우라고 알린다",
    layout: layoutOf(INDEX, ALIAS_THEME, HOOKS),
    args: NO_APPLY,
    hasWarning: true,
    after: layoutOf(INDEX, ALIAS_THEME, HOOKS),
    stdout: [`  ${INDEX}\n  ${THEME}\n`],
    stderr: ["테마 파일이면 새 줄을 넣고 그 줄을 지운다."],
  },
  {
    name: "DW 깔린 패키지의 CSS 는 경고하지 않는다",
    layout: layoutOf(INDEX, SWIPER, HOOKS),
    files: {
      "node_modules/swiper/package.json": `{"name":"swiper"}`,
      "node_modules/swiper/swiper.css": MY_CSS,
    },
    args: ACCENT,
    after: layoutOf(INDEX, THEME, SWIPER, HOOKS),
    stdout: ["import 를 넣었다"],
  },
  {
    name: "DX 깔린 패키지가 exports 에 적지 않은 CSS 도 경고하지 않는다",
    layout: layoutOf(INDEX, SWIPER, HOOKS),
    files: {
      "node_modules/swiper/package.json": `{"name":"swiper","exports":{".":"./index.js"}}`,
      "node_modules/swiper/swiper.css": MY_CSS,
    },
    args: ACCENT,
    after: layoutOf(INDEX, THEME, SWIPER, HOOKS),
    stdout: ["import 를 넣었다"],
  },
  {
    name: "DY --no-apply 는 프리셋 앞의 별칭 테마를 킷 줄들 뒤에 한 번만 보인다",
    layout: layoutOf(INDEX, ALIAS_THEME, PRESET, HOOKS),
    files: { ...TSCONFIG, "nui-theme.css": OLD_THEME_CSS },
    args: NO_APPLY,
    after: layoutOf(INDEX, ALIAS_THEME, PRESET, HOOKS),
    stdout: [`기준).\n  ${INDEX}\n  ${PRESET}\n  ${ALIAS_THEME}\n`],
    noStdout: [THEME],
  },
  // import 가 없고 지시어로 시작한다
  {
    name: "EA import 없이 지시어로 시작하는 layout 이면 새 줄을 지시어 뒤에 넣는다",
    layout: layoutOf(USE_CLIENT),
    args: ACCENT,
    after: layoutOf(USE_CLIENT, INDEX, THEME),
    stdout: ["import 를 넣었다"],
  },
  {
    name: "EB CRLF layout 의 지시어 뒤에도 CRLF 로 넣는다",
    layout: crlf(layoutOf(USE_CLIENT)),
    args: ACCENT,
    after: crlf(layoutOf(USE_CLIENT, INDEX, THEME)),
    stdout: ["import 를 넣었다"],
  },
  {
    name: "EC BOM 으로 시작하는 layout 도 BOM 을 두고 지시어 뒤에 넣는다",
    layout: BOM + layoutOf(USE_CLIENT),
    args: ACCENT,
    after: BOM + layoutOf(USE_CLIENT, INDEX, THEME),
    stdout: ["import 를 넣었다"],
  },
  {
    name: "ED 작은따옴표에 세미콜론 없는 지시어도 알아본다",
    layout: layoutOf(`'use client'`),
    args: ACCENT,
    after: layoutOf(`'use client'`, INDEX, THEME),
    stdout: ["import 를 넣었다"],
  },
  {
    name: "EE 지시어 앞의 여러 줄 주석과 뒤의 줄 끝 주석은 그 자리에 둔다",
    layout: layoutOf("/* 설명", "이어짐 */", `${USE_CLIENT} // 브라우저`),
    args: ACCENT,
    after: layoutOf(
      "/* 설명",
      "이어짐 */",
      `${USE_CLIENT} // 브라우저`,
      INDEX,
      THEME,
    ),
    stdout: ["import 를 넣었다"],
  },
  {
    name: "EF 지시어가 둘이면 둘 다 지난 자리에 넣는다",
    layout: layoutOf(`"use strict"; `, USE_CLIENT),
    args: ACCENT,
    after: layoutOf(`"use strict"; `, USE_CLIENT, INDEX, THEME),
    stdout: ["import 를 넣었다"],
  },
  {
    name: "EG 지시어와 코드가 한 줄이면 그 사이에서 나눈다",
    layout: layoutOf(`${USE_CLIENT} export const a = 1;`),
    args: ACCENT,
    after: layoutOf(USE_CLIENT, INDEX, THEME, "export const a = 1;"),
    stdout: ["import 를 넣었다"],
  },
  {
    name: "EH 문자열로 시작하는 식은 지시어로 보지 않고 파일 머리에 넣는다",
    layout: layoutOf(`"a".length;`),
    args: ACCENT,
    after: layoutOf(INDEX, THEME, `"a".length;`),
    stdout: ["import 를 넣었다"],
  },
  {
    name: "EI 문자열 뒤에 주석이 수천 개 이어진 다음 식이 계속돼도 끝나고 지시어로 보지 않는다",
    layout: layoutOf(LONG_EXPRESSION),
    args: ACCENT,
    after: layoutOf(INDEX, THEME, LONG_EXPRESSION),
    stdout: ["import 를 넣었다"],
  },
  {
    name: "EJ 지시어와 한 줄인 킷 import 도 알아보고 그 뒤에 넣는다",
    layout: layoutOf(`${USE_CLIENT} ${INDEX} ${PRESET}`, HOOKS),
    args: ACCENT,
    after: layoutOf(`${USE_CLIENT} ${INDEX} ${PRESET}`, THEME, HOOKS),
    stdout: ["import 를 넣었다", NOTICE],
  },
  // package.json 이 같은 경로를 조건마다 다른 파일로 보낸다. layout 의 import 가 쓰는 쪽을 본다
  {
    name: "FA 별칭의 import 쪽이 옛 테마면 require 쪽이 내 CSS 여도 새 테마 줄이 옛 줄 뒤에 온다",
    layout: layoutOf(INDEX, HASH_THEME, HOOKS),
    files: {
      ...hashThemeImports({
        require: "./other.css",
        import: "./nui-theme.css",
      }),
      ...OLD_THEME_AND_MY_CSS,
    },
    out: "brand.css",
    args: TO_BRAND,
    after: layoutOf(INDEX, HASH_THEME, BRAND, HOOKS),
    stdout: ["import 를 넣었다", HASH_NOTICE],
  },
  {
    name: "FB 별칭의 import 쪽이 지금 만드는 테마면 프리셋 앞의 줄을 적힌 글자 그대로 뒤로 옮긴다",
    layout: layoutOf(INDEX, HASH_THEME, PRESET, HOOKS),
    files: {
      ...hashThemeImports({
        require: "./other.css",
        import: "./nui-theme.css",
      }),
      ...OLD_THEME_AND_MY_CSS,
    },
    args: ACCENT,
    after: layoutOf(INDEX, PRESET, HASH_THEME, HOOKS),
    stdout: [`뒤로 옮겼다.\n  ${HASH_THEME}\n`, NOTICE],
    noStdout: [THEME],
  },
  {
    name: "FC 별칭의 require 쪽만 옛 테마면 옛 테마로 보지 않는다",
    layout: layoutOf(INDEX, HASH_THEME, HOOKS),
    files: {
      ...hashThemeImports({
        require: "./nui-theme.css",
        import: "./other.css",
      }),
      ...OLD_THEME_AND_MY_CSS,
    },
    out: "brand.css",
    args: TO_BRAND,
    after: layoutOf(INDEX, BRAND, HASH_THEME, HOOKS),
    stdout: ["import 를 넣었다"],
    noStdout: ["지워도 된다"],
  },
  {
    name: "FD 패키지의 exports 가 import 와 require 를 갈라도 import 쪽의 옛 테마를 알아본다",
    layout: layoutOf(INDEX, `import "app/theme.css";`, HOOKS),
    files: {
      // 앱이 제 이름으로 부른다. 워크스페이스 패키지처럼 node_modules 밖의 파일로 풀린다
      "package.json": `{"name":"app","exports":{"./theme.css":{"require":"./other.css","import":"./nui-theme.css"}}}`,
      ...OLD_THEME_AND_MY_CSS,
    },
    out: "brand.css",
    args: TO_BRAND,
    after: layoutOf(INDEX, `import "app/theme.css";`, BRAND, HOOKS),
    stdout: [
      "import 를 넣었다",
      OLD_NOTICE.replace("nui-theme.css", "theme.css"),
    ],
  },
  {
    name: "FE 서버 layout 의 별칭은 browser 와 default 가 아니라 react-server 쪽 파일로 본다",
    layout: layoutOf(INDEX, HASH_THEME, HOOKS),
    files: {
      ...hashThemeImports({
        browser: "./other.css",
        "react-server": "./nui-theme.css",
        default: "./other.css",
      }),
      ...OLD_THEME_AND_MY_CSS,
    },
    out: "brand.css",
    args: TO_BRAND,
    after: layoutOf(INDEX, HASH_THEME, BRAND, HOOKS),
    stdout: ["import 를 넣었다", HASH_NOTICE],
  },
  {
    name: "FF use client layout 의 별칭은 react-server 와 default 가 아니라 browser 쪽 파일로 본다",
    layout: layoutOf(USE_CLIENT, INDEX, HASH_THEME, HOOKS),
    files: {
      ...hashThemeImports({
        "react-server": "./other.css",
        browser: "./nui-theme.css",
        default: "./other.css",
      }),
      ...OLD_THEME_AND_MY_CSS,
    },
    out: "brand.css",
    args: TO_BRAND,
    after: layoutOf(USE_CLIENT, INDEX, HASH_THEME, BRAND, HOOKS),
    stdout: ["import 를 넣었다", HASH_NOTICE],
  },
  {
    name: "FG 주석과 다른 지시어 뒤에 작은따옴표로 적은 use client 도 browser 쪽 파일로 본다",
    layout: layoutOf(
      "/* 설명 */",
      `"use strict";`,
      `'use client'`,
      INDEX,
      HASH_THEME,
      HOOKS,
    ),
    files: {
      ...hashThemeImports({
        browser: "./nui-theme.css",
        default: "./other.css",
      }),
      ...OLD_THEME_AND_MY_CSS,
    },
    out: "brand.css",
    args: TO_BRAND,
    after: layoutOf(
      "/* 설명 */",
      `"use strict";`,
      `'use client'`,
      INDEX,
      HASH_THEME,
      BRAND,
      HOOKS,
    ),
    stdout: ["import 를 넣었다", HASH_NOTICE],
  },
  {
    name: "FH use client 가 주석 안에만 있으면 서버 layout 으로 본다",
    layout: layoutOf(`// ${USE_CLIENT}`, INDEX, HASH_THEME, HOOKS),
    files: {
      ...hashThemeImports({
        browser: "./other.css",
        default: "./nui-theme.css",
      }),
      ...OLD_THEME_AND_MY_CSS,
    },
    out: "brand.css",
    args: TO_BRAND,
    after: layoutOf(`// ${USE_CLIENT}`, INDEX, HASH_THEME, BRAND, HOOKS),
    stdout: ["import 를 넣었다", HASH_NOTICE],
  },
  {
    name: "FI module 과 default 를 가르는 별칭은 module 쪽 파일로 본다",
    layout: layoutOf(INDEX, HASH_THEME, HOOKS),
    files: {
      ...hashThemeImports({
        module: "./nui-theme.css",
        default: "./other.css",
      }),
      ...OLD_THEME_AND_MY_CSS,
    },
    out: "brand.css",
    args: TO_BRAND,
    after: layoutOf(INDEX, HASH_THEME, BRAND, HOOKS),
    stdout: ["import 를 넣었다", HASH_NOTICE],
  },
  {
    // Node 18.18.0 과 20.6.0 의 import.meta.resolve 는 없는 파일에서 던진다. 그 버전에서 돌리면 이 시험은
    // 실패한다. 18.19.0 과 20.9.0 부터는 던지지 않는다. CI 는 20.11 이상이다
    name: "FJ imports 로 적은 테마 파일이 아직 없어도 그 줄을 알아보고 경고하지 않는다",
    layout: layoutOf(INDEX, HASH_THEME, HOOKS),
    files: hashThemeImports("./nui-theme.css"),
    args: ACCENT,
    after: layoutOf(INDEX, HASH_THEME, HOOKS),
    stdout: ["이미 있다"],
  },
];

/**
 * 끝나지 않는 명령을 실패로 끊는 시간. 보통은 1초 안에 끝난다.
 * 30초면 명령이 모두 멈출 때 CI 잡 한도 15분에 닿아 10초로 둔다
 */
const RUN_TIMEOUT_MS = 10_000;

/**
 * 시험을 그만두라는 신호. 끊겼거나 시나리오 하나가 예외로 죽으면 켠다. 켜지면 돌던 명령이 죽고 새 명령은
 * 안 부르므로, 시나리오마다 제 finally 까지 가서 임시 폴더를 지운다
 */
const stop = new AbortController();
for (const name of ["SIGINT", "SIGTERM", "SIGHUP"]) {
  process.on(name, () => stop.abort(new Error(`${name} 로 끊겼다`)));
}

/** 명령을 한 번 부르고 끝날 때까지 기다린다. 시간이 넘어 끊겼으면 status 가 null 이다 */
function runCommand(bin, args, cwd) {
  stop.signal.throwIfAborted();
  runs++;
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [bin, ...args], {
      cwd,
      stdio: ["ignore", "pipe", "pipe"],
      timeout: RUN_TIMEOUT_MS,
      signal: stop.signal,
    });
    let stdout = "";
    let stderr = "";
    child.stdout.setEncoding("utf8").on("data", (text) => {
      stdout += text;
    });
    child.stderr.setEncoding("utf8").on("data", (text) => {
      stderr += text;
    });
    // 뜬 명령이 stop 으로 죽을 때도 error 가 온다. 그때는 다 끝난 뒤인 close 를 기다린다
    child.on("error", (error) => {
      if (child.pid === undefined) reject(error);
    });
    child.on("close", (status) => resolve({ status, stdout, stderr }));
  });
}

/** 임시 폴더에 layout 을 두고 명령을 부른 결과. 권한은 읽기 전에 되돌린다 */
async function runScenario(bin, scenario) {
  const cwd = mkdtempSync(join(tmpdir(), "nui-cli-apply-"));
  const layout = join(cwd, "app", "layout.tsx");
  const call = (args) => runCommand(bin, args, cwd);
  try {
    for (const [path, content] of Object.entries(scenario.files ?? {})) {
      const file = join(cwd, path);
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, content, "utf8");
    }
    if (scenario.layout !== undefined) {
      mkdirSync(dirname(layout), { recursive: true });
      writeFileSync(layout, scenario.layout, "utf8");
      if (scenario.mode !== undefined) chmodSync(layout, scenario.mode);
    }
    if (scenario.firstArgs) await call(scenario.firstArgs);
    if (scenario.isRepeated) await call(scenario.args);
    const { status, stdout, stderr } = await call(scenario.args);
    if (scenario.mode !== undefined) chmodSync(layout, 0o644);
    return {
      status,
      stdout,
      stderr,
      outMade: existsSync(join(cwd, scenario.out ?? "nui-theme.css")),
      after: existsSync(layout) ? readFileSync(layout, "utf8") : undefined,
    };
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
}

/** 시나리오들을 CPU 수까지 동시에 돌리고 시나리오마다의 결과를 Map 으로 준다 */
async function runScenarios(bin, scenarios) {
  const results = new Map();
  const waiting = scenarios.values();
  const worker = async () => {
    try {
      // 일꾼들이 iterator 하나를 나눠 써서 시나리오마다 한 번씩만 돈다
      for (const scenario of waiting) {
        results.set(scenario, await runScenario(bin, scenario));
      }
    } catch (error) {
      stop.abort(error);
    }
  };
  await Promise.all(Array.from({ length: availableParallelism() }, worker));
  stop.signal.throwIfAborted();
  return results;
}

/** 종료 코드와 stdout, stderr 가 기대와 다른 점들 */
function outputViolations(scenario, r) {
  const want = { exit: scenario.exit ?? 0, warn: scenario.hasWarning };
  const broken = judge(want, r);
  if (want.exit === 0 && !r.outMade) broken.push("테마 파일이 없다");
  const missing = (text, list = []) => list.filter((s) => !text.includes(s));
  for (const s of missing(r.stdout, scenario.stdout)) {
    broken.push(`stdout 에 「${s.trim()}」 없음`);
  }
  for (const s of missing(r.stderr, scenario.stderr)) {
    broken.push(`stderr 에 「${s.trim()}」 없음`);
  }
  for (const s of scenario.noStdout ?? []) {
    if (r.stdout.includes(s)) broken.push(`stdout 에 「${s}」 있음`);
  }
  return broken;
}

// root 와 Windows 에서는 chmod 가 읽기와 쓰기를 막지 못한다
const canDenyByMode = (process.getuid?.() ?? 0) !== 0;
const canRun = (scenario) => scenario.mode === undefined || canDenyByMode;

for (const [label, bin] of [
  ["소스 scripts/color/cli.mjs", join(PKG, "scripts", "color", "cli.mjs")],
  ["번들 dist/cli.js", join(PKG, "dist", "cli.js")],
]) {
  console.log(`■ ${label}`);
  if (!existsSync(bin)) {
    check(label, ["파일이 없다. npm run build:ui 부터"]);
    continue;
  }
  const before = checks;
  const results = await runScenarios(bin, SCENARIOS.filter(canRun));
  for (const scenario of SCENARIOS) {
    if (!canRun(scenario)) {
      skipped++;
      console.log(`  ⏭️ ${scenario.name} — 권한이 안 걸리는 사용자`);
      continue;
    }
    const r = results.get(scenario);
    check(`${scenario.name} · 출력`, outputViolations(scenario, r));
    if (scenario.after !== undefined) {
      check(
        `${scenario.name} · layout`,
        layoutViolations(r.after, scenario.after),
      );
    }
  }
  if (checks === before) check(label, ["본 것이 0. 검사가 늙었다"]);
  else console.log(`  본 것 ${checks - before}`);
}

process.exit(failures > 0 ? 1 : 0);
