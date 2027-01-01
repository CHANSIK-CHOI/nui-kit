#!/usr/bin/env node
/**
 * npm 에 마지막으로 나간 `@nui-kit/react` 의 공개 CSS 변수 이름이 새 빌드에도 모두 있는지 본다. `verify:pkg` 안에서 돈다.
 *
 * 왜 있나: CSS 는 없는 변수를 써도 오류를 내지 않는다. 이름이 사라지면 쓰는 쪽이 적어 둔 높이나 색이 조용히
 * 무시되고 기본값으로 돌아간다. 이름을 바꾸거나 지워도 빌드와 다른 검사는 모두 통과했다.
 *
 * 보는 이름은 둘이다.
 *   토큰 — `styles/*.css` 가 선언하는 `--nui-…`. 파일마다 견준다(`tokens.css` 만 가져다 쓰는 프로젝트가 있다).
 *          `:root` 에 조건 없이 선언하던 이름이 다크, `@media`, `@supports`, 컴포넌트 안에만 남아도 사라진 것이다
 *   훅   — `var()` 로 읽기만 하는 `--nui-<컴포넌트>--…`. 선언이 없으니 읽는 자리가 사라지면 사라진 것이다.
 *          여러 자리에서 읽는 훅은 한 자리라도 새 이름으로 바뀌면 사라진 것이다. 그 자리에서는 쓰는 쪽 값이 안 먹는다
 * `--nui-_*` 와, 컴포넌트가 인라인 style 로 넣는 배선 값(`--nui-scroll-lock-top` 등)은 공개 API 가 아니라 보지 않는다.
 *
 * 일부러 없앨 때: minor changeset 본문에 아래 줄을 적으면 그 이름만 지나간다. 이 줄은 CHANGELOG 로 그대로 나가
 * 쓰는 쪽이 읽는다. 이름은 줄이지 않고 하나씩 백틱으로 적고, 옮기는 방법은 다른 줄에 적는다.
 *   **BREAKING** 없앤 CSS 변수: `--nui-a`, `--nui-b`
 * 길면 쉼표 뒤에서 줄을 바꾼다. 윗줄과 다음 줄에 이름과 쉼표만 있을 때 이어 읽는다(설명 글에 나온 이름을 없앤 것으로 읽지 않으려고).
 * `changeset version` 이 changeset 을 CHANGELOG 로 옮긴 뒤에는 CHANGELOG 의 아직 안 나간 판에서 같은 줄을 읽는다.
 * 적은 이름이 새 빌드 어디에든 남아 있으면 그것도 실패다(CHANGELOG 가 틀린 말을 하게 된다). 토큰은 선언만, 훅은 읽는 자리만 본다.
 * 여러 CSS 파일이 선언하는 토큰을 한 파일에서만 없앨 때는 파일 이름을 함께 적는다. 파일마다 한 줄이다.
 *   **BREAKING** 없앤 CSS 변수(`font-pretendard.css`): `--nui-a`
 *
 * 못 보는 것: 값만 바뀐 것, 이름은 남았는데 컴포넌트가 더는 읽지 않는 토큰, 프리셋 테마(`styles/themes/`),
 *   여러 자리에서 읽는 훅을 한 자리에서 새 이름 없이 뺀 것(안쪽 변수로 모은 것과 가를 수 없다),
 *   그 자리에서 이미 나간 다른 훅으로 바꾼 것, 선택자나 속성까지 함께 바꾼 것,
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

const TOKEN = /^--nui-(?!_)[\w-]+$/;
const HOOK = /var\(\s*(--nui-(?!_)[a-z0-9]+(?:-[a-z0-9]+)*--[\w-]+)/gi;
const NAME_LIST = "[ \\t]*`--nui-[\\w-]+`(?:,[ \\t]*`--nui-[\\w-]+`)*";
// 괄호 안은 그 파일에서만 없앴다는 뜻이다. 이름은 앞 갈래가 이름과 쉼표만 있는 줄들, 뒤 갈래가 그 한 줄이다
const REMOVED_LINE = new RegExp(
  `\\*\\*BREAKING\\*\\* 없앤 CSS 변수(?: ?\\(([^)\\n]*)\\))?:((?:[ \\t]*\\n)?${NAME_LIST}(?:,[ \\t]*\\n${NAME_LIST})*,?[ \\t]*$|.*)`,
  "gm",
);

/** 토큰을 선언한 자리. 수가 클수록 넓게 걸린다. `mode` 는 다크와 `@media`, `conditional` 은 `@supports` 와 `@container` 다. */
const REACH = { mode: 0, conditional: 1, component: 2, root: 3 };

const namesIn = (text, pattern) =>
  new Set([...text.matchAll(pattern)].map((match) => match[1]));

/**
 * CSS 의 선언을 하나씩 편다. `outer` 는 선택자를 감싼 블록이다. `@layer` 는 조건이 아니라 적지 않는다.
 * @returns {{ outer: string, selectors: string[], property: string, value: string }[]}
 */
function declarationsOf(css) {
  const code = css
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/"[^"]*"|'[^']*'/g, '""');
  const declarations = [];
  const blocks = [];
  for (const [, text, mark] of code.matchAll(/([^{};]*)([{};])/g)) {
    if (mark === "{") {
      blocks.push(text.trim());
      continue;
    }
    const [, property, value] = text.match(/^\s*([\w-]+)\s*:([\s\S]*)$/) ?? [];
    if (property)
      declarations.push({
        outer: blocks
          .slice(0, -1)
          .filter((block) => !block.startsWith("@layer"))
          .join(" "),
        selectors: (blocks.at(-1) ?? "").split(",").map((part) => part.trim()),
        property,
        value,
      });
    if (mark === "}") blocks.pop();
  }
  return declarations;
}

/** `:root, [data-theme=light]` 처럼 묶어도 `:root` 가 그대로 있으면 늘 걸린다. `html` 이나 `:where(:root)` 는 세지 않는다. */
function reachOf({ outer, selectors }) {
  const isMode =
    /@media|\[data-theme/.test(outer) ||
    selectors[0].startsWith("@media") ||
    selectors.every((selector) => selector.includes("[data-theme"));
  if (isMode) return REACH.mode;
  if (outer || selectors[0].startsWith("@")) return REACH.conditional;
  return selectors.includes(":root") ? REACH.root : REACH.component;
}

/**
 * `tokens` 는 파일마다 토큰 이름과 가장 넓은 선언 자리(`REACH`), `reads` 는 선택자와 속성마다 읽는 훅이다(두 번 읽으면 두 번 든다).
 * @param {Record<string, string>} styles 파일 이름과 CSS
 */
function surfaceOf(styles) {
  const tokens = {};
  const hooks = new Set();
  const reads = new Map();
  for (const [file, css] of Object.entries(styles)) {
    tokens[file] = new Map();
    for (const declaration of declarationsOf(css)) {
      const { outer, selectors, property, value } = declaration;
      if (TOKEN.test(property))
        tokens[file].set(
          property,
          Math.max(tokens[file].get(property) ?? 0, reachOf(declaration)),
        );
      const names = [...value.matchAll(HOOK)].map((match) => match[1]);
      if (names.length === 0) continue;
      for (const selector of selectors) {
        const place = [file, outer, selector, property]
          .filter(Boolean)
          .join(" ");
        reads.set(place, [...(reads.get(place) ?? []), ...names]);
      }
      for (const name of names) hooks.add(name);
    }
  }
  return { tokens, hooks, reads };
}

/** 선언이 사라졌거나 전보다 좁은 자리에만 남은 토큰. 파일에서 아예 사라졌으면 자리에 파일 이름만 적는다. */
function lostTokens(published, built) {
  const lost = new Map();
  for (const [file, names] of Object.entries(published.tokens))
    for (const [name, reach] of names) {
      const builtReach = built.tokens[file]?.get(name) ?? -1;
      if (builtReach >= reach) continue;
      const left = [
        "다크나 @media 안",
        "@supports 같은 조건 블록",
        "컴포넌트 안",
      ][builtReach];
      const place = left ? `${file} — 선언이 ${left}에만 남음` : file;
      lost.set(name, [...(lost.get(name) ?? []), place]);
    }
  return lost;
}

/**
 * 읽는 자리가 모두 사라졌거나, 한 자리라도 처음 보는 훅으로 바뀐 훅.
 * 안쪽 변수로 모은 것은 그 자리에 새 훅이 없어 지나간다.
 */
function lostHooks(published, built) {
  const lost = new Map();
  for (const name of published.hooks)
    if (!built.hooks.has(name)) lost.set(name, ["컴포넌트 훅"]);
  for (const [place, names] of published.reads) {
    const now = built.reads.get(place) ?? [];
    const added = now.filter((name) => !published.hooks.has(name));
    if (added.length === 0) continue;
    const timesIn = (list, name) => list.filter((one) => one === name).length;
    const swapped = [...new Set(names)].filter(
      (name) =>
        built.hooks.has(name) && timesIn(now, name) < timesIn(names, name),
    );
    for (const name of swapped)
      lost.set(name, [
        ...(lost.get(name) ?? []),
        `${place} 가 ${[...new Set(added)].join(", ")} 로 바뀜`,
      ]);
  }
  return lost;
}

/** 나간 판에 있고 새 빌드에 없는 이름. 값은 그 이름이 있던 자리다. */
const lostNames = (published, built) =>
  new Map([...lostTokens(published, built), ...lostHooks(published, built)]);

/** 한 파일에서만 없앤 이름의 열쇠. */
const inFile = (file, name) => `${file} ${name}`;

/** 괄호에 적은 파일 이름. 백틱으로 파일 하나만 적은 것이 아니면 괄호째 돌려줘, 사라진 파일과 맞지 않아 실패하게 한다. */
const fileIn = (written) =>
  written.match(/^`([\w.-]+\.css)`$/)?.[1] ?? `(${written})`;

/**
 * 없앴다고 적은 이름. 파일과 함께 적은 것은 `inFile` 로 든다. minor 나 major 로 올리는 changeset 과, CHANGELOG 에서 `version` 보다 위에 있는(아직 안 나간) 판만 읽는다.
 * @param {{ changesets: string[], changelog: string, version: string }} notes
 */
function declaredRemovals({ changesets, changelog, version }) {
  // CRLF 로 저장한 글도 같게 읽는다
  const toLf = (text) => text.replaceAll("\r\n", "\n");
  const bumps = changesets
    .map(toLf)
    .filter((text) =>
      /@nui-kit\/react["']?\s*:\s*["']?(?:minor|major)/.test(
        text.split("---")[1] ?? "",
      ),
    );
  const log = toLf(changelog);
  const publishedAt = log.indexOf(`\n## ${version}\n`);
  const unreleased = publishedAt < 0 ? "" : log.slice(0, publishedAt);
  return new Set(
    [...bumps, unreleased].flatMap((text) =>
      [...text.matchAll(REMOVED_LINE)].flatMap(([, written, list]) =>
        [...namesIn(list, /`(--nui-[\w-]+)`/g)].map((name) =>
          written === undefined ? name : inFile(fileIn(written), name),
        ),
      ),
    ),
  );
}

/** 새 빌드에 선언이 남은 토큰이나 읽는 자리가 남은 훅. 일부 자리만 바뀐 것이라 파일 없이는 없앴다고 적을 수 없다. */
const isLeft = (built, name) =>
  built.hooks.has(name) ||
  Object.values(built.tokens).some((names) => names.has(name));

/**
 * 파일과 함께 적은 이름은 사라진 파일을 모두 적었을 때만 지나간다. 좁은 자리에 남은 것과 훅은 자리가 파일 이름이 아니라 걸린다.
 * @returns {{ undeclared: string[], untrue: string[] }}
 */
function judge(lost, declared, built) {
  const goneInFile = new Set(
    [...lost].flatMap(([name, places]) =>
      places.map((place) => inFile(place, name)),
    ),
  );
  return {
    undeclared: [...lost]
      .filter(
        ([name, places]) =>
          !declared.has(name) &&
          !places.every((place) => declared.has(inFile(place, name))),
      )
      .map(([name]) => name),
    untrue: [...declared].filter(
      (entry) =>
        !goneInFile.has(entry) && (!lost.has(entry) || isLeft(built, entry)),
    ),
  };
}

if (process.argv.includes("--selftest")) {
  const base = {
    "tokens.css": ":root{--nui-a:1px;--nui-a-b:2px}",
    "index.css": ":root{--nui-a:1px;--nui-a-b:2px}",
    "button.css":
      ".nui-button{--nui-_h:1px;height:var(--nui-button--height, var(--nui-_h));top:var(--nui-wire, 0)}",
    "modes.css":
      "@layer nui.tokens{:root{--nui-d:1px;--nui-m:1ms}@media(prefers-color-scheme: dark){:root:not([data-theme=light]){--nui-d:2px;--nui-n:1px}}:root[data-theme=dark]{--nui-d:2px;--nui-n:1px}@media(prefers-reduced-motion: reduce){:root{--nui-m:0ms}}@supports (color:red){:root{--nui-s:1px}}}",
    "popup.css":
      ".nui-popup{--nui-p:1px;border:var(--nui-popup--line, 1px)}.nui-popup__x{top:var(--nui-popup--line, 1px)}.nui-popup__y{box-shadow:0 var(--nui-popup--line, 1px),1px var(--nui-popup--line, 1px)}",
  };
  const movedB = (wrapped) => ({
    "tokens.css": `:root{--nui-a:1px}${wrapped}`,
  });
  const withoutBoth = {
    "tokens.css": ":root{--nui-z:0}",
    "index.css": ":root{--nui-z:0}",
  };
  const note = (bump, body) =>
    `---\n${bump ? `"@nui-kit/react": ${bump}\n` : ""}---\n\n${body}\n`;
  const line = "**BREAKING** 없앤 CSS 변수: `--nui-a`";
  const lineIn = (file) => line.replace("변수:", `변수(\`${file}\`):`);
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
      "위반 한 자리만 바꾼 훅을 없앴다고 적음",
      {
        "popup.css": base["popup.css"].replace("popup--line", "popup--edge"),
      },
      { changesets: [note("minor", line.replace("-a`", "-popup--line`"))] },
      "",
      "--nui-popup--line",
    ],
    [
      "위반 컴포넌트 안으로 옮긴 토큰을 없앴다고 적음",
      {
        "tokens.css": `${withoutA["tokens.css"]}.nui-x{--nui-a:1px}`,
        "index.css": withoutA["index.css"],
      },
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
    [
      "위반 컴포넌트 안으로 옮김",
      movedB(".nui-button{--nui-a-b:2px}"),
      {},
      "--nui-a-b",
      "",
    ],
    [
      "위반 @supports 안으로 옮김",
      movedB("@supports (color:red){:root{--nui-a-b:2px}}"),
      {},
      "--nui-a-b",
      "",
    ],
    [
      "위반 @supports 에만 있던 이름이 @media 에만 남음",
      {
        "modes.css": base["modes.css"].replace(
          "@supports (color:red)",
          "@media print",
        ),
      },
      {},
      "--nui-s",
      "",
    ],
    [
      "위반 @supports 에만 있던 이름이 다크에만 남음",
      {
        "modes.css": base["modes.css"].replace(
          "@supports (color:red){:root{",
          "@supports (color:red){:root[data-theme=dark]{",
        ),
      },
      {},
      "--nui-s",
      "",
    ],
    [
      "통과 @supports 에만 있던 이름을 :root 로 옮김",
      {
        "modes.css": base["modes.css"].replace(
          "@supports (color:red){:root{--nui-s:1px}}",
          ":root{--nui-s:1px}",
        ),
      },
      {},
      "",
      "",
    ],
    [
      "위반 두 겹 조건 안으로 옮김",
      movedB(
        "@media(width>1px){@supports (color:red){.nui-x{top:0}:root{--nui-a-b:2px}}}",
      ),
      {},
      "--nui-a-b",
      "",
    ],
    [
      "위반 컴포넌트에 선언하던 이름이 @media 에만 남음",
      {
        "popup.css": base["popup.css"]
          .replace("--nui-p:1px;", "")
          .concat("@media print{.nui-popup{--nui-p:1px}}"),
      },
      {},
      "--nui-p",
      "",
    ],
    [
      "통과 :root 를 [data-theme=light] 와 묶음",
      {
        "modes.css": base["modes.css"].replace(
          "{:root{--nui-d",
          "{:root,[data-theme=light]{--nui-d",
        ),
      },
      {},
      "",
      "",
    ],
    [
      "위반 여러 자리에서 읽는 훅을 한 자리만 바꿈",
      {
        "popup.css": base["popup.css"].replace("popup--line", "popup--edge"),
      },
      {},
      "--nui-popup--line",
      "",
    ],
    [
      "위반 한 선언이 두 번 읽는 훅을 한 번만 바꿈",
      {
        "popup.css": base["popup.css"].replace(
          /popup--line(?!.*popup--line)/,
          "popup--edge",
        ),
      },
      {},
      "--nui-popup--line",
      "",
    ],
    [
      "통과 새 훅이 옛 훅도 읽음",
      {
        "popup.css": base["popup.css"].replace(
          "var(--nui-popup--line, 1px)",
          "var(--nui-popup--edge, var(--nui-popup--line, 1px))",
        ),
      },
      {},
      "",
      "",
    ],
    [
      "통과 훅을 안쪽 변수로 모음",
      {
        "popup.css":
          ".nui-popup{--nui-p:1px;--nui-_l:var(--nui-popup--line, 1px);border:var(--nui-_l)}.nui-popup__x{top:var(--nui-_l)}",
      },
      {},
      "",
      "",
    ],
    [
      "통과 쉼표 뒤에서 줄을 바꿔 적음",
      withoutBoth,
      { changesets: [note("minor", `- ${line},\n  \`--nui-a-b\``)] },
      "",
      "",
    ],
    [
      "위반 다음 줄의 설명 글에 이름이 나옴",
      withoutBoth,
      {
        changesets: [
          note("minor", `${line},\n\`--nui-a-b\` 는 그대로 둡니다`),
          note("minor", `${line}\n\`--nui-a-b\``),
          note("minor", `${line}. 대신 쓸 이름:\n\`--nui-a-b\``),
        ],
      },
      "--nui-a-b",
      "",
    ],
    [
      "통과 CRLF 로 저장한 글에서 줄을 바꿔 적음",
      withoutBoth,
      {
        changesets: [
          note("minor", `${line},\n\`--nui-a-b\``).replaceAll("\n", "\r\n"),
        ],
      },
      "",
      "",
    ],
    [
      "통과 CRLF 로 저장한 CHANGELOG 의 안 나간 판에 적음",
      withoutA,
      {
        changelog: `# x\r\n\r\n## 1.1.0\r\n\r\n- ${line}\r\n\r\n## 1.0.0\r\n`,
      },
      "",
      "",
    ],
    [
      "통과 한 파일에서만 없애고 파일과 함께 적음",
      { "tokens.css": withoutA["tokens.css"] },
      { changesets: [note("minor", lineIn("tokens.css"))] },
      "",
      "",
    ],
    [
      "통과 두 파일에서 없애고 파일마다 적음",
      withoutA,
      {
        changesets: [
          note("minor", `${lineIn("tokens.css")}\n\n${lineIn("index.css")}`),
        ],
      },
      "",
      "",
    ],
    [
      "위반 한 파일에서만 없애고 파일 없이 적음",
      { "tokens.css": withoutA["tokens.css"] },
      { changesets: [note("minor", line)] },
      "",
      "--nui-a",
    ],
    [
      "위반 두 파일에서 없애고 한 파일만 적음",
      withoutA,
      { changesets: [note("minor", lineIn("tokens.css"))] },
      "--nui-a",
      "",
    ],
    [
      "위반 없애지 않은 파일을 적음",
      { "tokens.css": withoutA["tokens.css"] },
      { changesets: [note("minor", lineIn("index.css"))] },
      "--nui-a",
      "index.css --nui-a",
    ],
    [
      "위반 한 괄호에 파일 둘을 적음",
      withoutA,
      { changesets: [note("minor", lineIn("tokens.css`, `index.css"))] },
      "--nui-a",
      "(`tokens.css`, `index.css`) --nui-a",
    ],
    [
      "위반 괄호에 파일이 아니라 실패 글의 자리를 적음",
      { "button.css": ".nui-button{--nui-_h:1px}" },
      {
        changesets: [
          note(
            "minor",
            "**BREAKING** 없앤 CSS 변수(컴포넌트 훅): `--nui-button--height`",
          ),
        ],
      },
      "--nui-button--height",
      "(컴포넌트 훅) --nui-button--height",
    ],
    [
      "위반 그 파일의 다크에 남기고 파일과 함께 적음",
      {
        "tokens.css": `${withoutA["tokens.css"]}[data-theme=dark]{--nui-a:1px}`,
      },
      { changesets: [note("minor", lineIn("tokens.css"))] },
      "--nui-a",
      "tokens.css --nui-a",
    ],
  ];
  let failed = 0;
  for (const [name, changed, notes, undeclared, untrue] of cases) {
    const built = surfaceOf({ ...base, ...changed });
    const got = judge(
      lostNames(surfaceOf(base), built),
      declaredRemovals({
        changesets: [],
        changelog: "",
        version: "1.0.0",
        ...notes,
      }),
      built,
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

/**
 * npm 의 `latest` 를 임시 폴더에 받아 판 번호와 CSS 를 읽는다.
 * 캐시에 남은 옛 판과 견주지 않게 빈 캐시로 받는다.
 * npm 이 답 없이 매달리면 스스로 포기하고 까닭을 찍게 요청마다 20초로 줄이고, 그래도 안 끝나면 2분에 끊는다.
 */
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
        "--cache",
        join(dir, "cache"),
        "--loglevel=error",
        "--fetch-timeout=20000",
        "--fetch-retry-maxtimeout=20000",
        "--pack-destination",
        dir,
      ],
      { cwd: UI, encoding: "utf8", stdio: "pipe", timeout: 120_000 },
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

/** 나간 판에서 본 수를 영수증에 적는다. 이름은 파일이 달라도 한 번만 센다. */
function countSurface({ tokens, hooks }) {
  const entries = Object.values(tokens).flatMap((names) => [...names]);
  const inRoot = entries.filter(([, reach]) => reach === REACH.root);
  counts.tokens = new Set(entries.map(([name]) => name)).size;
  counts.defaults = new Set(inRoot.map(([name]) => name)).size;
  counts.hooks = hooks.size;
}

/**
 * 붙여 넣을 줄. 다 없앤 이름은 한 줄에, 다른 파일에 남은 토큰은 사라진 파일마다 한 줄에 적는다.
 * 사라지지 않은 이름과, 적어도 지나가지 않는 이름(좁은 자리에 남았거나 일부만 바뀐 것)은 뺀다.
 */
function removalGuide(names, lost, built) {
  const byFile = new Map();
  for (const name of names) {
    const places = isLeft(built, name) ? lost.get(name) : [""];
    if (
      !lost.has(name) ||
      places.some((place) => place && !place.endsWith(".css"))
    )
      continue;
    for (const file of places)
      byFile.set(file, [...(byFile.get(file) ?? []), `\`${name}\``]);
  }
  if (byFile.size === 0) return [];
  return [
    "  약속한 기간이 지나 없애는 것이면 minor changeset 본문에 이 줄을 적고, 옮기는 방법을 다른 줄에 적는다:",
    ...[...byFile].map(
      ([file, list]) =>
        `    **BREAKING** 없앤 CSS 변수${file && `(\`${file}\`)`}: ${list.join(", ")}`,
    ),
  ];
}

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
      // 오류로 끝나면 message 에 npm 이 stderr 에 찍은 까닭이 들어 있다
      `   ${error.code === "ETIMEDOUT" ? "2분 안에 끝나지 않아 끊었다" : error.message.trim()}`,
    ]);
  }

  const published = surfaceOf(latest.styles);
  counts.published = latest.version;
  countSurface(published);
  if (counts.tokens === 0 || counts.defaults === 0 || counts.hooks === 0)
    return fail([
      "❌ 나간 판에서 토큰이나 기본 선언이나 훅을 0 개 셌다 — 정규식이 늙었다",
    ]);

  const built = surfaceOf(stylesIn(join(UI, "styles")));
  const lost = lostNames(published, built);
  const declared = readDeclared(latest.version);
  counts.lost = lost.size;
  counts.declared = declared.size;
  const { undeclared, untrue } = judge(lost, declared, built);

  if (undeclared.length > 0)
    fail([
      `❌ npm 의 ${latest.version} 에 있던 공개 CSS 변수 ${undeclared.length}개가 새 빌드에 없거나 일부 자리에서 안 먹는다`,
      ...undeclared.map((name) => `  - ${name} (${lost.get(name).join(", ")})`),
      "  실수로 지웠으면 되살린다. 이름을 바꿨으면 옛 이름도 다음 minor 까지 함께 둔다(README 「버전 정책」).",
      "  훅은 `var(새 이름, var(옛 이름, 기본값))` 으로 읽으면 둘 다 먹는다. 일부 자리만 바뀐 훅은 이렇게 고친다.",
      ...removalGuide(undeclared, lost, built),
      `  이 브랜치가 ${latest.version} 배포보다 오래됐으면 먼저 dev 를 합친다.`,
    ]);
  if (untrue.length > 0)
    fail([
      `❌ 없앴다고 적었는데 새 빌드에 아직 있거나 ${latest.version} 에 없던 이름 ${untrue.length}개 — changeset 이나 CHANGELOG 의 「없앤 CSS 변수」 줄을 고친다`,
      ...untrue.map((name) => `  - ${name}`),
      ...removalGuide(untrue, lost, built),
    ]);
  if (counts.problems === 0)
    console.log(
      `✅ npm ${latest.version} 의 공개 CSS 변수(토큰 ${counts.tokens} · 훅 ${counts.hooks})가 새 빌드에 있다${lost.size > 0 ? ` — 적고 없앤 것 ${lost.size}` : ""}`,
    );
}

main();
