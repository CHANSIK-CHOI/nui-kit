/**
 * 루트 layout 에 적힌 CSS import 경로가 어느 파일인가 — `cli.mjs`(`nui-theme`)가 쓴다.
 * 같은 테마를 `../nui-theme.css` 로도 `@/nui-theme.css` 로도 부를 수 있어, 글자가 아니라 파일로 견준다.
 *
 * 읽는 곳 — tsconfig.json(없으면 jsconfig.json)의 `paths`, `baseUrl`, `extends` 와 package.json 의 `imports`.
 * 번들러 설정에만 적은 별칭은 읽지 못한다. 짐작하지 않고 모른다고 답한다.
 *
 * tsconfig 를 직접 읽는 까닭 — `typescript` 는 7 부터 쓰던 JS API 가 없고 JS 앱에는 아예 없다.
 * `get-tsconfig` 는 우리 직접 의존이 아니다.
 */
import { existsSync, readFileSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, isAbsolute, join, resolve, sep } from "node:path";

/**
 * @typedef {{ kind: "file", file: string } | { kind: "package" } | { kind: "unknown" }} CssLocation
 * file 이 파일이다(상대 경로면 아직 없을 수 있다) · package 깔린 패키지의 CSS 라 볼 것 없다 · unknown 모른다
 */

/**
 * tsconfig 에서 별칭을 푸는 데 쓰는 값. 경로는 모두 절대 경로다
 * @typedef {object} AliasOptions
 * @property {string} [baseUrl]
 * @property {Record<string, unknown>} [paths]
 * @property {string} [pathsDir]  `paths` 를 적은 파일의 폴더
 */

const RELATIVE = /^\.\.?(?:\/|$)/;
/** 경로 맨 앞의 패키지 이름. `@/` 와 `#` 과 `~` 로 시작하는 별칭은 맞지 않는다 */
const PACKAGE_NAME = /^(?:@[\w.~-]+\/)?[\w.-][\w.~-]*/;
const CONFIG_DIR = "${configDir}";

const JSON_STRING = String.raw`"(?:\\.|[^"\\])*"`;
// 문자열을 먼저 맞춰 그 안의 `//` 와 `/*` 를 주석으로 보지 않는다. `"@/*"` 가 바로 그 꼴이다
const STRING_OR_COMMENT = new RegExp(
  String.raw`${JSON_STRING}|//[^\n]*|/\*[\s\S]*?\*/`,
  "g",
);
const STRING_OR_TRAILING_COMMA = new RegExp(
  String.raw`${JSON_STRING}|,(?=\s*[}\]])`,
  "g",
);

const isFile = (path) =>
  statSync(path, { throwIfNoEntry: false })?.isFile() ?? false;

/** 주석과 끝 쉼표가 있는 JSON 을 읽는다. 깨졌으면 던진다 */
function parseJsonc(text) {
  const keepString = (found) => (found.startsWith('"') ? found : " ");
  return JSON.parse(
    text
      .replace(/^\uFEFF/, "")
      .replace(STRING_OR_COMMENT, keepString)
      .replace(STRING_OR_TRAILING_COMMA, keepString),
  );
}

/** `from` 파일에서 부른 모듈의 자리. 못 찾으면 undefined */
function resolveModule(from, specifier) {
  try {
    return createRequire(from).resolve(specifier);
  } catch {
    return undefined;
  }
}

/** `extends` 한 값이 가리키는 설정 파일. 못 찾으면 undefined */
function extendedConfig(configFile, specifier) {
  if (RELATIVE.test(specifier) || isAbsolute(specifier)) {
    const path = resolve(dirname(configFile), specifier);
    return [path, `${path}.json`].find(isFile);
  }
  // 이름만으로 풀면 패키지의 main 이 나올 수 있어 `.json` 만 받는다
  return [specifier, `${specifier}.json`, `${specifier}/tsconfig.json`]
    .map((name) => resolveModule(configFile, name))
    .find((path) => path?.endsWith(".json"));
}

/**
 * 설정 파일과 그것이 `extends` 한 파일들의 별칭 설정. `paths` 와 `baseUrl` 은 저마다 가까운 쪽이 통째로 이긴다.
 * 읽지 못하거나 깨진 파일은 아무것도 적지 않은 것으로 본다.
 * @param {string} configFile
 * @param {string} rootDir  처음 읽은 설정의 폴더. `${configDir}` 가 이것이다
 * @param {string[]} [ancestors]  이 파일을 `extends` 로 부른 파일들. 서로를 가리킬 때 멈춘다
 * @returns {AliasOptions}
 */
function readAliasOptions(configFile, rootDir, ancestors = []) {
  let config;
  try {
    config = parseJsonc(readFileSync(configFile, "utf8"));
  } catch {
    return {};
  }
  const chain = [...ancestors, configFile];
  const options = {};
  for (const specifier of [config?.extends].flat()) {
    if (typeof specifier !== "string") continue;
    const base = extendedConfig(configFile, specifier);
    if (base && !chain.includes(base)) {
      Object.assign(options, readAliasOptions(base, rootDir, chain));
    }
  }
  const { baseUrl, paths } = config?.compilerOptions ?? {};
  const dir = dirname(configFile);
  if (typeof baseUrl === "string") {
    options.baseUrl = resolve(
      dir,
      baseUrl.replace(CONFIG_DIR, () => rootDir),
    );
  }
  if (paths !== undefined) {
    options.paths = paths ?? {};
    options.pathsDir = dir;
  }
  return options;
}

/** 경로에 맞는 `paths` 무늬와 별표 자리의 글. 별표 없는 것이 먼저, 그다음 별표 앞이 가장 긴 것이다 */
function matchPattern(patterns, path) {
  if (patterns.includes(path)) return { pattern: path, matched: "" };
  let best;
  let bestPrefixLength = -1;
  for (const pattern of patterns) {
    const [prefix, suffix, ...others] = pattern.split("*");
    const isMatch =
      suffix !== undefined &&
      others.length === 0 &&
      path.length >= prefix.length + suffix.length &&
      path.startsWith(prefix) &&
      path.endsWith(suffix);
    if (isMatch && prefix.length > bestPrefixLength) {
      best = {
        pattern,
        matched: path.slice(prefix.length, path.length - suffix.length),
      };
      bestPrefixLength = prefix.length;
    }
  }
  return best;
}

/** 별칭 설정으로 푼 파일 후보들, 볼 차례대로. `paths` 다음이 `baseUrl` 이다 */
function aliasCandidates(path, rootDir) {
  const configFile = ["tsconfig.json", "jsconfig.json"]
    .map((name) => join(rootDir, name))
    .find(isFile);
  if (!configFile) return [];
  const {
    baseUrl,
    paths = {},
    pathsDir,
  } = readAliasOptions(configFile, rootDir);
  const found = matchPattern(Object.keys(paths), path);
  const targets = found ? [paths[found.pattern]].flat() : [];
  const candidates = targets
    .filter((target) => typeof target === "string")
    .map((target) =>
      resolve(
        baseUrl ?? pathsDir,
        target
          .replace(CONFIG_DIR, () => rootDir)
          .replace("*", () => found.matched),
      ),
    );
  if (baseUrl) candidates.push(resolve(baseUrl, path));
  return candidates;
}

/** 이 경로의 패키지가 `node_modules` 에 있는가. exports 가 막아 풀리지 않는 CSS 를 가린다 */
function isInstalledPackage(path, fromDir) {
  const name = PACKAGE_NAME.exec(path)?.[0];
  if (!name) return false;
  let dir = fromDir;
  while (!existsSync(join(dir, "node_modules", name))) {
    const parent = dirname(dir);
    if (parent === dir) return false;
    dir = parent;
  }
  return true;
}

/**
 * layout 의 CSS import 경로가 어느 파일인지 답한다. 설정을 못 읽어도 던지지 않는다.
 * @param {string} path  import 에 적힌 글자 그대로
 * @param {object} context
 * @param {string} context.layout  layout 파일의 절대 경로
 * @param {string} context.rootDir  tsconfig.json 을 찾을 폴더. 명령을 부른 자리
 * @param {string} context.out  지금 만드는 테마 파일. 아직 없어도 있는 것으로 본다
 * @returns {CssLocation}
 */
export function locateCssImport(path, { layout, rootDir, out }) {
  const layoutDir = dirname(layout);
  if (RELATIVE.test(path)) {
    return { kind: "file", file: resolve(layoutDir, path) };
  }
  const aliased = aliasCandidates(path, rootDir).find(
    (file) => file === out || isFile(file),
  );
  if (aliased) return { kind: "file", file: aliased };

  const file = resolveModule(layout, path);
  // 워크스페이스 패키지는 node_modules 밖의 제자리로 풀린다. 거기에 만든 테마일 수 있어 파일로 답한다
  if (file && !file.split(sep).includes("node_modules")) {
    return { kind: "file", file };
  }
  return file || isInstalledPackage(path, layoutDir)
    ? { kind: "package" }
    : { kind: "unknown" };
}
