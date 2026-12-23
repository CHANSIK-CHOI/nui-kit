#!/usr/bin/env node
/**
 * `nui-theme` 이 루트 layout 에 넣는 테마 import 의 **자리** 시험 — 임시 폴더의 layout 에 명령을 돌려 본다.
 *
 *   node scripts/color/cli-apply-test.mjs              소스 cli.mjs 와 번들 dist/cli.js 둘 다
 *   node scripts/color/cli-apply-test.mjs --selftest   layout 판정 함수의 검출력
 *
 * 못 보던 것 — 패키지 프리셋을 import 한 layout 에서 테마 줄이 프리셋 **앞**에 들어갔다. 둘 다 레이어 밖
 * `:root{}` 라 프리셋이 이겨 고른 색이 조용히 안 먹었다(exit 0, 경고 없음). `verify:cli` 는 생성 바이트,
 * 패키지 쓰기, 종료 코드만 본다. 종료 코드와 출력 자리의 단언은 그쪽과 같은 `judge` 를 쓴다.
 *
 * 임시 폴더는 os.tmpdir() 아래에 만들고 끝나면 지운다. 패키지 폴더에는 아무것도 남기지 않는다.
 */
import { spawnSync } from "node:child_process";
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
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
// noStdout 은 없어야 할 글 · mode 는 layout 권한 · isRepeated 면 한 번 더 부른다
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
    name: "M 한 줄에 import 가 여럿이면 그 줄은 두고 새 줄을 넣는다",
    layout: layoutOf(INDEX, `${THEME} import "./my.css";`, PRESET, HOOKS),
    args: ACCENT,
    after: layoutOf(INDEX, `${THEME} import "./my.css";`, PRESET, THEME, HOOKS),
    stdout: ["import 를 넣었다"],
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
];

/** 임시 폴더에 layout 을 두고 명령을 부른 결과. 권한은 읽기 전에 되돌린다 */
function runScenario(bin, scenario) {
  const cwd = mkdtempSync(join(tmpdir(), "nui-cli-apply-"));
  const layout = join(cwd, "app", "layout.tsx");
  const call = () => {
    runs++;
    return spawnSync(process.execPath, [bin, ...scenario.args], {
      cwd,
      encoding: "utf8",
    });
  };
  try {
    if (scenario.layout !== undefined) {
      mkdirSync(dirname(layout));
      writeFileSync(layout, scenario.layout, "utf8");
      if (scenario.mode !== undefined) chmodSync(layout, scenario.mode);
    }
    if (scenario.isRepeated) call();
    const { status, stdout, stderr } = call();
    if (scenario.mode !== undefined) chmodSync(layout, 0o644);
    return {
      status,
      stdout,
      stderr,
      outMade: existsSync(join(cwd, "nui-theme.css")),
      after: existsSync(layout) ? readFileSync(layout, "utf8") : undefined,
    };
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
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
  for (const scenario of SCENARIOS) {
    if (scenario.mode !== undefined && !canDenyByMode) {
      skipped++;
      console.log(`  ⏭️ ${scenario.name} — 권한이 안 걸리는 사용자`);
      continue;
    }
    const r = runScenario(bin, scenario);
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
