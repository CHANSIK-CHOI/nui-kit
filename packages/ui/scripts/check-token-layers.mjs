#!/usr/bin/env node
/**
 * 토큰 계층과 역할군 규율을 **소스(SCSS)** 에서 검사한다.
 * 규칙은 아래 검사 항목의 주석이 갖는다.
 *
 * 왜 필요한가 — 계열별 이식을 마친 뒤 측정했더니 hover 배경에 세 가지 토큰이,
 * 포커스 링에 세 가지 크기가 기준 없이 섞여 있었다. 토큰은 충분했지만 선택
 * 규칙이 없어서 컴포넌트마다 다르게 골랐다. 문서만 있으면 다시 어긋난다.
 *
 * 검사 대상은 빌드된 CSS 가 아니라 **소스** 다 — 어떤 토큰 이름을 참조했는지는
 * 컴파일 뒤에는 알 수 없기 때문이다(`var()` 로 남지만 중첩 alias 는 사라진다).
 */
import { readdirSync, readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

// ⚠️ 한글 경로가 percent-encoding 되므로 fileURLToPath 를 쓴다.
const COMPONENTS_DIR = join(
  dirname(fileURLToPath(import.meta.url)),
  "..",
  "src",
  "styles",
  "components",
);

/**
 * 컴포넌트가 직접 참조하면 안 되는 primitive 색(색표) — `color-brand-9` · `color-gray-a3` · `color-white`.
 * `DESIGN.md` 의 semantic 이름도 `color-` 로 시작한다(`color-bg-brand`). 갈래 다섯은 색표가 아니다.
 */
const PRIMITIVE_COLOR =
  /v\("(color-(?!(?:bg|text|line|layer|status)-)[a-z0-9-]+)"\)/g;

/**
 * 역할군 ↔ CSS 속성.
 * 토큰 이름이 왼쪽 패턴에 걸리면, 오른쪽 속성에만 쓸 수 있다.
 */
const ROLE_RULES = [
  {
    role: "글자색",
    token: /^(text-[a-z-]+|control-text[a-z-]*|action-fg[a-z-]*)$/,
    allow: /^(color|caret-color|-webkit-text-fill-color|fill|stroke)$/,
  },
  {
    role: "테두리색",
    // `border-width*` 는 색이 아니라 두께이므로 제외한다.
    token:
      /^(border-(?!width)[a-z-]+|control-border[a-z-]*|action-border[a-z-]*)$/,
    // shorthand(`border-top: 1px solid var(…)`)도 허용한다.
    allow: /^(border[a-z-]*|outline[a-z-]*|box-shadow)$/,
  },
  {
    role: "배경",
    token:
      /^(surface-[a-z-]+|layer-[a-z-]+|control-bg[a-z-]*|action-bg[a-z-]*|status-[a-z-]+|gradient-[a-z-]+)$/,
    allow: /^(background[a-z-]*)$/,
  },
  // `DESIGN.md` 머리 값 colors 의 이름. 갈래의 쓰임은 그 첫 주석이 정한다 — bg(바탕) · text(글자와 아이콘) ·
  // line(테두리, 구분선, 포커스) · layer(겹쳐 쌓이는 면). status 는 한 갈래에 셋이 섞여 있어 끝 낱말로 나눈다.
  {
    role: "글자색",
    token:
      /^color-(text-[a-z-]+|status-[a-z]+-(on-solid|text(-strong|-on-inverse)?))$/,
    allow: /^(color|caret-color|-webkit-text-fill-color|fill|stroke)$/,
  },
  {
    role: "테두리색",
    // `box-shadow` 는 자리를 밀지 않는 1px 선에 쓴다(Popup 스크롤 경계의 inset).
    token: /^color-line-(?!focus)[a-z-]+$/,
    allow: /^(border[a-z-]*|outline[a-z-]*|box-shadow)$/,
  },
  {
    role: "포커스 색",
    // 링은 outline 으로 그리고 그림자로 그리지 않는다(`DESIGN.md` Shapes 포커스 링). 포커스가 온 입력 칸은 테두리도 이
    // 색으로 바뀐다(머리 값 line.focus 주석). 색만 바꾼다 — 두께까지 적는 `border` 는 자리를 밀 수 있어 막는다.
    token: /^color-line-focus$/,
    allow: /^(border(-[a-z]+)*-color|outline[a-z-]*)$/,
  },
  {
    role: "반전 면 위 포커스 링색",
    token: /^color-line-focus-on-inverse$/,
    allow: /^outline[a-z-]*$/,
  },
  {
    role: "상태 테두리색",
    // 오류 입력 칸은 테두리와 포커스 링이 함께 쓴다. 링이라 그림자에는 쓰지 않는다.
    token: /^color-status-[a-z]+-line$/,
    allow: /^(border[a-z-]*|outline[a-z-]*)$/,
  },
  {
    role: "배경",
    token:
      /^color-(bg-[a-z-]+|layer-[a-z-]+|status-[a-z]+-(solid|soft)(-hover|-pressed)?)$/,
    allow: /^(background[a-z-]*)$/,
  },
];

/** `DESIGN.md` 의 semantic 색 이름 꼴 — 위 규칙 어디에도 들지 않으면 역할을 모르는 이름이다 */
const SEMANTIC_COLOR = /^color-(bg|text|line|layer|status)-/;

/**
 * 표면 hover 에 쓰면 안 되는 토큰 — 정적인 면(카드·구분 영역·읽기 전용)의 배경이다.
 * hover 는 `control-bg-hover`, active 는 `control-bg-active` 로 통일한다
 * (design-system.md §2-3).
 * 값은 대신 쓸 이름이다. 옛 이름은 옛 이름끼리, `DESIGN.md` 이름은 `DESIGN.md` 이름끼리 잇는다.
 */
const HOVER_BG_FORBIDDEN = new Map([
  ["surface-neutral-soft", "control-bg-hover"],
  ["surface-neutral-subtle", "control-bg-hover"],
  ["control-bg-subtle", "control-bg-hover"],
  ["control-bg-readonly", "control-bg-hover"],
  // 가만히 있는 면 (`DESIGN.md` 머리 값 colors.bg 의 주석). `neutral-faint` 는 hover 와 값이 같아도 역할이 다르다
  ["color-bg-neutral-faint", "color-bg-hover"],
  ["color-bg-neutral-subtle", "color-bg-hover"],
  ["color-bg-subtle", "color-bg-hover"],
  ["color-bg-field-readonly", "color-bg-hover"],
  // 채움 면과 연한 면은 hover 이름을 따로 갖는다 (`DESIGN.md` Colors 9번)
  ["color-bg-brand", "color-bg-brand-hover"],
  ["color-bg-brand-soft", "color-bg-brand-soft-hover"],
  ["color-bg-secondary", "color-bg-secondary-hover"],
  ["color-bg-secondary-soft", "color-bg-secondary-soft-hover"],
  ["color-bg-neutral", "color-bg-neutral-hover"],
  ["color-bg-neutral-soft", "color-bg-neutral-soft-hover"],
  ["color-status-danger-solid", "color-status-danger-solid-hover"],
  ["color-status-danger-soft", "color-status-danger-soft-hover"],
]);

/** 주소 함수의 머리. 따옴표 없는 주소면 닫는 괄호까지 모두 글자다 */
const URL_HEAD = /(?<![\w-])(?:-[a-z]+-)?(?:url(?:-prefix)?|domain)\(\s*/iy;
/** 따옴표 없는 주소에 들 수 없는 것. 나오면 주소가 아니라 보통 함수다(`url($base + "a")`) */
const NOT_URL = /["'($]|\s+(?!\s|\))/y;
const BLOCK_COMMENT = /\/\*[\s\S]*?\*\//y;
const LINE_COMMENT = /\/\/[^\n\r\f]*/y;
/** `@else` 앞의 주석. Sass 가 공백처럼 건너뛰어 안의 보간을 읽지 않는다 */
const BEFORE_ELSE =
  /(?:\s|\/\*(?:[^*]|\*(?!\/))*\*\/|\/\/[^\n\r\f]*(?![^\n\r\f]))*@else/y;
const CLOSER = { "{": "}", "(": ")", "[": "]" };
const blank = (text) => text.replace(/[^\n]/g, " ");

/**
 * 주석에 적힌 이름만 지운 코드 — 1) · 2) · 4) 절이 함께 쓴다. 주석의 색 이름은 화면에 나오지 않는다.
 * 주석을 통째로 걷지 않고 그 안의 `v(` 만 `v[` 로 바꾼다. 주석 밖은 한 글자도 달라지지 않아, 주석 밖에 쓴 이름은 그대로 걸린다.
 *
 * 문자열 · 주소 · 커스텀 속성 값에도 `//` 와 `/*` 가 글자로 든다. 정규식은 겹친 보간에서 짝을 놓쳐, 앞에서부터 한 글자씩
 * 읽으며 지금 무엇이 열려 있는지 `open` 에 쌓는다. 주석으로 보는 자리는 Sass 와 같다
 * (순수 CSS `@function` 의 `result:` 값에서 `//` 를 주석으로 읽는 것만 다르다).
 *   text     주석이 없는 곳 (문자열 · 주소 · 문장 자리의 블록 주석)
 *   slashes  `//` 가 글자인 곳 (커스텀 속성 값). 문장 첫머리의 `--` 로 열고, 콜론을 지나면 켠다
 *   mute     이름을 지우는 곳 (문장 자리의 블록 주석. Sass 가 그 안의 보간을 읽어 `*\/` 하나로 끝을 못 정한다)
 *
 * `bare` 를 켜면 주석을 빈칸으로, 글자로 든 중괄호와 세미콜론을 `_` 로 바꾼다. 남는 중괄호가 블록과 보간뿐이다.
 * 어느 쪽이든 길이가 그대로라 같은 자리를 가리킨다.
 */
function withoutCommentNames(css, bare = false) {
  const open = [{ close: "" }];
  let out = "";
  let at = 0;
  let head = true; // 문장의 첫머리인가
  let plainCall = -1; // 주소가 아니라 보통 함수로 다시 읽을 자리
  const read = (pattern) => {
    pattern.lastIndex = at;
    return pattern.exec(css)?.[0];
  };
  while (at < css.length) {
    const top = open.at(-1);
    const char = css[at];
    let piece = char;
    let nextHead = head && /\s/.test(char);
    if (css.startsWith("#{", at)) {
      piece = "#{";
      open.push({ close: "}", mute: top.mute, inline: true });
    } else if (top.text && css.startsWith(top.close, at)) {
      piece = top.close;
      open.pop();
      nextHead = piece === "*/";
    } else if (char === "\\" && top.close !== "*/") {
      piece = css.slice(at, at + 2);
    } else if (top.url && read(NOT_URL)) {
      plainCall = at = top.url.at;
      out = top.url.out;
      open.pop();
      continue;
    } else if (top.text) {
      if (top.mute && css.startsWith("v(", at)) piece = "v(";
    } else if (char === '"' || char === "'") {
      open.push({ close: char, text: true, mute: top.mute });
    } else if (at !== plainCall && read(URL_HEAD)) {
      piece = read(URL_HEAD);
      open.push({ close: ")", text: true, mute: top.mute, url: { at, out } });
    } else if (head && css.startsWith("--", at)) {
      piece = "--";
      open.push({ close: ";", slashes: top.slashes });
    } else if (char === ":" && top.close === ";") {
      top.slashes = true;
    } else if (CLOSER[char]) {
      // 콜론 없이 블록이 열리면 커스텀 속성이 아니라 `--` 로 시작하는 셀렉터다
      if (char === "{" && top.close === ";" && !top.slashes) open.pop();
      open.push({ ...open.at(-1), close: CLOSER[char], inline: false });
      nextHead = char === "{";
    } else if (")]};".includes(char)) {
      // 커스텀 속성 값은 `;` 없이 블록이 닫혀도 끝난다
      if (char !== ";" && top.close === ";") open.pop();
      nextHead = ";}".includes(char) && !open.at(-1).inline;
      if (char === open.at(-1).close) open.pop();
    } else if (
      head &&
      !top.slashes &&
      css.startsWith("/*", at) &&
      !read(BEFORE_ELSE)
    ) {
      piece = "/*";
      open.push({ close: "*/", text: true, mute: true });
    } else {
      const comment =
        read(BLOCK_COMMENT) ?? (top.slashes ? undefined : read(LINE_COMMENT));
      if (comment) {
        out += bare ? blank(comment) : comment.replaceAll("v(", "v[");
        at += comment.length;
        continue;
      }
      if (top.mute && css.startsWith("v(", at)) piece = "v(";
    }
    const muted = top.mute || open.at(-1).mute;
    const literal = top.text ? piece !== "#{" : char === "\\";
    if (bare && muted) out += blank(piece);
    else if (bare && literal) out += piece.replace(/[{};]/g, "_");
    else out += top.mute && piece === "v(" ? "v[" : piece;
    at += piece.length;
    head = nextHead;
  }
  return out;
}

/** 1) 절의 판정 — 색표(scale token)를 직접 참조한 이름 목록 */
function primitiveProblems(css) {
  return [...withoutCommentNames(css).matchAll(PRIMITIVE_COLOR)].map(
    (m) =>
      `primitive 색 '${m[1]}' 을 직접 참조한다 — semantic 을 쓸 것 (design-system.md §1)`,
  );
}

/** 이름 하나를 속성 하나에 쓴 것이 어긋나는지 — 2) 절의 두 판정(바로 건 것, 내부 변수로 넘긴 것)이 함께 쓴다 */
function roleMismatches(token, property) {
  const rules = ROLE_RULES.filter((rule) => rule.token.test(token));
  if (rules.length === 0 && SEMANTIC_COLOR.test(token)) {
    return [
      `역할을 모르는 색 이름 '${token}' — \`DESIGN.md\` 머리 값 colors 에 있는 이름을 쓴다. 새 이름이면 ROLE_RULES 에 더한다`,
    ];
  }
  return rules
    .filter((rule) => !rule.allow.test(property))
    .map(
      (rule) =>
        `${rule.role} 토큰 '${token}' 을 '${property}' 에 쓴다 — 역할군과 속성을 맞출 것 (tokens.md §4-3)`,
    );
}

/** 2) 절의 판정 — 역할군과 속성이 어긋난 선언 목록 */
function roleProblems(css) {
  const out = [];
  const declaration = /^\s*([a-z-]+)\s*:\s*([^;]*v\("([a-z0-9-]+)"\)[^;]*);/gm;
  for (const m of withoutCommentNames(css).matchAll(declaration)) {
    const [, property, value, last] = m;
    // 옛 이름은 선언의 마지막 v() 하나만 본다. `DESIGN.md` 이름은 선언 안에 든 것을 모두 본다
    const semantic = [...value.matchAll(/v\("([a-z0-9-]+)"\)/g)]
      .map((v) => v[1])
      .filter((name) => SEMANTIC_COLOR.test(name));
    for (const token of new Set([...semantic, last])) {
      out.push(...roleMismatches(token, property));
    }
  }
  return [...out, ...innerVarRoleProblems(css)];
}

/**
 * 내부 변수(`iv()`)로 넘긴 색 — 넣는 자리에는 속성이 없어서, 같은 파일에서 그 변수를 받는 속성까지 따라간다.
 * `DESIGN.md` 이름만 본다. 못 보는 것: 다른 파일이 받는 변수, 믹스인 인자나 Sass 변수로 넘긴 색.
 * 어느 셀렉터가 이기는지는 보지 않는다. 한 파일에서 넣은 값과 받는 속성을 모두 짝짓는다.
 *
 * 주석을 걷고, 보간 `#{…}` 을 `«…»` 로 바꿔 남는 중괄호가 블록뿐이게 한다. `#{hook(…, var(#{v(…)}))}` 처럼
 * 겹친 보간이 있어 더 바뀌지 않을 때까지 안쪽부터 바꾼다.
 */
function flattenScss(css) {
  let code = css
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/(^|[^:])\/\/.*$/gm, "$1");
  for (let before = ""; before !== code;) {
    before = code;
    code = code.replace(/#\{([^{}]*)\}/g, "«$1»");
  }
  return code;
}

/** 값이 받는 내부 변수 이름 */
const innerVarsIn = (value) =>
  [...value.matchAll(/var\(\s*«iv\("([a-z0-9-]+)"\)»/g)].map((m) => m[1]);

/** 내부 변수에 값을 넣는 선언 */
const INNER_VAR_ASSIGNMENT = /«iv\("([a-z0-9-]+)"\)»\s*:\s*([^;{}]*)[;}]/g;

/** 내부 변수 이름 → 그 변수에 넣은 값 목록. 한 변수에 넣는 자리가 여럿이면(variant · 상태) 모두 모은다 */
function innerVarValues(code) {
  const values = new Map();
  for (const [, name, value] of code.matchAll(INNER_VAR_ASSIGNMENT)) {
    values.set(name, [...(values.get(name) ?? []), value]);
  }
  return values;
}

/** 내부 변수에 들 수 있는 `DESIGN.md` 색 이름 — 내부 변수가 내부 변수를 받으면 끝까지 따라간다 */
function innerVarColors(name, valuesOf, seen = new Set()) {
  if (seen.has(name)) return [];
  seen.add(name);
  return (valuesOf(name) ?? []).flatMap((value) => [
    ...[...value.matchAll(/«v\("([a-z0-9-]+)"\)»/g)]
      .map((m) => m[1])
      .filter((token) => SEMANTIC_COLOR.test(token)),
    ...innerVarsIn(value).flatMap((next) =>
      innerVarColors(next, valuesOf, seen),
    ),
  ]);
}

/** 속성 선언. 셀렉터(`a:hover {`)와 커스텀 속성(`--x:`)은 잡지 않는다 */
const FLAT_DECLARATION =
  /(?<=^|[;{}])\s*(-?[a-z][a-z-]*)\s*:\s*([^;{}]*)[;}]/gm;

/** 2) 절의 판정 — 내부 변수로 넘긴 색의 역할군과 받는 속성이 어긋난 것 */
function innerVarRoleProblems(css) {
  const code = flattenScss(css);
  const values = innerVarValues(code);
  const out = new Set(); // 같은 변수를 여러 선언이 받아도 (이름, 변수, 속성) 하나에 한 줄
  for (const [, property, value] of code.matchAll(FLAT_DECLARATION)) {
    for (const name of innerVarsIn(value)) {
      for (const token of innerVarColors(name, (n) => values.get(n))) {
        for (const problem of roleMismatches(token, property)) {
          out.add(`내부 변수 '${name}' 에 담긴 색: ${problem}`);
        }
      }
    }
  }
  return [...out];
}

/** 머리가 `head` 에 맞는 블록의 [시작, 끝] 목록. 중괄호 깊이를 세어 블록 끝까지 읽는다 — 보간의 중괄호가 없는 코드를 받는다 */
function blockRanges(code, head) {
  return [...code.matchAll(head)].map((m) => {
    const start = m.index + m[0].length;
    let end = start;
    for (let depth = 1; depth > 0 && end < code.length; end++)
      depth += { "{": 1, "}": -1 }[code[end]] ?? 0;
    return [start, end];
  });
}

/** hover 블록의 안쪽 코드 목록 — `flattenScss` 를 거친 코드를 받는다 */
const hoverBlocks = (code) =>
  blockRanges(code, /(?<!:not\():hover[^{};]*\{/g).map((r) => code.slice(...r));

/**
 * hover 일 수 있는 블록의 [시작, 끝] 목록. 셀렉터에 `:hover` 가 있거나, 믹스인이나 보간이라 무엇이 될지 모르는 블록이다.
 * 글자 하나만 넘긴 `cls("button")` 와 `state("disabled")` 는 클래스 이름이라 뺀다. 믹스인은 인자까지 본다.
 * `&` 에 글자를 바로 이어 붙인 것(`a:ho { &ver {`)과 이스케이프도 모르는 것이다.
 * `bare` 로 읽은 코드를 받는다.
 */
function maybeHoverRanges(bare) {
  let code = bare;
  for (let before = ""; before !== code;) {
    before = code;
    code = code.replace(/#\{([^{}]*)\}/g, " «$1»");
  }
  const head =
    /(?::hover|:[\w-]*\\|&[a-z\\]|@include|@mixin|«(?!(?:cls|state)\("[\w-]*"\)»))[^{};]*\{/gi;
  const mixins = [...code.matchAll(/@(?:include|mixin)[^{};]*/g)];
  return [
    ...blockRanges(code, head),
    ...mixins.map((m) => [m.index, m.index + m[0].length]),
  ];
}

const TOKEN_NAME = /v\("([a-z0-9_-]+)"\)/g;

/** 4) 절의 판정 — hover 블록에 든, 가만히 있는 면의 이름 목록. 바로 적은 이름은 한 파일에서 하나에 한 줄 */
function hoverFaceProblems(css) {
  const code = withoutCommentNames(css);
  const bare = withoutCommentNames(css, true);
  const maybeHover = maybeHoverRanges(bare);
  const names = new Set();
  // 여기서는 줄 첫머리의 첫 `}` 까지만 읽는다. 안쪽 블록이 있으면 거기서 끊기지만, `hoverBlocks` 가 보지 않는
  // `:not(:hover)` 블록을 이 줄이 본다. 주석에 적힌 `:hover` 에서 읽기 시작했으면 hover 일 수 있는 블록의 이름만 센다.
  for (const m of code.matchAll(/:hover[^{]*\{([\s\S]*?)\n\s*\}/dg)) {
    const inComment = !bare.startsWith(":hover", m.index);
    for (const name of m[1].matchAll(TOKEN_NAME)) {
      const at = m.indices[1][0] + name.index;
      if (!inComment || maybeHover.some(([from, to]) => from <= at && at < to))
        names.add(name[1]);
    }
  }
  for (const block of hoverBlocks(flattenScss(code)))
    for (const name of block.matchAll(TOKEN_NAME)) names.add(name[1]);
  const out = [...names]
    .filter((name) => HOVER_BG_FORBIDDEN.has(name))
    .map(
      (name) =>
        `hover 배경에 '${name}' 을 쓴다 — '${HOVER_BG_FORBIDDEN.get(name)}' 를 쓸 것 (design-system.md §2-3)`,
    );
  return [...out, ...innerVarHoverProblems(css)];
}

/** 자리 `at` 이 든 가장 안쪽 블록의 [시작, 끝]. 감싸는 블록이 없으면 코드 전체 */
function innermostBlock(code, at) {
  let start = at;
  for (let depth = 0; start > 0; start--) {
    if (code[start - 1] === "}") depth++;
    else if (code[start - 1] === "{" && depth-- === 0) break;
  }
  let end = at;
  for (let depth = 0; end < code.length; end++) {
    if (code[end] === "{") depth++;
    else if (code[end] === "}" && depth-- === 0) break;
  }
  return [start, end];
}

/**
 * 4) 절의 판정 — hover 밖에서 내부 변수에 넣고 hover 블록에서 받은, 가만히 있는 면의 이름 목록.
 * 배경 속성과 다른 내부 변수가 받는 것만 본다. 테두리나 글자가 받으면 역할 판정이 잡는다.
 * 못 보는 것: 상속으로 갈리는 값. 안쪽 요소가 hover 밖에서 제 값을 따로 가진 꼴과, 밖에서 이어 둔 변수(a 가 b 를 받음)의
 * b 를 hover 안 자손에서만 바꾸고 그 자손이 a 를 받는 꼴이다.
 */
function innerVarHoverProblems(css) {
  const code = flattenScss(css);
  const values = innerVarValues(code);
  const out = new Set();
  for (const block of hoverBlocks(code)) {
    // hover 블록 안에서 다시 넣은 값은 넣은 블록과 그 안쪽에서만 밖에서 넣은 값을 가린다.
    // 안쪽 셀렉터에서만 다시 넣었으면 그 셀렉터에 안 맞는 요소는 밖에서 넣은 값을 받으므로 둘 다 본다
    const inBlock = innerVarValues(block);
    const assignments = [...block.matchAll(INNER_VAR_ASSIGNMENT)];
    const overrides = assignments.map((a) => ({
      name: a[1],
      scope: innermostBlock(block, a.index),
    }));
    const valuesAt = (at) => (name) =>
      overrides.some(
        (o) => o.name === name && o.scope[0] <= at && at < o.scope[1],
      )
        ? inBlock.get(name)
        : values.get(name);
    const received = [
      ...[...block.matchAll(FLAT_DECLARATION)].filter(([, property]) =>
        property.startsWith("background"),
      ),
      ...assignments,
    ].flatMap((d) => innerVarsIn(d[2]).map((name) => [name, d.index]));
    for (const [name, at] of received) {
      for (const token of innerVarColors(name, valuesAt(at))) {
        const next = HOVER_BG_FORBIDDEN.get(token);
        if (next) {
          out.add(
            `내부 변수 '${name}' 에 담긴 색: hover 배경에 '${token}' 을 쓴다 — '${next}' 를 쓸 것 (design-system.md §2-3)`,
          );
        }
      }
    }
  }
  return [...out];
}

/**
 * 공개 훅(`hook()`) 규율 — 무엇을 열고, 이름을 어떻게 짓는가.
 *
 * 원칙: **소비자가 잘못 바꿨을 때 자기 눈으로 알아챌 수 있으면 열고, 없으면 막는다.**
 *
 *   색      배경과 글자가 짝이다. 배경만 바꾸면 대비가 깨지는데 **소비자는 모른다**
 *           (저시력 사용자만 겪는다). 그래서 훅을 두지 않는다 —
 *           색을 바꾸는 창구는 브랜드 색 하나다 (`DESIGN.md` Colors Customizing · tokens.md §6-1).
 *   치수    바꾸면 결과가 바로 보인다. 짝도 없다. 그래서 컴포넌트별로 연다.
 *
 * 예외 하나 — **포커스 링 두께**는 치수지만 막는다. 얇아지면 키보드 사용자만
 * 영향을 받고 소비자는 알아채지 못한다(색과 같은 성격이다).
 */
const COLOR_HOOK = /-(bg|dim|color)$/;

/**
 * 훅 이름의 속성 부분. **긴 것부터** 매칭한다(`max-width` 가 `width` 보다 먼저)
 * `font-weight` · `shadow` · `blur` 도 이름에 쓸 수 있는 속성이다 (tokens.md §1-3). 흐림을 켜는 설정은 `DESIGN.md` Elevation 5번.
 */
const HOOK_PROPS = [
  "border-width",
  "font-weight",
  "min-height",
  "min-width",
  "max-width",
  "padding-x",
  "padding-y",
  "padding",
  "height",
  "shadow",
  "width",
  "radius",
  "size",
  "blur",
  "gap",
];

/**
 * 크기 · 모양 · 변형 옵션. **컴포넌트 이름 바로 뒤**에 온다 —
 * `button--large-height` 처럼 옵션별로 묶여야 소비자가 "large 버튼을 통째로"
 * 찾을 수 있다.
 *
 * ⚠️ 낱말은 **prop 값 그대로**다 (2026-09-09). 예전에는 `lg` · `md` · `sm` 이었는데
 *    prop 은 `large` · `medium` · `small` 이라 **같은 개념이 두 낱말**이었다
 *    (components.md §9 「같은 개념은 같은 이름」). 소비자가 코드에서 읽은 낱말을
 *    그대로 검색할 수 있어야 한다.
 */
const HOOK_OPTIONS = new Set([
  // size
  "large",
  "medium",
  "small",
  // shape
  "square",
  "round",
  // variant
  "text",
  // variant — Accordion (2026-09-13). 둥글기·간격이 variant 마다 달라 이름을 나눈다
  "box",
  "separated",
  // direction — Field. 이름 검사는 이 낱말 없이도 통과한다(등록 안 된 낱말은 요소로 읽힌다).
  // 등록은 「이 낱말은 prop 값」이라는 선언과 문서 표의 옵션 열을 위한 것이다
  "row",
]);

/**
 * 훅 이름이 `{컴포넌트}--{옵션?}-{요소?}-{속성}` 을 지키는지. 문제가 없으면 null.
 *
 * 컴포넌트 이름 뒤에 **대시 두 개**를 둔다 — KRDS 디자인 토큰 표기(가이드 214쪽)다.
 * `--nui-button--medium-height` 를 읽으면 "button 의 medium 옵션의 height" 로 끊긴다.
 * 소비자가 `button--` 로 검색하면 버튼 훅만 모인다.
 *
 * ⚠️ 컴포넌트 이름은 **컴포넌트마다 다르다.** `IconButton` 은 `icon-button--`,
 *    `ButtonGroup` 은 `button-group--` 이다. 한 SCSS 파일에 셋이 들어 있어도
 *    이름을 나눈다 — 안 나누면 `IconButton` 만 손보려는 소비자가 `Button` 까지
 *    움직인다.
 */
function checkHookName(name) {
  const sep = name.indexOf("--");
  if (sep <= 0 || name.indexOf("--", sep + 2) !== -1) {
    return "컴포넌트 이름 뒤에 대시 두 개가 정확히 한 번 와야 한다 (`button--medium-height`)";
  }
  // `button-medium--height` 는 `button-medium` 을 컴포넌트 이름으로 읽어 통과하고 있었다.
  // 컴포넌트 이름의 대시(`icon-button`)는 그대로 두고, 옵션 낱말이 대시 둘 앞에 있는 것만 잡는다.
  const misplaced = name
    .slice(0, sep)
    .split("-")
    .find((w) => HOOK_OPTIONS.has(w));
  if (misplaced) {
    return `옵션 '${misplaced}' 이 대시 둘 앞에 있다 — 옵션은 대시 둘 바로 뒤 (button--medium-height)`;
  }
  const rest = name.slice(sep + 2);
  const prop = HOOK_PROPS.find((p) => rest === p || rest.endsWith(`-${p}`));
  if (!prop) {
    return `속성으로 끝나지 않는다 — 허용: ${HOOK_PROPS.join(" · ")}`;
  }

  const parts = rest
    .slice(0, rest.length - prop.length)
    .split("-")
    .filter(Boolean);

  const optionAt = parts.findIndex((p) => HOOK_OPTIONS.has(p));
  if (optionAt > 0) {
    return `옵션 '${parts[optionAt]}' 은 컴포넌트 이름 바로 뒤에 와야 한다`;
  }
  return null;
}

/** 3) 절의 판정 — 색 훅이면 색 문구, 아니면 이름 문구. 문제가 없으면 null (파일 이름은 부르는 쪽이 붙인다) */
function hookProblem(name) {
  if (COLOR_HOOK.test(name)) {
    return (
      `색 훅 '${name}' — 색은 컴포넌트별로 열지 않는다. ` +
      `색을 바꾸는 창구는 브랜드 색 하나다 (\`DESIGN.md\` Colors Customizing · tokens.md §6-1)`
    );
  }
  const bad = checkHookName(name);
  return bad ? `훅 이름 '${name}' — ${bad} (tokens.md §1-3)` : null;
}

/**
 * 구 이름 → 새 이름. `_seed.scss` 의 DEPRECATED 절과 짝이다.
 * 컴포넌트가 아직 구 이름을 쓰고 있으면 **경고**로 보고한다(실패시키지 않는다) —
 * 이행 중이기 때문이다. 목록이 비면 `_seed.scss` 의 alias 를 지울 수 있다.
 */
const DEPRECATED = {
  // 2026-09-11 — 번호를 순서대로 다시 매겼다 (tokens.md §2). 값은 그대로, 이름만.
  //   ⚠️ 옛 `radius-2/3` · `font-size-3/4/5` · `line-height-3/4/5` 는 **새 이름과 겹쳐** 여기 못 넣는다
  //      (같은 이름이 옛 뜻으로 남아 있어도 검사가 못 가른다 — 값 표로 본다). 겹치지 않는 옛 이름만 잡는다.
  "radius-1_5": "radius-3",
  "radius-2_5": "radius-5",
  "font-size-6": "font-size-5",
  "line-height-6": "line-height-5",
  // 모서리는 옛 px 와 같은 값의 지금 이름으로 잇는다 — 2026-12-29 에 `DESIGN.md` 값으로 번호가 하나씩 밀렸다
  // `radius-6`(12px) · `space-6`(32px) · `space-8`(48px)은 2026-12-29 DESIGN.md 의 치수로 **새 이름이 됐다** — 여기서 뺐다
  // semi-bold 는 bold 로 (KRDS B1, 2026-09-04)
  // font-weight-medium(500)은 `DESIGN.md` Typography 4번의 굵기 여섯에 들어 경고하지 않는다
  "font-weight-semi-bold": "font-weight-bold",
  // 상태를 투명도로 표현하지 않는다 (KRDS A3)
  "opacity-icon-disabled": "control-icon-disabled",
  "opacity-icon-readonly": "control-text-muted",
  "opacity-hover": "action-*-hover",
  "opacity-pressed": "action-*-active",
  "space-2xs": "space-1",
  "space-xs": "space-2",
  "space-sm": "space-3",
  "space-md": "space-4",
  "space-lg": "space-5",
  "radius-xs": "radius-2",
  "radius-sm": "radius-4",
  "radius-md": "radius-6",
  "radius-lg": "radius-8",
  "radius-xl": "radius-10",
  "radius-pill": "radius-full",
  "radius-pill-fluid": "radius-full",
  "radius-round": "radius-circle",
  "focus-ring-width": "focus-width",
  "focus-ring-offset": "focus-offset",
  "border-width-focus": "focus-width",
  "shadow-focus": "focus-ring",
  "shadow-focus-sm": "focus-ring-sm",
  "shadow-focus-strong": "focus-ring-strong",
  "shadow-focus-error": "focus-ring-error",
  "shadow-soft": "shadow-1",
  "shadow-base": "shadow-2",
  "shadow-brand": "shadow-2",
  "shadow-dropdown": "shadow-2",
  "shadow-dropdown-strong": "shadow-2",
  "shadow-overlay": "shadow-3",
  "shadow-toast": "shadow-3",
  "surface-panel-strong": "layer-floating",
  "surface-panel-muted": "layer-floating-muted",
  "surface-inverse": "layer-inverse",
  "surface-overlay-dim": "layer-overlay",
  // 눌림 배율을 컴포넌트 실측(0.94 · 0.96)에 맞추며 이름이 함께 옮겨갔다.
  "scale-95": "scale-94",
  "scale-97": "scale-96",
  // 2026-09-03 규칙 정본 갱신 (tokens.md §4-0 · §4-1 · §5-3)
  "text-inverse-strong":
    "text-on-inverse (layer-inverse 위) · text-on-accent (accent 채움 위)",
  "layer-floating-muted": "surface-neutral-soft",
  "gradient-panel-soft":
    "layer-default (카드) · surface-neutral-soft (얹는 면)",
  "size-icon-sm": "size-dot-md",
  "easing-linear": "(삭제 — 쓰는 곳이 없다)",
  "action-success": "(삭제 — Button variant 가 없다)",
  "action-info": "(삭제 — Button variant 가 없다)",
  "action-success-fg": "(삭제)",
  "action-info-fg": "(삭제)",
  // `font-size-2` · `line-height-2` · `space-5` 는 2026-09-11 재번호로 **새 이름이 됐다** — 여기서 뺐다
  "font-size-8": "(삭제 — 매트릭스 밖)",
  "line-height-8": "(삭제)",
  "letter-spacing-8": "(삭제)",
};

/** `typo()` / `motion()` 믹스인이 이름을 조립할 때 쓰는 구 스케일 키 (값은 2026-09-11 재번호 기준) */
const DEPRECATED_SCALE = {
  typo: {
    label: "1",
    "body-sm": "2",
    body: "3",
    title: "5",
    display: "(삭제)",
  },
  motion: { quick: "2", fast: "3", base: "4", slow: "5", deliberate: "6" },
};

/** 5) 절의 판정 — 구 이름 사용 목록 (`'<옛>' → '<새>'` 꼴, 파일 이름은 부르는 쪽이 붙인다) */
function deprecatedHits(css) {
  const out = [];
  // ⚠️ 문자 클래스에 `_` 가 있어야 한다 — 없으면 `radius-1_5` 같은 옛 이름을 영원히 못 잡는다 (리뷰 2026-09-11)
  for (const m of css.matchAll(/v\("([a-z0-9_-]+)"\)/g)) {
    const next = DEPRECATED[m[1]];
    if (next) out.push(`'${m[1]}' → '${next}'`);
  }
  for (const m of css.matchAll(/@include typo\(\s*"([a-z-]+)"/g)) {
    const next = DEPRECATED_SCALE.typo[m[1]];
    if (next) out.push(`typo("${m[1]}", …) → typo("${next}", …)`);
  }
  for (const m of css.matchAll(/@include motion\([^)]*?"([a-z]+)"\s*\)/g)) {
    const next = DEPRECATED_SCALE.motion[m[1]];
    if (next) out.push(`motion(…, "${m[1]}") → motion(…, "${next}")`);
  }
  return out;
}

/**
 * 6-i) 전환 목록의 layout 속성 (motion.md §4) — `transform` 과 `opacity` 만 움직인다.
 * width · height · margin · padding · top · left 는 layout + paint 를 부른다. Accordion 의 height 는
 * framer 가 맡아 SCSS 에는 없다. `transition:` 과 `motion(…)` · `motion-press(…)` 의 속성 목록을 본다 —
 * Prettier 가 여러 줄로 접으므로 공백을 접어서 읽는다. `border-width` · `background-color` 는
 * 낱말 앞에 `-` 가 있어 걸리지 않는다(토큰 시작을 `[\s(,]` 로 요구). 도입 전 실측 0건 (2026-09-14).
 */
const LAYOUT_PROP =
  /(^|[\s(,])(min-|max-)?(width|height|margin|padding|top|left|right|bottom|inset)(-[a-z]+)?(?=[\s,)]|$)/;
function layoutTransitions(code) {
  const flat = code.replace(/\s+/g, " ");
  const out = [];
  for (const m of flat.matchAll(
    /(transition\s*:|@include motion(?:-press)?\()([^;]*?)(;|\)\s*;)/g,
  )) {
    const list = m[2].replace(/"[^"]*"/g, ""); // duration · easing 문자열 인자를 뺀다
    const hit = LAYOUT_PROP.exec(list);
    if (hit) out.push(hit[0].trim());
  }
  return out;
}

/**
 * 6-j) `infinite` 반복은 스피너 keyframes 만 (`DESIGN.md` Motion 1번 — 2초 넘게 이어지는 움직임은 없다).
 * Motion 1번의 예외는 스피너와 스켈레톤 둘인데, 스켈레톤은 아직 킷에 없어 스피너만 지나게 한다.
 * 항목마다 따로 본다 — infinite 인 항목은 모두 spin keyframes(`kf("spin")` · `kf("spin-<낱말>")`)여야 한다.
 * 롱핸드는 같은 블록의 `animation-name` 과 `animation-iteration-count` 를 i % 길이로 짝짓는다.
 * `toast-spin` · `spinner` 처럼 spin 이 머리가 아닌 이름은 안 된다.
 * 보간 `#{…}` 은 6-b 처럼 `«…»` 로 평탄화해 블록 경계로 잡히지 않게 한다. 주석은 걷은 code 를 받는다.
 */
const SPIN_KEYFRAMES = /kf\(\s*"spin(-[a-z0-9-]+)?"\s*\)/;
const INFINITE = /\binfinite\b/;

/** 쉼표 목록을 최상위 쉼표로만 나눈다 — 괄호(`cubic-bezier(0.4, 0, 0.2, 1)`)와 보간(«…») 안 쉼표는 경계가 아니다 */
function splitTopLevelList(value) {
  const items = [];
  let depth = 0;
  let current = "";
  for (const ch of value) {
    if (ch === "(" || ch === "«") depth += 1;
    if (ch === ")" || ch === "»") depth -= 1;
    if (ch === "," && depth === 0) {
      items.push(current);
      current = "";
    } else current += ch;
  }
  items.push(current);
  return items.map((s) => s.trim()).filter(Boolean);
}

/** `animation:` 단축 — infinite 가 든 항목에 spin keyframes 가 없으면 true */
function hasNonSpinInfiniteItem(value) {
  return splitTopLevelList(value).some(
    (item) => INFINITE.test(item) && !SPIN_KEYFRAMES.test(item),
  );
}

/**
 * `animation-iteration-count:` 롱핸드 — 블록의 `animation-name`(없으면 `animation:` 단축의 항목)과 짝지어
 * count 가 infinite 인 이름이 spin 이 아니면 true. 짝지을 이름이 없으면 스피너임을 보일 수 없어 true.
 */
function hasNonSpinInfiniteName(countValue, block) {
  const declared =
    /(?<![a-z-])animation-name\s*:([^;{}]*)/.exec(block) ??
    /(?<![a-z-])animation\s*:([^;{}]*)/.exec(block);
  if (!declared) return true;
  const names = splitTopLevelList(declared[1]);
  const counts = splitTopLevelList(countValue);
  return names.some(
    (name, i) =>
      INFINITE.test(counts[i % counts.length]) && !SPIN_KEYFRAMES.test(name),
  );
}

function infiniteProblems(code) {
  const flat = code.replace(/#\{([^{}]*)\}/g, "«$1»");
  const out = [];
  for (const m of flat.matchAll(
    /(?<![a-z-])(animation-iteration-count|animation)\s*:([^;{}]*)/g,
  )) {
    const value = m[2];
    if (!INFINITE.test(value)) continue;
    const blockEnd = flat.indexOf("}", m.index);
    const block = flat.slice(
      flat.lastIndexOf("{", m.index) + 1,
      blockEnd === -1 ? flat.length : blockEnd,
    );
    const isBad =
      m[1] === "animation"
        ? hasNonSpinInfiniteItem(value)
        : hasNonSpinInfiniteName(value, block);
    if (isBad) out.push(value.replace(/\s+/g, " ").trim());
  }
  return out;
}

/**
 * 6-k) 컴포넌트 SCSS 의 색 hex 리터럴과 간격 길이 리터럴(px · rem · em) 금지 — 색은 semantic 토큰(design-system.md §1),
 * 간격은 space 토큰이나 다른 치수 토큰의 calc(tokens.md §3-1). 막는다(경고가 아니다).
 * 색은 속성과 상관없이 `#` 뒤 hex 3 · 4 · 6 · 8 자리를 모두 잡는다 — Sass 변수 · 내부 변수에 숨기는 길도 막는다.
 * `#{` 보간은 hex 가 아니다. 간격은 선언 머리(줄 머리 · `{` · `;` 뒤)의 padding · margin · scroll-padding ·
 * scroll-margin · gap 계열 값에서 숫자 + px · rem · em 을 잡는다. 0 인 값(`max(0px, …)` 바닥값 · `0rem` · `0em`)은
 * 허락, 음수는 잡는다.
 * 값은 `;` 나 블록 닫기 `}` 에서 끝난다(블록 끝 선언은 세미콜론을 빼도 된다). `#{…}` 보간은 한 겹 중첩까지 값 안으로 친다.
 * Sass 중첩 속성(`padding: { top: 12px }` · `margin: 0 { top: 4px }`)은 padding · margin · scroll-padding ·
 * scroll-margin 에서 줄임 값과 블록 안 값을 함께 본다 — 선택자 콜론(`a:hover {`)은 대상 속성 이름이 아니라 걸리지 않는다.
 * 보간 `#{` 의 `{` 는 중첩 블록이 아니다(`padding: #{hook(…, 0.75rem)}` 을 두 번 세던 것을 막는다).
 * `--` · `$` · `#{` 로 시작하는 선언은 간격 규칙의 대상이 아니다.
 * 예외는 `SPACE_LITERAL_ALLOW` 두 줄 — 토큰으로 셈할 수 없는 눈맞춤 보정(Accordion 화살표 1px · Field 메시지 -2px)이다.
 * 파일 · 속성 · 값이 모두 맞을 때만 빠지고, 트리에서 한 번도 안 맞은 예외는 문제로 낸다(목록이 낡으면 「0건」이 거짓말이 된다).
 * `tokens/` 로 시작하는 파일은 토큰 정의라 보지 않는다. 주석(블록 · 줄 머리 · 선언 뒤 꼬리)은 스스로 걷는다.
 * 도입 전에 재 봤다: 2026-12-07 컴포넌트 SCSS 18 파일, hex 진짜 0(주석 속 1 — `_toast.scss` 의 접두 아이콘 주석),
 * 간격 px 진짜 0(`0px` 바닥값 1 — `_switch.scss` 40행).
 * 2026-12-07 rem 5(다른 치수에서 나온 값 3 은 calc 로 바꿨다 — datepicker, toast, tooltip / 눈맞춤 보정 2 는 예외 —
 * accordion, field), em 0.
 */
const HEX_LITERAL = /#([0-9a-fA-F]{3,8})(?![\w])/g;
const HEX_LENGTHS = new Set([3, 4, 6, 8]);
const SPACE_DECLARATION =
  /(?:^|[{;])\s*(padding(?:-[a-z-]+)?|margin(?:-[a-z-]+)?|scroll-padding(?:-[a-z-]+)?|scroll-margin(?:-[a-z-]+)?|gap|row-gap|column-gap)\s*:((?:#\{(?:#\{[^{}]*\}|[^{}])*\}|[^;{}])*)(?=[;}])/gm;
const SPACE_NESTED_PROPERTY =
  /(?:^|[{;])\s*(padding|margin|scroll-padding|scroll-margin)\s*:((?:#\{(?:#\{[^{}]*\}|[^{}])*\}|[^;{}])*)(?<!#)\{((?:#\{(?:#\{[^{}]*\}|[^{}])*\}|[^{}])*)\}/gm;
const SPACE_LITERAL = /(?<![\w.])(-?\d*\.?\d+)(px|rem|em)(?![\w-])/g;

/**
 * 간격 리터럴 예외 — 파일 · 속성 · 값(리터럴 글자 그대로) 세 칸이 모두 맞을 때만 빠진다.
 * 같은 값이라도 다른 파일이나 다른 속성이면 잡는다. 한 번도 안 맞은 예외는 unusedAllowances() 가 문제로 낸다.
 */
const SPACE_LITERAL_ALLOW = [
  {
    file: "components/_accordion.scss",
    property: "margin-top",
    value: "0.0625rem",
    reason:
      "화살표 자리를 제목 쪽으로 1px 내리는 눈맞춤 보정 — Accordion.md 훅 표가 닫힌 항목 높이를 『36 + 1』로 셈한다",
  },
  {
    file: "components/_field.scss",
    property: "margin-top",
    value: "-0.125rem",
    reason:
      "Footer 와 직접 배치 메시지를 라벨·컨트롤에 2px 더 붙이는 광학 보정 — Field.md 고유 치수",
  },
];
const allowanceKey = (a) => `${a.file}|${a.property}|${a.value}`;

/** 예외에 맞으면 그 키를 used 에 적고 true. 예외 한 줄은 한 자리다 — 이미 쓴 예외가 또 나오면 false */
function isAllowedSpaceLiteral(file, property, value, used) {
  const allowance = SPACE_LITERAL_ALLOW.find(
    (a) => a.file === file && a.property === property && a.value === value,
  );
  if (!allowance || used?.has(allowanceKey(allowance))) return false;
  used?.add(allowanceKey(allowance));
  return true;
}

/** used 에 한 번도 안 적힌 예외 — 목록이 낡았다는 뜻이다 */
function unusedAllowances(used) {
  return SPACE_LITERAL_ALLOW.filter((a) => !used.has(allowanceKey(a)));
}

function literalProblems(css, file = "components/_x.scss", used) {
  if (file.startsWith("tokens/")) return [];
  const code = css
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/(^|\s)\/\/.*$/gm, "$1");
  const out = [];
  for (const m of code.matchAll(HEX_LITERAL)) {
    if (!HEX_LENGTHS.has(m[1].length)) continue;
    out.push(
      `색 리터럴 '${m[0]}' — semantic 색 토큰을 쓴다 (design-system.md §1)`,
    );
  }
  for (const m of code.matchAll(SPACE_DECLARATION)) {
    for (const lit of m[2].matchAll(SPACE_LITERAL)) {
      if (Number.parseFloat(lit[1]) === 0) continue;
      if (isAllowedSpaceLiteral(file, m[1], lit[0], used)) continue;
      out.push(
        `'${m[1]}' 에 ${lit[2]} 리터럴 '${lit[0]}' — space 토큰이나 다른 치수 토큰의 calc 를 쓴다 (tokens.md §3-1)`,
      );
    }
  }
  for (const m of code.matchAll(SPACE_NESTED_PROPERTY)) {
    for (const value of [m[2], m[3]]) {
      for (const lit of value.matchAll(SPACE_LITERAL)) {
        if (Number.parseFloat(lit[1]) === 0) continue;
        if (isAllowedSpaceLiteral(file, m[1], lit[0], used)) continue;
        out.push(
          `'${m[1]}' 중첩 블록에 ${lit[2]} 리터럴 '${lit[0]}' — space 토큰이나 다른 치수 토큰의 calc 를 쓴다 (tokens.md §3-1)`,
        );
      }
    }
  }
  return out;
}

// 검출력 시험 — `--selftest` (scripts.md §4). 위반 82 · 함정 38 · 통과 39 (159 사례). 하나라도 어긋나면 exit 1.
// 사례 꼴 [label, fn, input, want] — want 는 검출 수(배열이면 길이, 문자열이면 1, null 이면 0).
if (process.argv.includes("--selftest")) {
  const cases = [
    [
      "위반 transition height",
      layoutTransitions,
      "a { transition: height 1s; }",
      1,
    ],
    [
      "위반 motion width (여러 줄)",
      layoutTransitions,
      'a {\n  @include motion(\n    (width, color),\n    "3"\n  );\n}',
      1,
    ],
    [
      "함정 border-width · background-color",
      layoutTransitions,
      "a { transition: border-width 1s, background-color 1s; }",
      0,
    ],
    [
      "통과 transform · opacity",
      layoutTransitions,
      "a { @include motion-press((background-color, color)); transition: transform 1s, opacity 1s; }",
      0,
    ],
    [
      "통과 motion 색만",
      layoutTransitions,
      'a { @include motion((background-color, border-color, color), "3"); }',
      0,
    ],
    // primitiveProblems · roleProblems · hoverFaceProblems — `DESIGN.md` 머리 값 colors 의 이름과 쓰임
    [
      "위반 색표 번호 · 투명 단계 · contrast · white",
      primitiveProblems,
      'a {\n  color: var(#{v("color-brand-9")});\n  color: var(#{v("color-gray-a3")});\n  color: var(#{v("color-danger-contrast")});\n  color: var(#{v("color-white")});\n}',
      4,
    ],
    [
      "통과 semantic 갈래 다섯은 색표가 아님",
      primitiveProblems,
      'a {\n  color: var(#{v("color-bg-brand")});\n  color: var(#{v("color-text-default")});\n  color: var(#{v("color-line-strong")});\n  color: var(#{v("color-layer-default")});\n  color: var(#{v("color-status-danger-text")});\n}',
      0,
    ],
    [
      "통과 상태 글자를 글자색에",
      roleProblems,
      'a {\n  color: var(#{v("color-status-danger-text")});\n}',
      0,
    ],
    [
      "통과 상태 선을 테두리에",
      roleProblems,
      'a {\n  border-color: var(#{v("color-status-danger-line")});\n}',
      0,
    ],
    [
      "위반 hover 면을 글자색에",
      roleProblems,
      'a {\n  color: var(#{v("color-bg-hover")});\n}',
      1,
    ],
    [
      "위반 선을 배경에",
      roleProblems,
      'a {\n  background-color: var(#{v("color-line-strong")});\n}',
      1,
    ],
    [
      "위반 상태 글자를 배경에",
      roleProblems,
      'a {\n  background-color: var(#{v("color-status-danger-text")});\n  background-color: var(#{v("color-status-danger-on-solid")});\n}',
      2,
    ],
    [
      "위반 상태 면을 글자색에",
      roleProblems,
      'a {\n  color: var(#{v("color-status-danger-soft")});\n  color: var(#{v("color-status-danger-solid-hover")});\n}',
      2,
    ],
    [
      "통과 상태 면을 배경에",
      roleProblems,
      'a {\n  background-color: var(#{v("color-status-info-soft")});\n  background-color: var(#{v("color-status-danger-solid-pressed")});\n}',
      0,
    ],
    [
      "통과 채움 위 글자 · 반전 면 위 글자 · 아이콘",
      roleProblems,
      'a {\n  color: var(#{v("color-status-danger-on-solid")});\n  color: var(#{v("color-status-success-text-on-inverse")});\n  color: var(#{v("color-text-icon-strong")});\n}',
      0,
    ],
    [
      "위반 면 층을 글자색에 · 글자를 테두리에",
      roleProblems,
      'a {\n  color: var(#{v("color-layer-floating")});\n}\na {\n  border-color: var(#{v("color-text-muted")});\n}',
      2,
    ],
    [
      "위반 채움 면을 테두리에",
      roleProblems,
      'a {\n  border-color: var(#{v("color-bg-brand")});\n}',
      1,
    ],
    [
      "위반 포커스 색을 그림자에 (링은 outline)",
      roleProblems,
      'a {\n  box-shadow: 0 0 0 var(#{v("focus-width")}) var(#{v("color-line-focus")});\n}',
      1,
    ],
    [
      "통과 스크롤 경계 선을 inset 그림자에",
      roleProblems,
      'a {\n  box-shadow: inset 0 var(#{v("border-width-1")}) 0 var(#{v("color-line-section")});\n}',
      0,
    ],
    [
      "통과 포커스 색을 outline 에",
      roleProblems,
      'a {\n  outline: var(#{v("focus-width")}) solid var(#{v("color-line-focus")});\n}',
      0,
    ],
    [
      "통과 포커스가 온 입력 칸의 테두리 색",
      roleProblems,
      'a {\n  border-color: var(#{v("color-line-focus")});\n}',
      0,
    ],
    [
      "위반 포커스 색을 두께까지 적는 border 에",
      roleProblems,
      'a {\n  border: var(#{v("focus-width")}) solid var(#{v("color-line-focus")});\n}',
      1,
    ],
    [
      "통과 반전 면 위 포커스 색을 outline 에",
      roleProblems,
      'a {\n  outline: var(#{v("focus-width")}) solid\n    var(#{v("color-line-focus-on-inverse")});\n}',
      0,
    ],
    [
      "위반 반전 면 위 포커스 색을 테두리에",
      roleProblems,
      'a {\n  border-color: var(#{v("color-line-focus-on-inverse")});\n}',
      1,
    ],
    [
      "위반 한 선언에 둘 — 앞에 든 포커스 색",
      roleProblems,
      'a {\n  box-shadow: 0 0 0 1px var(#{v("color-line-focus")}), var(#{v("shadow-floating")});\n}',
      1,
    ],
    [
      "통과 한 선언에 둘 — 스크롤 경계 선 위아래",
      roleProblems,
      'a {\n  box-shadow: inset 0 1px 0 var(#{v("color-line-section")}), inset 0 -1px 0 var(#{v("color-line-section")});\n}',
      0,
    ],
    [
      "위반 역할을 모르는 상태 이름",
      roleProblems,
      'a {\n  color: var(#{v("color-status-danger-border")});\n}',
      1,
    ],
    [
      "위반 옛 이름 — 글자색을 배경에",
      roleProblems,
      'a {\n  background-color: var(#{v("text-primary")});\n}',
      1,
    ],
    [
      "위반 옛 이름 — 상태 면을 글자색에",
      roleProblems,
      'a {\n  color: var(#{v("status-error-soft")});\n}',
      1,
    ],
    [
      "통과 옛 이름 — 선을 box-shadow 에",
      roleProblems,
      'a {\n  box-shadow: var(#{v("border-floating")});\n}',
      0,
    ],
    [
      "위반 가만히 있는 옅은 면을 hover 에",
      hoverFaceProblems,
      'a:hover {\n  background-color: var(#{v("color-bg-neutral-faint")});\n}',
      1,
    ],
    [
      "위반 hover 짝이 있는 면의 기본 이름을 hover 에",
      hoverFaceProblems,
      'a:hover {\n  background-color: var(#{v("color-bg-brand-soft")});\n}',
      1,
    ],
    [
      "위반 옛 이름 — 가만히 있는 면을 hover 에",
      hoverFaceProblems,
      'a:hover {\n  background-color: var(#{v("surface-neutral-soft")});\n}',
      1,
    ],
    [
      "통과 hover 이름을 hover 에",
      hoverFaceProblems,
      'a:hover {\n  background-color: var(#{v("color-bg-hover")});\n}\na:hover {\n  background-color: var(#{v("color-bg-brand-soft-hover")});\n}',
      0,
    ],
    [
      "함정 hover 밖의 가만히 있는 면",
      hoverFaceProblems,
      'a:hover {\n  color: inherit;\n}\na {\n  background-color: var(#{v("color-bg-neutral-faint")});\n}',
      0,
    ],
    [
      "위반 hover 안쪽 블록이 닫힌 뒤에 바로 적은 가만히 있는 면",
      hoverFaceProblems,
      'a:hover {\n  .b {\n    opacity: 1;\n  }\n  background-color: var(#{v("color-bg-brand-soft")});\n}',
      1,
    ],
    [
      "위반 hover 의 둘째 안쪽 블록에 바로 적은 가만히 있는 면",
      hoverFaceProblems,
      'a:hover {\n  .b {\n    opacity: 1;\n  }\n  .c {\n    background-color: var(#{v("color-bg-brand-soft")});\n  }\n}',
      1,
    ],
    [
      "위반 hover 안쪽 블록이 닫힌 뒤에 내부 변수에 바로 넣고 밖에서 받음",
      hoverFaceProblems,
      'a {\n  background-color: var(#{iv("button-main")});\n  &:hover {\n    .b {\n      opacity: 1;\n    }\n    #{iv("button-main")}: var(#{v("color-bg-brand-soft")});\n  }\n}',
      1,
    ],
    [
      "위반 옛 이름 — hover 안쪽 블록이 닫힌 뒤에 바로 적음",
      hoverFaceProblems,
      'a:hover {\n  .b {\n    opacity: 1;\n  }\n  background-color: var(#{v("control-bg-subtle")});\n}',
      1,
    ],
    [
      "함정 hover 블록의 주석에 적힌 가만히 있는 면",
      hoverFaceProblems,
      'a:hover {\n  // background-color: var(#{v("color-bg-brand-soft")});\n  color: inherit;\n}',
      0,
    ],
    [
      "위반 hover 블록의 주석과 주석 밖에 같은 이름",
      hoverFaceProblems,
      'a:hover {\n  // v("color-bg-brand-soft") 를 쓴다\n  background-color: var(#{v("color-bg-brand-soft")});\n}',
      1,
    ],
    [
      "함정 주석에 적힌 :hover 바로 뒤 블록의 가만히 있는 면",
      hoverFaceProblems,
      '// a:hover 는 따로 둔다\na {\n  background-color: var(#{v("color-bg-brand-soft")});\n}',
      0,
    ],
    [
      "함정 블록 주석(보간 든 것 · 셀렉터 안)에 적힌 :hover 바로 뒤 블록의 가만히 있는 면",
      hoverFaceProblems,
      '/* a:hover #{"b:hover"} #{f($state:hover)} */\na:not(#{state("disabled")}) /* &:hover */ {\n  background-color: var(#{v("color-bg-brand-soft")});\n}',
      0,
    ],
    [
      "위반 주석에도 :hover 가 적힌 진짜 :hover 블록의 가만히 있는 면",
      hoverFaceProblems,
      '// a:hover 는 따로 둔다\na:hover /* b:hover */ {\n  // c:hover\n  background-color: var(#{v("color-bg-brand-soft")});\n}',
      1,
    ],
    [
      "위반 문자열 속 // 뒤의 진짜 :hover 블록에 적은 가만히 있는 면",
      hoverFaceProblems,
      '[href^="//"]:hover {\n  background-color: var(#{v("color-bg-brand-soft")});\n}',
      1,
    ],
    [
      "위반 문자열에 } 가 든 진짜 :hover 블록에서 주석에 적힌 :hover 뒤의 가만히 있는 면",
      hoverFaceProblems,
      'a:hover {\n  .b {\n    content: "}";\n  }\n  // c:hover\n  .c {\n    background-color: var(#{v("color-bg-brand-soft")});\n  }\n}',
      1,
    ],
    [
      "위반 /* 가 글자로 든 진짜 :hover 블록에서 주석에 적힌 :hover 뒤의 가만히 있는 면",
      hoverFaceProblems,
      '[accept="image/*"]:hover {\n  .b {\n    opacity: 1;\n  }\n  /* c:hover */\n  background-color: var(#{v("color-bg-brand-soft")});\n}\n/* 끝 */',
      1,
    ],
    [
      "함정 컴포넌트 뿌리 cls() 안에서 주석에 적힌 :hover 바로 뒤 블록의 가만히 있는 면",
      hoverFaceProblems,
      '#{cls("button")} {\n  // a:hover 는 따로 둔다\n  &__wrap#{state("open")} {\n    background: var(#{v("color-bg-brand-soft")});\n  }\n}',
      0,
    ],
    [
      "위반 hover 일 수 있는 셀렉터에서 주석에 적힌 :hover 뒤의 가만히 있는 면 (대문자 · 이스케이프 · 이어 붙인 & · 겹친 :not · 보간 · state 변수)",
      hoverFaceProblems,
      '// x:hover\na:ho {\n  &\\76 er {\n    background: var(#{v("color-status-danger-solid")});\n  }\n}\n// x:hover\na:ho {\n  &ver {\n    background: var(#{v("color-status-danger-soft")});\n  }\n}\n// x:hover\na:Hover {\n  background: var(#{v("color-bg-brand-soft")});\n}\n// x:hover\na:h\\6fver {\n  background: var(#{v("color-bg-neutral-soft")});\n}\n// x:hover\na:not(:not(:hover)) {\n  background: var(#{v("color-bg-secondary-soft")});\n}\n// x:hover\n&:#{$state} {\n  background: var(#{v("color-bg-brand")});\n}\n// x:hover\na#{state($state)} {\n  background: var(#{v("color-bg-neutral")});\n}\n',
      7,
    ],
    [
      "위반 믹스인의 블록 · 인자에서 주석에 적힌 :hover 뒤의 가만히 있는 면",
      hoverFaceProblems,
      '// x:hover\n@include on-hover {\n  background: var(#{v("color-bg-brand-soft")});\n}\n// x:hover\n@mixin rest($bg: var(#{v("color-bg-secondary-soft")})) {\n  color: inherit;\n}\n// x:hover\n@mixin face {\n  background: var(#{v("color-bg-neutral-soft")});\n}\na {\n  // x:hover\n  @include face(var(#{v("color-bg-brand")})) {\n    color: inherit;\n  }\n  // x:hover\n  @include face(var(#{v("color-bg-neutral")}));\n  .b {\n    color: inherit;\n  }\n}',
      5,
    ],
    [
      "위반 :not(:hover) 와 이스케이프한 중괄호가 든 :hover 블록에서 안쪽 블록 뒤 주석에 적힌 :hover 뒤의 가만히 있는 면",
      hoverFaceProblems,
      'a:not(:hover) {\n  .b {\n    opacity: 1;\n  }\n  // c:hover\n  background: var(#{v("color-bg-brand-soft")});\n}\na:hover {\n  .b\\} {\n    opacity: 1;\n  }\n  // c:hover\n  background: var(#{v("color-bg-neutral-soft")});\n}',
      2,
    ],
    [
      "함정 값 안 주석에 적힌 색 이름 (블록 · 줄)",
      roleProblems,
      'a {\n  color: var(#{v("color-text-default")}) /* 전에는 #{v("color-bg-brand")} */;\n  border: 1px solid\n    // 전에는 v("color-bg-brand")\n    var(#{v("color-line-default")});\n}',
      0,
    ],
    [
      "위반 값 안 주석과 주석 밖에 같은 이름",
      roleProblems,
      'a {\n  color: var(#{v("color-bg-brand")}) /* v("color-bg-brand") */;\n}',
      1,
    ],
    [
      "위반 값 안 주석의 맞는 이름이 주석 밖 옛 이름을 가리지 않음",
      roleProblems,
      'a {\n  color: var(#{v("control-bg-hover")}) /* v("text-primary") */;\n}',
      1,
    ],
    [
      "함정 주석에 적힌 색표 번호",
      primitiveProblems,
      '// v("color-brand-9") 와 값이 같다\na {\n  /* v("color-gray-a3") */\n  color: inherit;\n}',
      0,
    ],
    [
      "위반 주석과 주석 밖에 같은 색표 번호",
      primitiveProblems,
      'a {\n  color: var(#{v("color-brand-9")}); // v("color-brand-9")\n}',
      1,
    ],
    [
      "위반 // 로 시작하는 주소 뒤 같은 줄의 색 (따옴표 있음 · 없음)",
      roleProblems,
      'a {\n  background: url("//cdn.example.com/a.png") var(#{v("color-text-default")});\n  background: url(//cdn.example.com/a.png) var(#{v("color-text-default")});\n}',
      2,
    ],
    [
      "위반 커스텀 속성 값에서 글자로 쓰인 // 뒤의 색표 번호 (주소 · 괄호 · 낱말 사이)",
      primitiveProblems,
      'a {\n  --asset: //cdn.example.com/a.png var(#{v("color-brand-9")});\n  --pair: (a; b // var(#{v("color-gray-a3")})\n  );\n  --#{$name}: a // b var(#{v("color-white")});\n}',
      3,
    ],
    [
      "위반 줄 주석 속 /* 뒤의 색 (글자에 붙은 주석 · 지도 키 --x 뒤)",
      roleProblems,
      'a:not(.b)// components/*.scss\n{\n  color: var(#{v("color-bg-brand")});\n}\n/* 끝 */\n$m: (\n  --x: 1, // components/*.scss\n);\na {\n  color: var(#{v("color-bg-neutral")});\n}\n/* 끝 */',
      2,
    ],
    [
      "위반 세 겹 보간 · 보간 안 이스케이프 · 이스케이프한 괄호 뒤의 색",
      roleProblems,
      '[a="#{f(#{g(#{$x})})}/*"] {\n  color: var(#{v("color-bg-brand")});\n}\n/* 끝 */\n[a="#{f("\\"")}"][b="image/*"] {\n  color: var(#{v("color-bg-neutral")});\n}\n/* 끝 */\na {\n  background: url(a\\)/*.png) var(#{v("color-text-default")});\n}\n/* 끝 */',
      3,
    ],
    [
      "함정 글자에 붙은 주석 · 보간 안 주석에 적힌 색 이름",
      roleProblems,
      'a {\n  color: inherit// v("color-bg-brand")\n  ;\n  color: fn(a)/* v("color-bg-brand") */;\n  color: #{$x /* v("color-bg-brand") */};\n}',
      0,
    ],
    [
      "함정 커스텀 속성 값이 끝난 뒤 줄 주석에 적힌 색표 번호 (; · 블록 끝)",
      primitiveProblems,
      'a {\n  --x: 1; // v("color-brand-9")\n}\nb {\n  --x: 1\n} // v("color-brand-9")',
      0,
    ],
    [
      "위반 보간 뒤 -- 로 이어진 셀렉터와 속성 이름 아래 주석 속 /* 뒤의 색",
      roleProblems,
      '&#{cls("checkbox")}--ghost:not(#{state("disabled")}) {\n  // components/*.scss 와 같은 값\n  background-color: var(#{v("color-text-default")});\n}\n/* 끝 */\na {\n  --nui-#{$name}--height: 1rem; // components/*.scss\n  color: var(#{v("color-bg-brand")});\n}\n/* 끝 */',
      2,
    ],
    [
      "함정 보간 뒤 -- 로 이어진 셀렉터 아래 주석에 적힌 색표 번호",
      primitiveProblems,
      '&#{cls("checkbox")}--ghost:not(.b) {\n  color: inherit // v("color-brand-9")\n}',
      0,
    ],
    [
      "위반 한글 · 겹친 보간 · 주석이 든 커스텀 속성 이름의 // 뒤, 보간에 */ 가 든 주석 뒤의 색표 번호",
      primitiveProblems,
      'a {\n  --배경: //cdn/a var(#{v("color-brand-9")});\n  --#{f("#{$x}")}: //cdn/a var(#{v("color-gray-a3")});\n  --x/**/: //cdn/a var(#{v("color-white")});\n  /* #{f("*/ //")} */ color: var(#{v("color-danger-9")});\n}',
      4,
    ],
    [
      "위반 함수로 읽히는 url() · 접두어 붙은 주소 · 보간에 */ 가 든 주석 뒤의 색",
      roleProblems,
      'a {\n  background: url($base + "(1)/*.png") var(#{v("color-text-default")});\n  background: -moz-url(//cdn/a) var(#{v("color-text-muted")});\n  /* #{f("*/")} " */\n  background: var(#{v("color-text-brand")}); // "/*"\n}\n/* 끝 */',
      3,
    ],
    [
      "함정 함수로 읽히는 url() 안 주석에 적힌 색표 번호",
      primitiveProblems,
      'a {\n  background: url($a /* v("color-brand-9") */);\n}',
      0,
    ],
    [
      "함정 hover 블록에서 콜론에 붙은 줄 주석에 적힌 가만히 있는 면",
      hoverFaceProblems,
      'a:hover {\n  color:// v("color-bg-brand-soft")\n    inherit;\n}',
      0,
    ],
    [
      "위반 Sass 가 보간을 읽지 않는 주석(@else 앞 · 커스텀 속성 값의 블록)의 #{ 뒤 색표 번호",
      primitiveProblems,
      'a {\n  @if $x { color: inherit; } /* #{ 로 연다 */\n  @else { color: var(#{v("color-brand-9")}); }\n  --x: { /* #{ */ a: var(#{v("color-gray-a3")}) };\n}',
      2,
    ],
    [
      "함정 블록 주석 뒤 긴 구분선 // (되짚느라 멈추지 않음)",
      primitiveProblems,
      `a {\n  /* v("color-brand-9") */\n  ${"/".repeat(200)}\n  color: inherit;\n}`,
      0,
    ],
    [
      "위반 주소 가운데의 // 와 보간 든 주소의 /* 뒤의 색",
      roleProblems,
      'a {\n  --asset: https://cdn.example.com//a.png var(#{v("color-text-default")});\n  background: url(#{f("https")}://cdn.example.com/a.png) var(#{v("color-text-muted")});\n  background: url(#{f("a")}/*.png) var(#{v("color-text-brand")});\n}\n/* 끝 */',
      3,
    ],
    [
      "위반 주석이 아닌 주석 기호 뒤의 색 (문자열 둘 · 보간 든 문자열 · 이스케이프 · 줄 주석)",
      roleProblems,
      '// components/*.scss\n[accept="image/*"] {\n  color: var(#{v("color-bg-brand")});\n}\n[accept="#{f("image/*")}"] {\n  color: var(#{v("color-bg-neutral")});\n}\n/* 끝 */\n[accept=\'image/*\'] {\n  color: var(#{v("color-bg-secondary")});\n}\n/* 끝 */\n.b\\"[accept="image/*"] {\n  color: var(#{v("color-bg-subtle")});\n}\n/* 끝 */',
      4,
    ],
    [
      "위반 :not(:hover) 블록에 적은 가만히 있는 면",
      hoverFaceProblems,
      'a:not(:hover) {\n  background-color: var(#{v("color-bg-brand-soft")});\n}',
      1,
    ],
    [
      "통과 hover 안쪽 블록이 닫힌 뒤에 바로 적은 hover 이름",
      hoverFaceProblems,
      'a:hover {\n  .b {\n    opacity: 1;\n  }\n  background-color: var(#{v("color-bg-brand-soft-hover")});\n}',
      0,
    ],
    [
      "함정 안쪽 블록이 든 hover 가 끝난 뒤, 같은 부모 안의 가만히 있는 면",
      hoverFaceProblems,
      'a {\n  &:not(#{state("disabled")}):hover {\n    .b {\n      opacity: 1;\n    }\n    color: inherit;\n  }\n  .c {\n    background-color: var(#{v("color-bg-brand-soft")});\n  }\n}',
      0,
    ],
    [
      "위반 내부 변수로 넘긴 면을 글자색에",
      roleProblems,
      'a {\n  #{iv("button-fg")}: var(#{v("color-bg-hover")});\n  color: var(#{iv("button-fg")});\n}',
      1,
    ],
    [
      "위반 내부 변수를 두 번 거친 선을 배경에",
      roleProblems,
      'a {\n  #{iv("a")}: var(#{v("color-line-strong")});\n  #{iv("b")}: var(#{iv("a")});\n  background-color: var(#{iv("b")});\n}',
      1,
    ],
    [
      "위반 내부 변수로 넘긴 채움 면을 배경과 테두리에 — 테두리만",
      roleProblems,
      'a {\n  background: var(#{iv("button-main")});\n  border: #{hook("button--border-width", var(#{v("border-width-1")}))} solid\n    var(#{iv("button-main")});\n  &--primary {\n    #{iv("button-main")}: var(#{v("color-bg-brand")});\n  }\n}',
      1,
    ],
    [
      "통과 내부 변수로 넘긴 채움 면을 배경에",
      roleProblems,
      'a {\n  #{iv("button-main")}: var(#{v("color-bg-brand")});\n  background-color: var(#{iv("button-main")});\n}',
      0,
    ],
    [
      "통과 받는 속성이 이 파일에 없는 내부 변수",
      roleProblems,
      'a {\n  #{iv("selector-accent")}: var(#{v("color-bg-neutral")});\n  color: var(#{iv("selector-accent-fg")});\n}',
      0,
    ],
    [
      "통과 옛 이름 — 내부 변수로 넘긴 것은 보지 않음",
      roleProblems,
      'a {\n  #{iv("button-fg")}: var(#{v("surface-neutral-soft")});\n  color: var(#{iv("button-fg")});\n}',
      0,
    ],
    [
      "함정 주석에 적힌 내부 변수 대입",
      roleProblems,
      'a {\n  // #{iv("button-fg")}: var(#{v("color-bg-hover")});\n  #{iv("button-fg")}: var(#{v("color-text-default")}); // 전에는 #{iv("button-fg")}: var(#{v("color-bg-brand")});\n  color: var(#{iv("button-fg")});\n}',
      0,
    ],
    [
      "함정 서로를 가리키는 내부 변수 (끝없이 돌지 않음)",
      roleProblems,
      'a {\n  #{iv("a")}: var(#{iv("b")});\n  #{iv("b")}: var(#{iv("a")});\n  color: var(#{iv("a")});\n}',
      0,
    ],
    [
      "위반 밖에서 내부 변수에 넣은 기본 면을 hover 에서 받음",
      hoverFaceProblems,
      'a {\n  #{iv("button-main-hover")}: var(#{v("color-bg-brand-soft")});\n  &:not(#{state("disabled")}):hover {\n    border-color: transparent;\n    background-color: var(#{iv("button-main-hover")});\n  }\n}',
      1,
    ],
    [
      "위반 hover 용 내부 변수가 다른 내부 변수의 기본 면을 받음",
      hoverFaceProblems,
      'a {\n  #{iv("button-soft-hover")}: var(#{v("color-bg-brand-soft")});\n  #{iv("button-main-hover")}: var(#{iv("button-soft-hover")});\n  &:hover {\n    background-color: var(#{iv("button-main-hover")});\n  }\n}',
      1,
    ],
    [
      "통과 밖에서 내부 변수에 넣은 hover 이름을 hover 에서 받음",
      hoverFaceProblems,
      'a {\n  #{iv("button-main-hover")}: var(#{v("color-bg-brand-soft-hover")});\n  &:hover {\n    background-color: var(#{iv("button-main-hover")});\n  }\n}',
      0,
    ],
    [
      "통과 옛 이름 — 내부 변수로 넘겨 hover 에서 받은 것은 보지 않음",
      hoverFaceProblems,
      'a {\n  #{iv("button-main-hover")}: var(#{v("control-bg-subtle")});\n  &:hover {\n    background-color: var(#{iv("button-main-hover")});\n  }\n}',
      0,
    ],
    [
      "함정 hover 안에서 hover 이름으로 바꿔 넣은 내부 변수",
      hoverFaceProblems,
      'a {\n  #{iv("button-main")}: var(#{v("color-bg-brand")});\n  &:hover {\n    #{iv("button-main")}: var(#{v("color-bg-brand-hover")});\n    background-color: var(#{iv("button-main")});\n  }\n}',
      0,
    ],
    [
      "위반 안쪽 셀렉터에서만 바꿔 넣은 내부 변수를 바깥 hover 배경이 받음",
      hoverFaceProblems,
      'a {\n  #{iv("button-main")}: var(#{v("color-bg-brand")});\n  &:hover {\n    background-color: var(#{iv("button-main")});\n    &.is-soft {\n      #{iv("button-main")}: var(#{v("color-bg-brand-soft-hover")});\n    }\n  }\n}',
      1,
    ],
    [
      "위반 안쪽 셀렉터 둘 — 하나가 바꿔 넣고 다른 하나가 받음",
      hoverFaceProblems,
      'a {\n  #{iv("button-main")}: var(#{v("color-bg-brand")});\n  &:hover {\n    .b {\n      #{iv("button-main")}: var(#{v("color-bg-brand-hover")});\n    }\n    .c {\n      background-color: var(#{iv("button-main")});\n    }\n  }\n}',
      1,
    ],
    [
      "위반 안쪽 셀렉터에서만 바꿔 넣은 내부 변수를 바깥의 다른 내부 변수가 받음",
      hoverFaceProblems,
      'a {\n  #{iv("button-soft")}: var(#{v("color-bg-brand-soft")});\n  &:hover {\n    #{iv("button-main")}: var(#{iv("button-soft")});\n    &.is-soft {\n      #{iv("button-soft")}: var(#{v("color-bg-brand-soft-hover")});\n    }\n  }\n}',
      1,
    ],
    [
      "함정 안쪽 셀렉터에서 바꿔 넣고 같은 안쪽에서 받음",
      hoverFaceProblems,
      'a {\n  #{iv("button-main")}: var(#{v("color-bg-brand")});\n  &:hover {\n    &.is-soft {\n      #{iv("button-main")}: var(#{v("color-bg-brand-soft-hover")});\n      background-color: var(#{iv("button-main")});\n    }\n  }\n}',
      0,
    ],
    [
      "함정 hover 에서 바꿔 넣고 더 안쪽 셀렉터에서 받음",
      hoverFaceProblems,
      'a {\n  #{iv("button-main")}: var(#{v("color-bg-brand")});\n  &:hover {\n    #{iv("button-main")}: var(#{v("color-bg-brand-hover")});\n    .b {\n      background-color: var(#{iv("button-main")});\n    }\n  }\n}',
      0,
    ],
    [
      "함정 형제 블록 사이에서 바꿔 넣고 그 앞과 뒤에서 받음",
      hoverFaceProblems,
      'a {\n  #{iv("button-main")}: var(#{v("color-bg-brand")});\n  &:hover {\n    background-color: var(#{iv("button-main")});\n    .b {\n      color: inherit;\n    }\n    #{iv("button-main")}: var(#{v("color-bg-brand-hover")});\n    .c {\n      color: inherit;\n    }\n    background: var(#{iv("button-main")});\n  }\n}',
      0,
    ],
    [
      "위반 예외 값이 같은 파일 · 속성에 하나 더",
      (c) => literalProblems(c, "components/_field.scss", new Set()),
      "a { margin-top: -0.125rem; }\nb { margin-top: -0.125rem; }",
      1,
    ],
    // hookProblem — tokens.md §1-3 · §6-1 (흐림 통과 사례는 `DESIGN.md` Elevation 5번)
    ["위반 색 훅", hookProblem, "popup--backdrop-color", 1],
    ["위반 옵션이 대시 둘 앞", hookProblem, "button-medium--height", 1],
    [
      "함정 그림자 낱말이 있어도 색 훅이 먼저",
      hookProblem,
      "select--shadow-color",
      1,
    ],
    [
      "함정 컴포넌트 이름의 대시는 옵션이 아님",
      hookProblem,
      "icon-button--large-size",
      0,
    ],
    ["통과 팝업 딤 흐림", hookProblem, "popup--backdrop-blur", 0],
    ["통과 굵기", hookProblem, "button--medium-font-weight", 0],
    ["통과 그림자 단계", hookProblem, "select--shadow", 0],
    // deprecatedHits — `DESIGN.md` Typography 4번
    [
      "통과 font-weight-medium (굵기 여섯 가운데 500)",
      deprecatedHits,
      'a { font-weight: var(#{v("font-weight-medium")}); }',
      0,
    ],
    [
      "통과 radius-6 · space-6 · space-8 (DESIGN.md 치수로 새로 생김)",
      deprecatedHits,
      'a { border-radius: var(#{v("radius-6")}); padding: var(#{v("space-6")}) var(#{v("space-8")}); }',
      0,
    ],
    [
      "위반(경고) font-weight-semi-bold — 경고 길이 살아 있나",
      deprecatedHits,
      'a { font-weight: var(#{v("font-weight-semi-bold")}); }',
      1,
    ],
    // infiniteProblems — `DESIGN.md` Motion 1번 · 16번
    [
      "위반 토스트 infinite",
      infiniteProblems,
      'a { animation: #{kf("toast-in")} 2s ease infinite; }',
      1,
    ],
    [
      "위반 롱핸드 infinite",
      infiniteProblems,
      'a { animation-name: #{kf("pulse")}; animation-iteration-count: infinite; }',
      1,
    ],
    [
      "함정 toast-spin (spin 이 머리가 아님)",
      infiniteProblems,
      'a { animation: #{kf("toast-spin")} 1s linear infinite; }',
      1,
    ],
    [
      "통과 spin (_icon.scss 꼴)",
      infiniteProblems,
      'a { animation: #{kf("spin")} 1s linear infinite; }',
      0,
    ],
    [
      "통과 spin-fade (모션 감소 페이드 꼴)",
      infiniteProblems,
      'a { animation: #{kf("spin-fade")} 0.5s ease-in-out infinite alternate; }',
      0,
    ],
    [
      "통과 spin 여러 줄",
      infiniteProblems,
      'a {\n  animation: #{kf("spin")}\n    1s linear infinite;\n}',
      0,
    ],
    [
      "위반 목록 둘 — spin 옆 pulse infinite",
      infiniteProblems,
      'a { animation: #{kf("spin")} 1s linear infinite, #{kf("pulse")} 2s ease infinite; }',
      1,
    ],
    [
      "위반 롱핸드 목록 — 이름 둘, infinite 하나가 되풀이돼 둘 다에 걸림",
      infiniteProblems,
      'a { animation-name: #{kf("spin")}, #{kf("pulse")}; animation-iteration-count: infinite; }',
      1,
    ],
    [
      "통과 목록 둘 — spin 만 infinite, fade-in 은 한 번",
      infiniteProblems,
      'a { animation: #{kf("spin")} 1s linear infinite, #{kf("fade-in")} 0.2s ease; }',
      0,
    ],
    [
      "통과 롱핸드 목록 — infinite 는 spin 짝, pulse 는 1",
      infiniteProblems,
      'a { animation-name: #{kf("spin")}, #{kf("pulse")}; animation-iteration-count: infinite, 1; }',
      0,
    ],
    [
      "함정 cubic-bezier 안 쉼표는 목록 경계가 아님",
      infiniteProblems,
      'a { animation: #{kf("spin-fade")} 0.5s cubic-bezier(0.4, 0, 0.2, 1) infinite alternate; }',
      0,
    ],
    // literalProblems — 6-k 색 hex · 간격 px 리터럴
    ["위반 색 hex 3자리", literalProblems, "a { color: #333; }", 1],
    ["위반 padding px", literalProblems, "a { padding: 12px; }", 1],
    ["위반 gap px", literalProblems, "a { gap: 8px; }", 1],
    ["위반 음수 margin-top px", literalProblems, "a { margin-top: -2px; }", 1],
    [
      "위반 여러 줄 padding 의 calc 안 px",
      literalProblems,
      "a {\n  padding: 0\n    calc(var(--x) - 4px);\n}",
      1,
    ],
    [
      "위반 hex 3자리 · 6자리 둘",
      literalProblems,
      "a { background: #fff; border-color: #000000; }",
      2,
    ],
    [
      "위반 정의 꼴이지만 컴포넌트 파일",
      (c) => literalProblems(c, "components/_x.scss"),
      'a { #{v("color-brand-1")}: #0b1312; }',
      1,
    ],
    [
      "함정 주석 속 hex · px (블록 · 줄 머리 · 꼬리)",
      literalProblems,
      "a {\n  // `#000` 위에서 사라진다\n  /* padding: 12px; */\n  color: var(--nui-text-primary); // #fff 대신\n}",
      0,
    ],
    [
      "함정 토큰 정의 파일은 보지 않음",
      (c) => literalProblems(c, "tokens/_seed.scss"),
      'a { #{v("color-brand-1")}: #0b1312; }',
      0,
    ],
    [
      "함정 여러 줄 max 의 0px 바닥값",
      literalProblems,
      "a {\n  padding: 0\n    max(\n      0px,\n      calc(var(--h) - 2 * var(--t))\n    );\n}",
      0,
    ],
    [
      "함정 간격 밖 속성의 px",
      literalProblems,
      "a { border-width: 1px; width: 12px; }",
      0,
    ],
    [
      "함정 보간 #{ 은 hex 아님",
      literalProblems,
      'a { padding: var(#{v("space-3")}); }',
      0,
    ],
    [
      "통과 semantic 색 변수",
      literalProblems,
      "a { color: var(--nui-text-primary); }",
      0,
    ],
    [
      "통과 space 변수",
      literalProblems,
      "a { padding: var(--nui-space-3); }",
      0,
    ],
    [
      "통과 v() 보간 · hook() 간격",
      literalProblems,
      'a { padding: var(#{v("space-3")}) var(#{v("space-4")}); gap: #{hook("x--gap", var(#{v("space-2")}))}; }',
      0,
    ],
    ["통과 0 · auto", literalProblems, "a { padding: 0; margin: 0 auto; }", 0],
    [
      "위반 블록 끝 선언 세미콜론 없음",
      literalProblems,
      "a { padding: 12px }",
      1,
    ],
    [
      "위반 한 줄 두 선언",
      literalProblems,
      "a { padding: 12px; margin: 4px; }",
      2,
    ],
    [
      "위반 중첩 블록 끝 선언",
      literalProblems,
      "a {\n  &:hover { margin-top: 2px }\n}",
      1,
    ],
    ["위반 보간 뒤 px", literalProblems, 'a { padding: #{v("x")} 12px; }', 1],
    [
      "함정 뒤 블록으로 넘지 않음",
      literalProblems,
      "a { padding: 0 }\nb { width: 12px; }",
      0,
    ],
    [
      "위반 Sass 중첩 속성 padding",
      literalProblems,
      "padding: { top: 12px; }",
      1,
    ],
    [
      "위반 중첩 속성 앞 줄임 값 px",
      literalProblems,
      "margin: 4px { top: 0; }",
      1,
    ],
    [
      "위반 중첩 속성 안 두 선언",
      literalProblems,
      "a { margin: { top: 12px; bottom: 8px } }",
      2,
    ],
    [
      "통과 중첩 속성 안 v() 보간",
      literalProblems,
      'a { padding: { top: var(#{v("space-2")}); } }',
      0,
    ],
    [
      "통과 중첩 속성 안 0px",
      literalProblems,
      "a { margin: { top: 0px; } }",
      0,
    ],
    [
      "함정 선택자 콜론은 중첩 속성 아님",
      literalProblems,
      "a:hover { color: red; } b { padding: 0; }",
      0,
    ],
    // literalProblems · unusedAllowances — 6-k rem · em 과 예외 목록
    ["위반 padding rem", literalProblems, "a { padding: 0.75rem; }", 1],
    [
      "위반 음수 margin-top rem (예외 값이지만 다른 파일)",
      (c) => literalProblems(c, "components/_x.scss"),
      "a { margin-top: -0.125rem; }",
      1,
    ],
    ["위반 gap em", literalProblems, "a { gap: 0.5em; }", 1],
    [
      "위반 hook() 기본값 안 rem",
      literalProblems,
      'a { padding: #{hook("x--pad", 0.75rem)}; }',
      1,
    ],
    [
      "위반 accordion 예외 값이지만 다른 파일",
      (c) => literalProblems(c, "components/_x.scss"),
      "a { margin-top: 0.0625rem; }",
      1,
    ],
    [
      "위반 accordion 파일이지만 다른 속성",
      (c) => literalProblems(c, "components/_accordion.scss"),
      "a { margin-bottom: 0.0625rem; }",
      1,
    ],
    ["위반 안 쓰인 예외 둘 (빈 Set)", () => unusedAllowances(new Set()), "", 2],
    ["함정 0rem · 0em", literalProblems, "a { padding: 0rem 0em; }", 0],
    [
      "함정 간격 밖 속성의 rem · em",
      literalProblems,
      "a { width: 4.75rem; line-height: 1.5em; }",
      0,
    ],
    [
      "함정 꼬리 주석 속 rem",
      literalProblems,
      "a {\n  margin-top: var(--nui-space-1); // 0.75rem 대신\n}",
      0,
    ],
    [
      "함정 클래스 이름 속 em 글자",
      literalProblems,
      ".nui-item { padding: 0; }",
      0,
    ],
    [
      "함정 예외 자리 accordion",
      (c) => literalProblems(c, "components/_accordion.scss"),
      "a { margin-top: 0.0625rem; }",
      0,
    ],
    [
      "함정 예외 자리 field (꼬리 주석 포함)",
      (c) => literalProblems(c, "components/_field.scss"),
      "a {\n  margin-top: -0.125rem; // -2px\n}",
      0,
    ],
    [
      "통과 버튼 둘 + 간격 calc",
      literalProblems,
      "a { padding-right: calc(var(--nui-size-control-sm) * 2 + var(--nui-space-3)); }",
      0,
    ],
    [
      "통과 글자 줄 높이 − 아이콘 calc",
      literalProblems,
      "a { margin-top: calc((var(--nui-font-size-2) * var(--nui-line-height-2) - var(--nui-size-icon-3xl)) / 2); }",
      0,
    ],
    [
      "통과 예외가 다 쓰임",
      () =>
        unusedAllowances(
          new Set([
            "components/_accordion.scss|margin-top|0.0625rem",
            "components/_field.scss|margin-top|-0.125rem",
          ]),
        ),
      "",
      0,
    ],
  ];
  let bad = 0;
  for (const [label, fn, input, want] of cases) {
    const result = fn(input);
    const got = Array.isArray(result) ? result.length : result == null ? 0 : 1;
    const ok = got === want;
    if (!ok) bad += 1;
    console.log(`  ${ok ? "✅" : "❌"} ${label} — 검출 ${got} (기대 ${want})`);
  }
  console.log(
    `RECEIPT check-token-layers selftest cases=${cases.length} failed=${bad} exit=${bad ? 1 : 0}`,
  );
  process.exit(bad ? 1 : 0);
}

const problems = [];
let ruleChecks = 0; // 영수증용 — 파일마다 적용한 규칙 수
const usedAllowances = new Set(); // 6-k 예외 가운데 트리에서 맞은 것

for (const file of readdirSync(COMPONENTS_DIR).filter((f) =>
  f.endsWith(".scss"),
)) {
  const css = readFileSync(join(COMPONENTS_DIR, file), "utf8");
  ruleChecks += 4;

  // 1) primitive 색 직접 참조 금지 · 2) 역할군 ↔ 속성 일치 · 4) hover 에 가만히 있는 면 금지 — 위 함수 셋과 --selftest
  for (const problem of [
    ...primitiveProblems(css),
    ...roleProblems(css),
    ...hoverFaceProblems(css),
  ]) {
    problems.push(`${file}: ${problem}`);
  }

  // 3) 공개 훅 — 색은 열지 않는다 · 이름은 {컴포넌트}--{옵션?}-{요소?}-{속성}
  for (const m of css.matchAll(/hook\(\s*"([a-z0-9-]+)"/g)) {
    const bad = hookProblem(m[1]);
    if (bad) problems.push(`${file}: ${bad}`);
  }

  // 6) 정본 규칙의 grep 검사 (2026-09-11) — KRDS · Emil/Apple 규칙 중 「아무도 안 보던」 자리.
  //    도입 전에 재 봤다: 전 항목 진짜 0건, 헛짚기는 주석 2건(hover) · 표시 전환 6건(opacity) ·
  //    내부 변수 1건(radius) 이라 그것들을 제외하는 꼴로 좁혔다. 주석은 먼저 걷어낸다.
  const code = css
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/^\s*\/\/.*$/gm, "");
  ruleChecks += 6;

  // 6-a) hover 는 hoverable 믹스인 안에서만 (styles.md §9 · Emil #8)
  let rest = "";
  let i = 0;
  for (;;) {
    const m = /@include hoverable\s*\{/.exec(code.slice(i));
    if (!m) {
      rest += code.slice(i);
      break;
    }
    rest += code.slice(i, i + m.index);
    let j = i + m.index + m[0].length;
    for (let depth = 1; depth > 0 && j < code.length; j++)
      depth += { "{": 1, "}": -1 }[code[j]] ?? 0;
    i = j;
  }
  if (/:hover/.test(rest)) {
    problems.push(
      `${file}: ':hover' 가 hoverable 믹스인 밖에 있다 — 터치·스타일러스에서 hover 가 남는다 (styles.md §9)`,
    );
  }

  // 6-b) 비활성·읽기 전용을 투명도로 표현하지 않는다 (KRDS 101쪽 · tokens.md §3-9). 표시 켜고 끄기(체크 표시 · 투명 input)는 허용
  //      ⚠️ 앞 300자를 보면 앞 블록의 토큰 이름(`control-selection-disabled`)에 걸린다 — 실측 헛짚기 2.
  //      opacity 가 든 블록의 **셀렉터**와 그 부모 셀렉터만 본다.
  //      ⚠️ SCSS 보간 `#{state("disabled")}` 의 중괄호가 블록 경계로 잡히면 셀렉터가 빈다 — 검출력 시험에서
  //      위반 2건을 0으로 셌다. 보간을 먼저 평탄화한다(`#{…}` → `«…»`). flat 안에서만 찾으므로 길이가 달라도 된다.
  const flat = code.replace(/#\{([^{}]*)\}/g, "«$1»");
  const selectorOf = (pos) => {
    const open = flat.lastIndexOf("{", pos);
    if (open < 0) return { text: "", open };
    const start = Math.max(
      flat.lastIndexOf("}", open),
      flat.lastIndexOf("{", open - 1),
      flat.lastIndexOf(";", open),
    );
    return { text: flat.slice(start + 1, open), open };
  };
  // 부모 블록의 `{` — 앞으로 되짚으며 닫힘/열림 짝을 세어 깊이가 한 단계 위로 올라가는 자리.
  // ⚠️ `lastIndexOf("{", open - 1)` 은 부모가 아니라 **앞 형제**의 브레이스라 형제의 `disabled` 에 걸렸다(헛짚기 3).
  const enclosingOpen = (open) => {
    let depth = 0;
    for (let k = open - 1; k >= 0; k--) {
      if (flat[k] === "}") depth++;
      else if (flat[k] === "{") {
        if (depth === 0) return k;
        depth--;
      }
    }
    return -1;
  };
  for (const m of flat.matchAll(/^\s*opacity:/gm)) {
    const own = selectorOf(m.index);
    const p = enclosingOpen(own.open);
    const parent = p >= 0 ? selectorOf(p) : { text: "" };
    if (/disabled|readonly/.test(own.text + " " + parent.text)) {
      problems.push(
        `${file}: 비활성·읽기 전용 블록 안에 'opacity' — 색으로만 표현한다 (tokens.md §3-9)`,
      );
    }
  }

  // 6-c) 그라디언트 금지 (design-system.md §2-5)
  if (/gradient\(/.test(code))
    problems.push(
      `${file}: 그라디언트 — 고도는 표면색·그림자·선으로 (design-system.md §2-5)`,
    );

  // 6-d) 타이포 리터럴 금지 — 크기·굵기·행간·자간은 typo() 와 토큰 (tokens.md §3-3 · KRDS B1~B4)
  for (const m of code.matchAll(
    /^\s*(font-weight|font-size|line-height|letter-spacing):\s*[0-9.]+(px|rem|em|%)?\s*;/gm,
  )) {
    problems.push(
      `${file}: '${m[1]}' 에 리터럴 — typo() 매트릭스와 토큰을 쓴다 (design-system.md §5)`,
    );
  }

  // 6-e) radius 는 토큰 · 훅 · 내부 변수만 (tokens.md §3-2 — 높이 × ⅛ · 최대 12 는 토큰이 이미 담고 있다)
  for (const m of code.matchAll(/^\s*border-radius:\s*([^;]+);/gm)) {
    if (!/radius-|hook\(|iv\(|inherit|^\s*0\s*$/.test(m[1])) {
      problems.push(
        `${file}: border-radius 에 토큰 아닌 값 '${m[1].trim()}' (tokens.md §3-2)`,
      );
    }
  }

  // 6-f) 300ms 초과 · 하드코딩 시간 금지 (motion.md §5-2 · a11y.md §6)
  if (/duration-[78]\)/.test(code))
    problems.push(
      `${file}: duration-7·8(350·400ms) 사용 — UI 는 300ms 아래 (motion.md §5-2)`,
    );
  for (const m of code.matchAll(/\b([0-9]+)ms\b/g)) {
    problems.push(
      `${file}: 시간 하드코딩 '${m[1]}ms' — duration 토큰이나 motion() 을 쓴다 (a11y.md §6)`,
    );
  }

  // 6-i) 전환 목록의 layout 속성 금지 (motion.md §4) — 위 layoutTransitions() 와 --selftest
  ruleChecks += 1;
  for (const prop of layoutTransitions(code)) {
    problems.push(
      `${file}: '${prop}' 을 전환한다 — transform · opacity 만 움직인다. layout 속성은 매 프레임 재배치를 부른다 (motion.md §4)`,
    );
  }

  // 6-j) infinite 반복은 스피너만 (`DESIGN.md` Motion 1번) — 위 infiniteProblems() 와 --selftest
  ruleChecks += 1;
  for (const value of infiniteProblems(code)) {
    problems.push(
      `${file}: '${value}' — infinite 반복은 스피너(kf("spin…"))만. 2초 넘게 이어지는 움직임은 없다 (DESIGN.md Motion 1번)`,
    );
  }

  // 6-k) 색 hex · 간격 px · rem · em 리터럴 금지 (design-system.md §1 · tokens.md §3-1) — 위 literalProblems() 와 --selftest.
  //      주석은 함수가 걷으므로 원문 css 를 넘긴다. 쓰인 예외는 usedAllowances 에 모아 루프 뒤에 안 쓰인 것을 본다
  ruleChecks += 1;
  for (const problem of literalProblems(
    css,
    `components/${file}`,
    usedAllowances,
  )) {
    problems.push(`${file}: ${problem}`);
  }
}
for (const allowance of unusedAllowances(usedAllowances)) {
  problems.push(
    `${allowance.file}: 간격 리터럴 예외 '${allowance.property}: ${allowance.value}' 가 예외 목록에 있는데 트리에 없다 — SPACE_LITERAL_ALLOW 에서 뺀다`,
  );
}

// 6-g · 6-h) TSX 쪽 — autoComplete="off" 기본값 금지 (a11y.md §7) · 16 미만 아이콘 금지 (design-system.md §5-2)
const TSX_DIR = join(COMPONENTS_DIR, "../../components");
const tsxFiles = [];
(function walk(d) {
  for (const f of readdirSync(d, { withFileTypes: true })) {
    const p = join(d, f.name);
    if (f.isDirectory()) walk(p);
    else if (/\.(tsx|ts)$/.test(f.name)) tsxFiles.push(p);
  }
})(TSX_DIR);
ruleChecks += 2;
for (const p of tsxFiles) {
  const src = readFileSync(p, "utf8").replace(/^\s*\/\/.*$/gm, "");
  const name = p.slice(TSX_DIR.length + 1);
  if (/autoComplete\s*=\s*(\{\s*)?"off"/.test(src)) {
    problems.push(
      `${name}: autoComplete="off" 를 기본값으로 넣는다 — 끄는 것은 소비자가 명시한다 (a11y.md §7)`,
    );
  }
  if (/size-icon-md\b/.test(src)) {
    problems.push(
      `${name}: 14px 아이콘(size-icon-md) — 아이콘 최소 16 (design-system.md §5-2 · KRDS 164쪽)`,
    );
  }
}
for (const file of readdirSync(COMPONENTS_DIR).filter((f) =>
  f.endsWith(".scss"),
)) {
  if (/size-icon-md\b/.test(readFileSync(join(COMPONENTS_DIR, file), "utf8"))) {
    problems.push(
      `${file}: 14px 아이콘(size-icon-md) — 아이콘 최소 16 (design-system.md §5-2 · KRDS 164쪽)`,
    );
  }
}
console.log(
  `  정본 규칙 grep — SCSS ${readdirSync(COMPONENTS_DIR).filter((f) => f.endsWith(".scss")).length}파일 × 6항 · TSX ${tsxFiles.length}파일 × 2항`,
);

// 5) deprecated 토큰 사용 — 경고만 한다(이행 중이므로 실패시키지 않는다)
const warnings = [];

for (const file of readdirSync(COMPONENTS_DIR).filter((f) =>
  f.endsWith(".scss"),
)) {
  const css = readFileSync(join(COMPONENTS_DIR, file), "utf8");
  for (const hit of deprecatedHits(css)) warnings.push(`${file}: ${hit}`);
}

// 영수증 — 마지막 줄. 이 줄이 없으면 스크립트가 끝까지 돌지 않은 것이다 (출력 잘림 · 타임아웃 · 중간 크래시).
// 호출자는 「통과」 문구가 아니라 이 줄로 완주를 판정한다 (2026-09-11).
const count = readdirSync(COMPONENTS_DIR).filter((f) =>
  f.endsWith(".scss"),
).length;
const receipt = (exit) =>
  `RECEIPT check-token-layers files=${count + tsxFiles.length} checks=${ruleChecks} problems=${problems.length} warnings=${warnings.length} exit=${exit}`;

if (problems.length > 0) {
  console.error(`❌ 토큰 계층 검사 실패 — ${problems.length}건\n`);
  for (const p of problems) console.error(`   ${p}`);
  console.log(receipt(1));
  process.exit(1);
}

console.log(`✅ 토큰 계층 검사 통과 (${count}개 파일)`);

if (warnings.length > 0) {
  const byFile = new Map();
  for (const w of warnings) {
    const file = w.slice(0, w.indexOf(":"));
    byFile.set(file, (byFile.get(file) ?? 0) + 1);
  }
  console.warn(
    `\n⚠️  구 토큰 이름 ${warnings.length}건 (파일 ${byFile.size}개) — 컴포넌트 반영 단계에서 정리한다.`,
  );
  console.warn("   대응표는 이 스크립트의 DEPRECATED 맵이다\n");
  for (const [file, n] of [...byFile].sort((a, b) => b[1] - a[1])) {
    console.warn(`   ${String(n).padStart(3)}건  ${file}`);
  }
  console.warn(
    "\n   전체 목록: VERBOSE=1 npm run verify:tokens -w @nui-kit/react",
  );
  if (process.env.VERBOSE) {
    console.warn("");
    for (const w of warnings) console.warn(`   ${w}`);
  }
}
console.log(receipt(0));
