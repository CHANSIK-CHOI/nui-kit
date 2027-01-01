#!/usr/bin/env node
/**
 * npm 에 마지막으로 나간 `@nui-kit/react` 의 공개 CSS 변수 이름이 새 빌드에도 모두 있는지 본다. `verify:pkg` 안에서 돈다.
 *
 * 왜 있나: CSS 는 없는 변수를 써도 오류를 내지 않는다. 이름이 사라지면 쓰는 쪽이 적어 둔 높이나 색이 조용히
 * 무시되고 기본값으로 돌아간다. 이름을 바꾸거나 지워도 빌드와 다른 검사는 모두 통과했다.
 *
 * 보는 이름은 둘이다.
 *   토큰 — `styles/*.css` 가 선언하는 `--nui-…`. 파일마다 견준다(`tokens.css` 만 가져다 쓰는 프로젝트가 있다).
 *          조건 없이 선언하던 이름이 다크나 모션 감소 블록에만 남아도 사라진 것이다
 *   훅   — `var()` 로 읽기만 하는 `--nui-<컴포넌트>--…`. 선언이 없으니 읽는 자리가 사라지면 사라진 것이다
 * `--nui-_*` 와, 컴포넌트가 인라인 style 로 넣는 배선 값(`--nui-scroll-lock-top` 등)은 공개 API 가 아니라 보지 않는다.
 *
 * 일부러 없앨 때: minor changeset 본문에 아래 줄을 적으면 그 이름만 지나간다. 이 줄은 CHANGELOG 로 그대로 나가
 * 쓰는 쪽이 읽는다. 이름은 줄이지 않고 하나씩 백틱으로 적고, 옮기는 방법은 다른 줄에 적는다.
 *   **BREAKING** 없앤 CSS 변수: `--nui-a`, `--nui-b`
 * `changeset version` 이 changeset 을 CHANGELOG 로 옮긴 뒤에는 CHANGELOG 의 아직 안 나간 판에서 같은 줄을 읽는다.
 * 적은 이름이 실제로는 안 없어졌으면 그것도 실패다(CHANGELOG 가 틀린 말을 하게 된다).
 *
 * 못 보는 것: 값만 바뀐 것, 이름은 남았는데 컴포넌트가 더는 읽지 않는 토큰, 프리셋 테마(`styles/themes/`),
 *   옛 이름을 약속한 기간(README 「버전 정책」)만큼 남겼는지. 마지막 것은 위 줄을 리뷰에서 사람이 본다.
 *
 * 견줄 판은 npm 에서 그때그때 받는다. 목록 파일을 두면 배포 뒤 고치는 것을 잊은 만큼 새 이름이 빠진다.
 * 검출력 시험(네트워크 없음): `node scripts/check-published-css-vars.mjs --selftest`
 */
import { execFileSync } from "node:child_process";
import {
  existsSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { onExitReceipt } from "../../../.github/scripts/lib/script-kit.mjs";

const PACKAGE = "@nui-kit/react";
const UI = join(dirname(fileURLToPath(import.meta.url)), "..");
const CHANGESETS = join(UI, "..", "..", ".changeset");

const TOKEN = /[{;]\s*(--nui-(?!_)[\w-]+)\s*:/g;
const HOOK = /var\(\s*(--nui-(?!_)[a-z0-9]+(?:-[a-z0-9]+)*--[\w-]+)/gi;
const REMOVED_LINE = /\*\*BREAKING\*\* 없앤 CSS 변수:(.*)$/gm;

const namesIn = (text, pattern) =>
  new Set([...text.matchAll(pattern)].map((match) => match[1]));

/** 조건이 맞을 때만 걸리는 블록(`@media` 와 `[data-theme]`)을 걷어 낸 CSS. `@media` 안의 중첩은 한 겹까지 본다. */
const withoutConditionalBlocks = (code) =>
  code
    .replace(/@media[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, "")
    .replace(/[^{}]*\[data-theme[^{}]*\{[^{}]*\}/g, "");

/**
 * `defaults` 는 조건 없이 선언한 토큰이다. 다크나 모션 감소 블록에만 이름이 남으면 평소 화면에서는 값이 없어 따로 견준다.
 * @param {Record<string, string>} styles 파일 이름과 CSS
 */
function surfaceOf(styles) {
  const tokens = {};
  const defaults = {};
  const hooks = new Set();
  for (const [file, css] of Object.entries(styles)) {
    const code = css.replace(/\/\*[\s\S]*?\*\//g, "");
    tokens[file] = namesIn(code, TOKEN);
    defaults[file] = namesIn(withoutConditionalBlocks(code), TOKEN);
    for (const name of namesIn(code, HOOK)) hooks.add(name);
  }
  return { tokens, defaults, hooks };
}

/** 나간 판에 있고 새 빌드에 없는 이름. 값은 그 이름이 있던 자리다. */
function lostNames(published, built) {
  const lost = new Map();
  const addLost = (name, place) =>
    lost.set(name, [...(lost.get(name) ?? []), place]);
  for (const [file, names] of Object.entries(published.tokens))
    for (const name of names)
      if (!built.tokens[file]?.has(name)) addLost(name, file);
      else if (
        published.defaults[file].has(name) &&
        !built.defaults[file].has(name)
      )
        addLost(name, `${file} 의 기본 선언 — 다크나 모션 감소에만 남음`);
  for (const name of published.hooks)
    if (!built.hooks.has(name)) lost.set(name, ["컴포넌트 훅"]);
  return lost;
}

/**
 * 없앴다고 적은 이름. minor 나 major 로 올리는 changeset 과, CHANGELOG 에서 `version` 보다 위에 있는(아직 안 나간) 판만 읽는다.
 * @param {{ changesets: string[], changelog: string, version: string }} notes
 */
function declaredRemovals({ changesets, changelog, version }) {
  const bumps = changesets.filter((text) =>
    /@nui-kit\/react["']?\s*:\s*["']?(?:minor|major)/.test(
      text.split("---")[1] ?? "",
    ),
  );
  const publishedAt = changelog.indexOf(`\n## ${version}\n`);
  const unreleased = publishedAt < 0 ? "" : changelog.slice(0, publishedAt);
  return new Set(
    [...bumps, unreleased].flatMap((text) =>
      [...text.matchAll(REMOVED_LINE)].flatMap((line) => [
        ...namesIn(line[1], /`(--nui-[\w-]+)`/g),
      ]),
    ),
  );
}

/** @returns {{ undeclared: string[], untrue: string[] }} */
function judge(lost, declared) {
  return {
    undeclared: [...lost.keys()].filter((name) => !declared.has(name)),
    untrue: [...declared].filter((name) => !lost.has(name)),
  };
}

if (process.argv.includes("--selftest")) {
  const base = {
    "tokens.css": ":root{--nui-a:1px;--nui-a-b:2px}",
    "index.css": ":root{--nui-a:1px;--nui-a-b:2px}",
    "button.css":
      ".nui-button{--nui-_h:1px;height:var(--nui-button--height, var(--nui-_h));top:var(--nui-wire, 0)}",
    "modes.css":
      "@layer nui.tokens{:root{--nui-d:1px;--nui-m:1ms}@media(prefers-color-scheme: dark){:root:not([data-theme=light]){--nui-d:2px;--nui-n:1px}}:root[data-theme=dark]{--nui-d:2px;--nui-n:1px}@media(prefers-reduced-motion: reduce){:root{--nui-m:0ms}}}",
  };
  const note = (bump, body) =>
    `---\n${bump ? `"@nui-kit/react": ${bump}\n` : ""}---\n\n${body}\n`;
  const line = "**BREAKING** 없앤 CSS 변수: `--nui-a`";
  const withoutA = {
    "tokens.css": ":root{--nui-a-b:2px}",
    "index.css": ":root{--nui-a-b:2px}",
  };
  /** [이름, 새 빌드에서 바뀐 파일, 적은 것, 기대 「적지 않고 사라짐」, 기대 「적었는데 안 사라짐」] */
  const cases = [
    ["통과 그대로", {}, {}, "", ""],
    [
      "통과 새 이름을 더함",
      { "tokens.css": ":root{--nui-a:1px;--nui-a-b:2px;--nui-c:0}" },
      {},
      "",
      "",
    ],
    [
      "통과 값만 바뀜",
      { "tokens.css": ":root{--nui-a:var(--nui-a-b);--nui-a-b:9px}" },
      {},
      "",
      "",
    ],
    [
      "통과 내부 변수와 배선 값이 사라짐",
      { "button.css": ".nui-button{height:var(--nui-button--height, 1px)}" },
      {},
      "",
      "",
    ],
    ["위반 토큰이 사라짐", withoutA, {}, "--nui-a", ""],
    [
      "위반 한 파일에서만 사라짐",
      { "tokens.css": withoutA["tokens.css"] },
      {},
      "--nui-a",
      "",
    ],
    [
      "위반 선언은 없고 fallback 을 붙여 읽기만 함",
      {
        ...withoutA,
        "button.css": `${base["button.css"]}.nui-x{top:var(--nui-a, 1px)}`,
      },
      {},
      "--nui-a",
      "",
    ],
    [
      "위반 주석에만 남음",
      {
        "tokens.css": ":root{/*;--nui-a:1px;*/--nui-a-b:2px}",
      },
      {},
      "--nui-a",
      "",
    ],
    [
      "위반 기본 선언이 사라지고 다크에만 남음",
      { "modes.css": base["modes.css"].replace("--nui-d:1px;", "") },
      {},
      "--nui-d",
      "",
    ],
    [
      "위반 기본 선언이 사라지고 모션 감소에만 남음",
      { "modes.css": base["modes.css"].replace("--nui-m:1ms", "") },
      {},
      "--nui-m",
      "",
    ],
    [
      "위반 다크에만 있던 이름이 사라짐",
      { "modes.css": base["modes.css"].replaceAll(";--nui-n:1px", "") },
      {},
      "--nui-n",
      "",
    ],
    [
      "통과 다크 값만 빼고 기본 선언은 남음",
      { "modes.css": base["modes.css"].replaceAll("--nui-d:2px;", "") },
      {},
      "",
      "",
    ],
    [
      "위반 훅 이름이 바뀜",
      { "button.css": ".nui-button{height:var(--nui-button--size, 1px)}" },
      {},
      "--nui-button--height",
      "",
    ],
    [
      "통과 minor 에 적고 없앰",
      withoutA,
      { changesets: [note("minor", line)] },
      "",
      "",
    ],
    [
      "위반 patch 에 적음",
      withoutA,
      { changesets: [note("patch", line)] },
      "--nui-a",
      "",
    ],
    [
      "위반 빈 changeset 에 적음",
      withoutA,
      { changesets: [note("", line)] },
      "--nui-a",
      "",
    ],
    [
      "위반 BREAKING 글에 이름이 나오기만 함",
      withoutA,
      { changesets: [note("minor", "**BREAKING** `--nui-a` 의 값을 바꿈")] },
      "--nui-a",
      "",
    ],
    [
      "위반 앞이 같은 이름만 적음",
      withoutA,
      { changesets: [note("minor", line.replace("-a`", "-a-b`"))] },
      "--nui-a",
      "--nui-a-b",
    ],
    [
      "위반 적었는데 아직 있음",
      {},
      { changesets: [note("minor", line)] },
      "",
      "--nui-a",
    ],
    [
      "통과 CHANGELOG 의 안 나간 판에 적음",
      withoutA,
      {
        changelog: `# x\n\n## 1.1.0\n\n- abc1234: ${line}\n\n## 1.0.0\n\n- y\n`,
      },
      "",
      "",
    ],
    [
      "위반 CHANGELOG 의 이미 나간 판에 적음",
      withoutA,
      { changelog: `# x\n\n## 1.0.0\n\n- ${line}\n` },
      "--nui-a",
      "",
    ],
  ];
  let failed = 0;
  for (const [name, changed, notes, undeclared, untrue] of cases) {
    const got = judge(
      lostNames(surfaceOf(base), surfaceOf({ ...base, ...changed })),
      declaredRemovals({
        changesets: [],
        changelog: "",
        version: "1.0.0",
        ...notes,
      }),
    );
    const ok =
      got.undeclared.join() === undeclared && got.untrue.join() === untrue;
    if (!ok) failed += 1;
    console.log(
      `  ${ok ? "✅" : "❌"} ${name}${ok ? "" : ` — ${JSON.stringify(got)}`}`,
    );
  }
  console.log(
    `RECEIPT check-published-css-vars selftest cases=${cases.length} failed=${failed} exit=${failed ? 1 : 0}`,
  );
  process.exit(failed ? 1 : 0);
}

const counts = {
  published: "-",
  tokens: 0,
  defaults: 0,
  hooks: 0,
  lost: 0,
  declared: 0,
  problems: 0,
};
onExitReceipt("check-published-css-vars", () => counts);

const stylesIn = (dir) =>
  Object.fromEntries(
    readdirSync(dir)
      .filter((file) => file.endsWith(".css"))
      .map((file) => [file, readFileSync(join(dir, file), "utf8")]),
  );

/** npm 의 `latest` 를 임시 폴더에 받아 판 번호와 CSS 를 읽는다. */
function fetchPublished() {
  const dir = mkdtempSync(join(tmpdir(), "nui-published-"));
  try {
    // ⚠️ `.npmrc` 의 min-release-age=3 을 여기서만 끈다. 그대로 두면 배포 뒤 사흘 동안 한 판 앞의 것을 받아 와,
    //    방금 낸 판이 적고 없앤 이름을 「사라졌다」고 하고 새로 낸 이름은 보지 않는다. 받은 것은 읽기만 하고 실행하지 않는다
    const tarball = execFileSync(
      "npm",
      [
        "pack",
        `${PACKAGE}@latest`,
        "--min-release-age=0",
        "--prefer-online",
        "--silent",
        "--pack-destination",
        dir,
      ],
      { cwd: UI, encoding: "utf8" },
    )
      .trim()
      .split("\n")
      .pop();
    execFileSync("tar", ["-xzf", join(dir, tarball), "-C", dir]);
    const root = join(dir, "package");
    return {
      version: JSON.parse(readFileSync(join(root, "package.json"), "utf8"))
        .version,
      styles: stylesIn(join(root, "styles")),
    };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/** 저장소의 changeset 과 CHANGELOG 에서 없앴다고 적은 이름을 읽는다. */
const readDeclared = (version) =>
  declaredRemovals({
    changesets: readdirSync(CHANGESETS)
      .filter((file) => file.endsWith(".md") && !/^readme\.md$/i.test(file))
      .map((file) => readFileSync(join(CHANGESETS, file), "utf8")),
    changelog: readFileSync(join(UI, "CHANGELOG.md"), "utf8"),
    version,
  });

const fail = (lines) => {
  counts.problems += 1;
  console.error(lines.join("\n"));
  process.exitCode = 1;
};

function main() {
  if (!existsSync(join(UI, "styles")))
    return fail([
      "❌ styles/ 가 없다. 먼저 `npm run build:styles` 를 실행할 것.",
    ]);

  let latest;
  try {
    latest = fetchPublished();
  } catch (error) {
    return fail([
      `❌ npm 에서 ${PACKAGE}@latest 를 받지 못해 견주지 못했다. 네트워크를 확인하고 다시 돌린다`,
      `   ${error.message}`,
    ]);
  }

  const published = surfaceOf(latest.styles);
  counts.published = latest.version;
  const countNames = (byFile) =>
    new Set(Object.values(byFile).flatMap((names) => [...names])).size;
  counts.tokens = countNames(published.tokens);
  counts.defaults = countNames(published.defaults);
  counts.hooks = published.hooks.size;
  if (counts.tokens === 0 || counts.defaults === 0 || counts.hooks === 0)
    return fail([
      "❌ 나간 판에서 토큰이나 기본 선언이나 훅을 0 개 셌다 — 정규식이 늙었다",
    ]);

  const lost = lostNames(published, surfaceOf(stylesIn(join(UI, "styles"))));
  const declared = readDeclared(latest.version);
  counts.lost = lost.size;
  counts.declared = declared.size;
  const { undeclared, untrue } = judge(lost, declared);

  if (undeclared.length > 0)
    fail([
      `❌ npm 의 ${latest.version} 에 있던 공개 CSS 변수 ${undeclared.length}개가 새 빌드에 없다`,
      ...undeclared.map((name) => `  - ${name} (${lost.get(name).join(", ")})`),
      "  실수로 지웠으면 되살린다. 이름을 바꿨으면 옛 이름도 다음 minor 까지 함께 둔다(README 「버전 정책」).",
      "  약속한 기간이 지나 없애는 것이면 minor changeset 본문에 이 줄을 적고, 옮기는 방법을 다른 줄에 적는다:",
      `    **BREAKING** 없앤 CSS 변수: ${undeclared.map((name) => `\`${name}\``).join(", ")}`,
      `  이 브랜치가 ${latest.version} 배포보다 오래됐으면 먼저 dev 를 합친다.`,
    ]);
  if (untrue.length > 0)
    fail([
      `❌ 없앴다고 적었는데 새 빌드에 아직 있거나 ${latest.version} 에 없던 이름 ${untrue.length}개 — changeset 이나 CHANGELOG 의 「없앤 CSS 변수」 줄을 고친다`,
      ...untrue.map((name) => `  - ${name}`),
    ]);
  if (counts.problems === 0)
    console.log(
      `✅ npm ${latest.version} 의 공개 CSS 변수(토큰 ${counts.tokens} · 훅 ${counts.hooks})가 새 빌드에 있다${lost.size > 0 ? ` — 적고 없앤 것 ${lost.size}` : ""}`,
    );
}

main();
