/**
 * 루트 layout 의 어느 자리에 테마 import 를 두는가 — `cli.mjs`(`nui-theme`)가 쓴다.
 * 문자열을 받아 문자열을 돌려주는 순수 함수만 둔다. 파일을 읽고 쓰는 일과 알리는 일은 cli.mjs 가 한다.
 *
 * 자리 — 마지막 `@nui-kit/react/styles/` import(프리셋 포함)와 마지막 옛 테마 import(이름을 바꾸기 전에
 * 이 명령이 만든 파일) 가운데 뒤에 있는 것의 바로 뒤, 그 아래 내 CSS 앞. 이것을 기준 import 라 부른다.
 * 내 CSS 가 기준 import 와 한 줄에 있으면 그 사이에서 줄을 나눈다.
 * 프리셋도 테마 파일도 레이어 밖 `:root{}` 이고 상세도가 같아, 뒤에 오는 쪽이 이긴다. 같은 CSS 를 두 번
 * import 하면 처음 자리만 쓰이므로, 기준 import 앞에 있는 테마 import 는 남기지 않는다.
 * 별칭(`@/nui-theme.css`)과 상대 경로도 같은 파일이면 같은 CSS 다. 어느 경로가 어느 파일인지는
 * `css-import-path.mjs` 가 풀고, 여기서는 cli.mjs 가 넘긴 경로들을 글자로만 견준다.
 * import 가 하나도 없으면 파일 머리의 지시어(`"use client"`) 뒤에 둔다. 지시어는 다른 문장보다 앞이어야 한다.
 */

export const INDEX_IMPORT = `import "@nui-kit/react/styles/index.css";`;
const KIT_STYLES = "@nui-kit/react/styles/";
/** 패키지 프리셋의 경로 — 1번 묶음이 파일 이름 */
const PRESET_PATH = /^@nui-kit\/react\/styles\/themes\/(preset-\d+\.css)$/;

// 아래 조각들의 반복은 갈래마다 첫 글자가 겹치지 않는다. 겹치면 긴 글에서 되짚기가 지수로 는다
/** 그 줄에서 닫히는 블록 주석 */
const BLOCK_COMMENT = String.raw`/\*(?:(?!\*/)[^\n])*\*/`;
/** 같은 줄의 공백과 블록 주석 */
const GAP = String.raw`(?:[ \t]|${BLOCK_COMMENT})*`;
/** 주석 하나. 블록 주석은 여러 줄일 수 있고, 줄 주석은 개행까지다 */
const COMMENT = String.raw`/\*(?:(?!\*/)[\s\S])*\*/|//[^\n]*\n`;
/** 줄을 넘는 공백과 주석 */
const TRIVIA = String.raw`(?:\s|${COMMENT})*`;
/** import 문의 중괄호. 안의 주석에 든 따옴표와 중괄호는 세지 않는다 */
const BRACES = String.raw`\{(?:${COMMENT}|"[^"\n]*"|'[^'\n]*'|[^{}"'/;])*\}`;
/** `import` 와 경로 사이의 이름들 — `Geist, { type A } from`. 여러 줄일 수 있다 */
const IMPORT_CLAUSE = String.raw`(?:${COMMENT}|${BRACES}|[\s\w$*,\u0080-\uFFFF])+from`;
/** 경로 뒤의 import 속성 — `with { type: "css" }`. 여러 줄일 수 있다 */
const IMPORT_ATTRIBUTES = String.raw`(?:${TRIVIA}(?:with|assert)${TRIVIA}\{[^}]*\})?`;

const LEADING_TRIVIA = new RegExp(TRIVIA, "y");
/** import 문 하나, 있으면 `;` 까지. 동적 `import()` 와 `import.meta` 는 맞지 않는다 */
const IMPORT_STATEMENT = new RegExp(
  String.raw`import\b(?<clause>${IMPORT_CLAUSE})?${TRIVIA}` +
    String.raw`(?:"(?<double>[^"\n]*)"|'(?<single>[^'\n]*)')${IMPORT_ATTRIBUTES}(?:${GAP};)?`,
  "y",
);
/** 줄의 나머지가 비었거나 주석뿐이다. 개행까지 맞는다 */
const ONLY_COMMENT_LEFT = new RegExp(
  String.raw`${GAP}(?://[^\n]*)?\r?(?:\n|$)`,
  "y",
);
/** 문자열 하나, 같은 줄에 있으면 `;` 까지 */
const STRING_STATEMENT = new RegExp(
  String.raw`(?:"(?:\\[\s\S]|[^"\\\n])*"|'(?:\\[\s\S]|[^'\\\n])*')(?<semicolon>${GAP};)?`,
  "y",
);
/** 줄이 바뀌어도 앞 문자열을 식으로 이어 가는 글. 주석의 `/` 는 아니다 */
const EXPRESSION_CONTINUES =
  /[.,([`?+\-*%=<>&|^]|\/(?![/*])|!=|in(?:stanceof)?\b/y;

function matchAt(stickyPattern, src, at) {
  stickyPattern.lastIndex = at;
  return stickyPattern.exec(src);
}

/** `at` 에서 시작하는 지시어가 끝난 자리. `;` 가 있으면 그 뒤. 지시어가 아니면 undefined */
function directiveEnd(src, at) {
  const found = matchAt(STRING_STATEMENT, src, at);
  if (!found) return undefined;
  const end = at + found[0].length;
  if (found.groups.semicolon) return end;
  // 세미콜론이 없으면 줄이 바뀌고 다음 글이 식을 이어 가지 않아야 문장이 끝난다
  const next = end + matchAt(LEADING_TRIVIA, src, end)[0].length;
  const isLineEnded =
    nextLineAfter(src, { end }) !== undefined ||
    src.slice(end, next).includes("\n");
  return isLineEnded && !matchAt(EXPRESSION_CONTINUES, src, next)
    ? end
    : undefined;
}

/** 파일 머리에 이어진 지시어들의 자리, 나온 차례대로. 지시어로 시작하지 않으면 빈 배열 */
function directives(src) {
  const found = [];
  let end = 0;
  while (end !== undefined) {
    const start = end + matchAt(LEADING_TRIVIA, src, end)[0].length;
    end = directiveEnd(src, start);
    if (end !== undefined) found.push({ start, end });
  }
  return found;
}

/** 파일 머리에 이어진 지시어들 가운데 마지막 것. 지시어로 시작하지 않으면 undefined */
const lastDirective = (src) => directives(src).at(-1);

/** layout 이 `"use client"` 지시어를 가졌는가. 주석이나 다른 지시어 뒤에 있어도 된다 */
export const hasUseClient = (src) =>
  directives(src).some(({ start, end }) =>
    /^(["'])use client\1/.test(src.slice(start, end)),
  );

/**
 * @typedef {object} ImportStatement
 * @property {number} start  `import` 의 자리
 * @property {number} end  문장이 끝난 자리. `;` 가 있으면 그 뒤
 * @property {string} path  따옴표 안의 경로
 * @property {boolean} isBare  이름을 받지 않고 경로만 부른다. CSS import 의 꼴
 */

/**
 * layout 의 import 문들, 나온 차례대로. 줄 머리에서 시작하거나 같은 줄의 지시어나 다른 import 뒤에 오는
 * 것만 본다. 주석 안에 적힌 import 는 넣지 않는다.
 * @returns {ImportStatement[]}
 */
function importStatements(src) {
  const statements = [];
  let at = lastDirective(src)?.end ?? 0;
  while (at < src.length) {
    at += matchAt(LEADING_TRIVIA, src, at)[0].length;
    const found = matchAt(IMPORT_STATEMENT, src, at);
    if (found) {
      const { clause, double, single } = found.groups;
      const end = at + found[0].length;
      statements.push({
        start: at,
        end,
        path: double ?? single,
        isBare: clause === undefined,
      });
      at = end;
      continue;
    }
    const newline = src.indexOf("\n", at);
    at = newline < 0 ? src.length : newline + 1;
  }
  return statements;
}

const bareImports = (src) => importStatements(src).filter((s) => s.isBare);
const isKitImport = (statement) => statement.path.startsWith(KIT_STYLES);
/** 테마가 그 뒤에 와야 하는 import 들 — 킷 스타일과 옛 테마 */
const anchorImports = (src, oldThemePaths) =>
  bareImports(src).filter(
    (s) => isKitImport(s) || oldThemePaths.includes(s.path),
  );

const stripEol = (text) => text.replace(/\r?\n$/, "");
const eolOf = (src) => (src.includes("\r\n") ? "\r\n" : "\n");

/** `at` 이 있는 줄의 첫 자리. 파일 머리의 BOM 은 줄에 넣지 않는다 */
function lineStartOf(src, at) {
  const start = src.lastIndexOf("\n", at - 1) + 1;
  return src[start] === "\uFEFF" ? start + 1 : start;
}

/** 문장 뒤가 비었거나 주석뿐이면 다음 줄의 첫 자리, 다른 코드나 여러 줄 주석이 이어지면 undefined */
function nextLineAfter(src, statement) {
  const left = matchAt(ONLY_COMMENT_LEFT, src, statement.end);
  return left ? statement.end + left[0].length : undefined;
}

/** 문장 뒤에 새 줄을 넣을 자리에서 나눈다. 한 줄에 이어지던 코드는 앞 공백을 떼고 다음 줄로 내린다 */
function splitAfter(src, statement) {
  const nextLine = nextLineAfter(src, statement);
  return nextLine === undefined
    ? {
        head: src.slice(0, statement.end),
        rest: src.slice(statement.end).replace(/^[ \t]+/, ""),
      }
    : { head: src.slice(0, nextLine), rest: src.slice(nextLine) };
}

/**
 * 테마 문장을 뗀 글과, 뗀 것을 다시 둘 때 쓸 줄.
 * 혼자 있는 줄이면 줄 끝 주석째 떼고, 다른 코드와 한 줄이면 문장과 그것을 띄우던 공백만 뗀다.
 */
function detach(src, statement) {
  const lineStart = lineStartOf(src, statement.start);
  const nextLine = nextLineAfter(src, statement);
  const isFirstOnLine = !src.slice(lineStart, statement.start).trim();
  if (isFirstOnLine && nextLine !== undefined) {
    return {
      left: src.slice(0, lineStart) + src.slice(nextLine),
      line: stripEol(src.slice(lineStart, nextLine)),
    };
  }
  const before = src.slice(0, statement.start);
  const after = src.slice(statement.end);
  return {
    left: isFirstOnLine
      ? before + after.replace(/^[ \t]+/, "")
      : before.replace(/[ \t]+$/, "") + after.replace(/^[ \t]+(?=\r?\n)/, ""),
    line: src.slice(statement.start, statement.end),
  };
}

/** 나눈 글의 `head` 와 `rest` 사이에 줄들을 세운다 */
function joinWithLines({ head, rest }, lines, eol) {
  const isAtLineStart = /(?:^\uFEFF?|\n)$/.test(head);
  return `${head}${isAtLineStart ? "" : eol}${lines.join(eol)}${eol}${rest}`;
}

/** layout 기준 상대 경로를 부르는 import 문 */
export const themeImport = (themePath) => `import "${themePath}";`;

/** layout 이 킷 스타일을 직접 import 하는가 */
export const hasKitImport = (src) => bareImports(src).some(isKitImport);

/** 킷 스타일과 옛 테마를 import 하는 줄들 — 원문 그대로, 개행과 그 import 뒤에 이어진 다른 코드는 뺀다 */
export function anchorImportLines(src, oldThemePaths) {
  /** 줄의 첫 자리 → 그 줄. 한 줄에 여럿이면 마지막 것까지 담은 글이 남는다 */
  const lines = new Map();
  for (const statement of anchorImports(src, oldThemePaths)) {
    const lineStart = lineStartOf(src, statement.start);
    const { head } = splitAfter(src, statement);
    lines.set(lineStart, stripEol(head.slice(lineStart)));
  }
  return [...lines.values()];
}

/** layout 이 import 하는 패키지 프리셋의 파일 이름들 */
export const presetFiles = (src) =>
  bareImports(src).flatMap((s) => PRESET_PATH.exec(s.path)?.[1] ?? []);

/** layout 이 부르는 `.css` 경로들, 적힌 글자 그대로. 킷 스타일은 빼고 같은 경로는 한 번만 */
export const cssImportPaths = (src) => [
  ...new Set(
    bareImports(src)
      .filter((s) => !isKitImport(s) && s.path.endsWith(".css"))
      .map((s) => s.path),
  ),
];

/**
 * 킷 import 도 옛 테마도 테마도 없는 layout — index 줄과 테마 줄을 마지막 import 문 뒤에 둔다.
 * import 가 없으면 파일 머리의 지시어들 뒤, 지시어도 없으면 파일 머리다
 */
function insertWithIndex(src, themePath) {
  const last = importStatements(src).at(-1) ?? lastDirective(src);
  const fileStart = lineStartOf(src, 0);
  const parts = last
    ? splitAfter(src, last)
    : { head: src.slice(0, fileStart), rest: src.slice(fileStart) };
  const lines = [INDEX_IMPORT, themeImport(themePath)];
  return joinWithLines(parts, lines, eolOf(src));
}

/**
 * 테마 import 를 제자리에 둔 layout 을 돌려준다.
 * kept 이미 제자리라 그대로 · inserted 새로 넣었다 · moved 기준 import 앞에 있던 것을 뒤로 옮겼다
 * line 은 돌려준 layout 에 있는 테마 줄이다. 옮기거나 그대로 둔 줄은 적혀 있던 글자 그대로다
 * @param {string} src  layout 원문
 * @param {object} paths
 * @param {string} paths.themePath  layout 기준 테마 파일 경로. 새로 넣을 때 쓴다. 예: `../nui-theme.css`
 * @param {string[]} paths.writtenThemePaths  layout 이 같은 파일을 부르는 경로들, 적힌 글자 그대로. 별칭일 수 있다
 * @param {string[]} paths.oldThemePaths  layout 이 부르는 옛 테마의 경로들, 적힌 글자 그대로
 * @returns {{ action: "kept" | "inserted" | "moved", next: string, line: string }}
 */
export function placeThemeImport(
  src,
  { themePath, writtenThemePaths, oldThemePaths },
) {
  const themes = bareImports(src).filter(
    (s) => s.path === themePath || writtenThemePaths.includes(s.path),
  );
  const lineOf = (statement) => detach(src, statement).line.trim();
  const newLine = themeImport(themePath);
  const anchor = anchorImports(src, oldThemePaths).at(-1);
  if (!anchor) {
    return themes.length > 0
      ? { action: "kept", next: src, line: lineOf(themes[0]) }
      : {
          action: "inserted",
          next: insertWithIndex(src, themePath),
          line: newLine,
        };
  }

  const early = themes.filter((s) => s.start < anchor.start);
  const placed = themes.find((s) => s.start > anchor.start);
  if (placed && early.length === 0) {
    return { action: "kept", next: src, line: lineOf(placed) };
  }

  const { head, rest } = placed
    ? { head: src.slice(0, anchor.end), rest: src.slice(anchor.end) }
    : splitAfter(src, anchor);
  // 뒤에서부터 떼어야 앞 문장의 자리가 그대로다. 끝나면 line 은 맨 앞에 있던 테마의 줄이다
  let left = head;
  let line = newLine;
  for (const statement of [...early].reverse()) {
    ({ left, line } = detach(left, statement));
  }
  return {
    action: early.length > 0 ? "moved" : "inserted",
    next: placed
      ? left + rest
      : joinWithLines({ head: left, rest }, [line], eolOf(src)),
    line: placed ? lineOf(placed) : line.trim(),
  };
}
