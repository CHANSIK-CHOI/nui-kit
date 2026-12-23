/**
 * 루트 layout 의 어느 자리에 테마 import 를 두는가 — `cli.mjs`(`nui-theme`)가 쓴다.
 * 문자열을 받아 문자열을 돌려주는 순수 함수만 둔다. 파일을 읽고 쓰는 일과 알리는 일은 cli.mjs 가 한다.
 *
 * 자리 — 마지막 `@nui-kit/react/styles/` import(프리셋 포함) 바로 뒤, 그 아래 내 CSS 앞.
 * 프리셋도 테마 파일도 레이어 밖 `:root{}` 이고 상세도가 같아, 뒤에 오는 쪽이 이긴다.
 */

export const INDEX_IMPORT = `import "@nui-kit/react/styles/index.css";`;

/** 줄 머리(BOM, 들여쓰기)와 같은 줄에 앞서 온 다른 import 문 */
const LINE_HEAD = String.raw`^[\uFEFF \t]*(?:import\b[^\n;]*;[ \t]*)*`;
/** 킷 스타일 import 가 든 줄 전체(개행 포함) */
const KIT_LINE = new RegExp(
  String.raw`${LINE_HEAD}import[ \t]*["']@nui-kit/react/styles/[^\n]*(?:\n|$)`,
  "gm",
);
/** 패키지 프리셋 import — 1번 묶음이 파일 이름 */
const PRESET_IMPORT = new RegExp(
  String.raw`${LINE_HEAD}import[ \t]*["']@nui-kit/react/styles/themes/(preset-\d+\.css)["']`,
  "gm",
);

const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * `themePath` 만 부르는 줄 전체(개행 포함). 줄 끝 주석까지 매치에 들어 옮길 때 함께 간다.
 * 뒤에 다른 문장이 있거나 주석이 다음 줄로 이어지면 테마 줄로 보지 않는다 — 옮기면 남의 코드가 같이 움직인다.
 */
const themeLine = (themePath) =>
  new RegExp(
    String.raw`^[ \t]*import[ \t]*["']${escapeRegExp(themePath)}["'][ \t]*;?[ \t]*` +
      String.raw`(?://[^\n]*|/\*(?:(?!\*/)[^\n])*\*/[ \t]*)?\r?(?:\n|$)`,
    "gm",
  );

const stripEol = (text) => text.replace(/\r?\n$/, "");
const eolOf = (src) => (src.includes("\r\n") ? "\r\n" : "\n");

/** layout 기준 상대 경로를 부르는 import 문 */
export const themeImport = (themePath) => `import "${themePath}";`;

/** layout 에 있는 킷 스타일 import 줄들 — 원문 그대로, 개행만 뺀다 */
export const kitImportLines = (src) =>
  [...src.matchAll(KIT_LINE)].map((m) => stripEol(m[0]));

/** layout 이 import 하는 패키지 프리셋의 파일 이름들 */
export const presetFiles = (src) =>
  [...src.matchAll(PRESET_IMPORT)].map((m) => m[1]);

/** 킷 import 가 없는 layout — index 줄과 테마 줄을 마지막 import 뒤에 둔다 */
function insertWithIndex(src, themePath) {
  const eol = eolOf(src);
  const last = [...src.matchAll(/^import[^\n]*\n/gm)].at(-1);
  const at = last ? last.index + last[0].length : 0;
  return `${src.slice(0, at)}${INDEX_IMPORT}${eol}${themeImport(themePath)}${eol}${src.slice(at)}`;
}

/**
 * 테마 import 를 제자리에 둔 layout 을 돌려준다.
 * kept 이미 제자리라 그대로 · inserted 새로 넣었다 · moved 킷 import 앞에 있던 것을 뒤로 옮겼다
 * @param {string} src  layout 원문
 * @param {string} themePath  layout 기준 테마 파일 경로. 예: `../nui-theme.css`
 * @returns {{ action: "kept" | "inserted" | "moved", next: string }}
 */
export function placeThemeImport(src, themePath) {
  const themes = [...src.matchAll(themeLine(themePath))];
  const lastKit = [...src.matchAll(KIT_LINE)].at(-1);
  if (!lastKit) {
    return themes.length > 0
      ? { action: "kept", next: src }
      : { action: "inserted", next: insertWithIndex(src, themePath) };
  }

  const at = lastKit.index + lastKit[0].length;
  const early = themes.filter((t) => t.index < at);
  const isPlaced = themes.length > early.length;
  if (isPlaced && early.length === 0) return { action: "kept", next: src };

  // 앞에 있던 테마 줄은 걷어 내고, 뒤에 하나도 없을 때만 넣는다
  let head = "";
  let from = 0;
  for (const t of early) {
    head += src.slice(from, t.index);
    from = t.index + t[0].length;
  }
  head += src.slice(from, at);
  if (!isPlaced) {
    const eol = eolOf(src);
    const line = early[0] ? stripEol(early[0][0]) : themeImport(themePath);
    head += `${head.endsWith("\n") ? "" : eol}${line}${eol}`;
  }
  return {
    action: early.length > 0 ? "moved" : "inserted",
    next: head + src.slice(at),
  };
}
