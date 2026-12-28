/**
 * 루트 layout 에 적힌 CSS import 경로가 어느 파일인가 — `cli.mjs`(`nui-theme`)가 쓴다.
 * 같은 테마를 `../nui-theme.css` 로도 `@/nui-theme.css` 로도 부를 수 있어, 글자가 아니라 파일로 견준다.
 *
 * 읽는 곳 — tsconfig.json(없으면 jsconfig.json)의 `paths`, `baseUrl`, `extends` 와 package.json 의 `imports`,
 * `exports`. 번들러 설정에만 적은 별칭은 읽지 못한다. 짐작하지 않고 모른다고 답한다.
 *
 * `imports` 와 `exports` 는 같은 경로를 조건(`import`, `require`, `browser` …)마다 다른 파일로 보낼 수 있다.
 * Next 는 layout 의 CSS 를 import 쪽으로 풀므로 Node 의 `import.meta.resolve` 에 같은 조건을 켜서 묻는다.
 * 이 프로세스에서는 조건을 바꿀 수 없어 layout 폴더에서 Node 를 따로 띄운다.
 *
 * tsconfig 를 직접 읽는 까닭 — `typescript` 는 7 부터 쓰던 JS API 가 없고 JS 앱에는 아예 없다.
 * `get-tsconfig` 는 우리 직접 의존이 아니다.
 */
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, isAbsolute, join, resolve, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

/**
 * @typedef {{ kind: "file", file: string } | { kind: "package" } | { kind: "unknown" }} CssLocation
 * file 이 파일이다(상대 경로나 지금 만드는 테마면 아직 없을 수 있다) · package 깔린 패키지의 CSS 라 볼 것 없다 · unknown 모른다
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

/** 따로 띄운 Node 가 답하기를 기다리는 시간. 보통은 0.1초 안에 끝난다 */
const RESOLVE_TIMEOUT_MS = 10_000;
/**
 * 따로 띄운 Node 가 돌릴 코드 — 부른 파일의 URL 과 경로를 받아 풀린 URL 을 찍는다.
 * Node 18 은 `-e` 안에 `import.meta.resolve` 가 없어 `data:` 모듈의 것을 빌린다. 그것은 Promise 를 준다
 */
const RESOLVE_CODE = `
const [parent, specifier] = process.argv.slice(1);
const resolve = import.meta.resolve ?? (await import("data:text/javascript,export default import.meta.resolve")).default;
console.log(await resolve(specifier, parent));
`;
/** Node 18 에서만 `import.meta.resolve` 를 켜는 플래그. 있는 버전에는 안 넘긴다. 플래그가 없어지면 Node 가 안 뜬다 */
const RESOLVE_FLAGS = import.meta.resolve
  ? []
  : ["--experimental-import-meta-resolve"];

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

/** 설정 파일의 `extends` 에 적힌 패키지 경로의 자리. 못 찾으면 undefined */
function resolveExtends(configFile, specifier) {
  try {
    // TypeScript 는 `extends` 의 패키지를 require 조건으로 푼다(7.0.2 의 `tsc --showConfig` 로 확인)
    return createRequire(configFile).resolve(specifier);
  } catch {
    return undefined;
  }
}

/**
 * layout 의 import 가 `imports`, `exports`, node_modules 를 거쳐 가리키는 파일. 아직 없는 파일일 수 있다.
 * 못 풀면 undefined. `import` 와 `node` 조건은 Node 가 늘 켠다. `production` 과 `development` 는 빌드냐
 * dev 냐에 따라 갈려 켜지 않는다.
 */
function resolveLayoutImport(specifier, { layout, isClientLayout }) {
  const conditions = ["module", isClientLayout ? "browser" : "react-server"];
  try {
    const { status, stdout } = spawnSync(
      process.execPath,
      [
        ...RESOLVE_FLAGS,
        "--no-warnings",
        "--input-type=module",
        ...conditions.flatMap((condition) => ["-C", condition]),
        "-e",
        RESOLVE_CODE,
        "--",
        pathToFileURL(layout).href,
        specifier,
      ],
      { cwd: dirname(layout), encoding: "utf8", timeout: RESOLVE_TIMEOUT_MS },
    );
    const url = stdout?.trim() ?? "";
    return status === 0 && url.startsWith("file:")
      ? fileURLToPath(url)
      : undefined;
  } catch {
    // 경로로 바꿀 수 없는 URL(`%2F` 따위)이나 인자로 못 넘기는 글자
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
    .map((name) => resolveExtends(configFile, name))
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
 * @param {boolean} context.isClientLayout  layout 이 `"use client"` 로 시작하는가. 조건이 갈리는 경로에 쓴다
 * @returns {CssLocation}
 */
export function locateCssImport(
  path,
  { layout, rootDir, out, isClientLayout },
) {
  const layoutDir = dirname(layout);
  if (RELATIVE.test(path)) {
    return { kind: "file", file: resolve(layoutDir, path) };
  }
  const isOutOrFile = (file) => file === out || isFile(file);
  const aliased = aliasCandidates(path, rootDir).find(isOutOrFile);
  if (aliased) return { kind: "file", file: aliased };

  const resolved = resolveLayoutImport(path, { layout, isClientLayout });
  const file = resolved && isOutOrFile(resolved) ? resolved : undefined;
  // 워크스페이스 패키지는 node_modules 밖의 제자리로 풀린다. 거기에 만든 테마일 수 있어 파일로 답한다
  if (file && !file.split(sep).includes("node_modules")) {
    return { kind: "file", file };
  }
  return file || isInstalledPackage(path, layoutDir)
    ? { kind: "package" }
    : { kind: "unknown" };
}
