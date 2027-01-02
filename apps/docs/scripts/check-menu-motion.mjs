#!/usr/bin/env node
/**
 * 드롭다운 모션 검사 — **Select 와 Datepicker 를 한 스크립트가 잰다.**
 *
 * 무엇을 못 보고 있었나 — 셋이다.
 *
 *   1. **퇴장이 있는지 문자열로는 판정이 안 된다.** react-select 의 `renderMenu()` 는
 *      `menuIsOpen` 이 false 가 되는 즉시 `null` 을 반환하므로, `AnimatePresence` 가
 *      메뉴를 붙잡지 못하면 **코드에 `exit` 가 적혀 있어도 재생되지 않는다.**
 *      실제로 `NuiSelectContainer` 의 `Children.map` 을 빼면 그렇게 된다(대조군 실측) —
 *      타입도 빌드도 통과하고 콘솔만 key 중복을 흘린다.
 *   2. **등장 방향의 부호.** framer 의 `initial` 은 마운트 때 한 번만 읽히는데
 *      `MenuPlacer` 의 placement 는 **첫 렌더에 언제나 `"bottom"`** 이다. 그래서
 *      뒤집힌 메뉴가 트리거 반대편에서 오는 것이 **조용히** 일어난다(2026-09-14 ~ 09-16
 *      실제로 그 상태였다). `key={placement}` 가 그것을 고치는데, 되돌아가도 화면
 *      말고는 아무것도 말하지 않는다.
 *   3. **「둘이 동일하다」를 지킬 자리가 없었다.** Select 와 Datepicker 를 각자
 *      검사하면 값이 갈리는 것을 아무도 못 본다. 사용자 요청이 「이 드롭다운 관련해서는
 *      Datepicker 와 Select 가 동일해야 한다」였다(2026-09-16).
 *
 * 재는 것 — 절 여섯.
 *   ■ 등장 방향   첫 프레임의 `translateY` 부호가 placement 를 따르는가 (아래로 · 뒤집혀서)
 *   ■ 퇴장       닫은 뒤에도 패널이 DOM 에 남아 `opacity` 가 줄어드는가 (닫는 경로마다)
 *   ■ 포인터     퇴장 중 `pointer-events: none` 이라 옵션이 눌리지 않는가
 *   ■ 재개폐     퇴장 중 다시 열어도 패널이 하나이고, **닫기 전과 같은 노드**인가 — 버리고 새로 만들면
 *                현재 값에서 이어지지 않는데 패널 수는 그대로 1 이라 수로는 안 보인다
 *   ■ 모션 감소   `prefers-reduced-motion` 에서 위치가 안 움직이고, 퇴장이 0 이 아니라 페이드로 걸리며 그동안 눌리지 않는가
 *   ■ 동일       두 소스가 같은 모션 키를 쓰고, 재 보면 이동 거리도 같은가
 *   ■ 넘침       (2026-09-17) 두 모드(기본 · hasPortal) × 네 자리(아래쪽 · 가운데 · 작은 화면 위 · 아래)에서
 *                방향 · 간격 space-2 · 여백 · 첫 프레임 부호와 원점 · 목록 높이 불변 · 래퍼 위 클릭 통과,
 *                모션 감소에서 뒤집힌 자리, 그리고 **같은 자리에서 Select 와 Datepicker 의 방향이 같은가**.
 *                자리마다 전제(위 · 아래 공간과 H)를 재 뜻을 잃으면 실패로 잡는다.
 *                헛짚기 — 첫 실행 121 검사 · 헛짚기 0. 코드 변이 둘로 검출 확인 — 래퍼 `pointerEvents: auto` 는
 *                클릭 통과 세 자리가, react-select 의 줄인 `maxHeight` 를 되살리면 「목록 높이」(252px)가 잡았다.
 *                `build:ui` 직후 한 판에서 MultiSelect 「기본 모드」 스크롤 17px 가 한 번 나왔다 — dev 가 새 dist 를
 *                읽는 중이었고 연속 4회 재실행은 0 이었다(알려진 스크롤 앵커링 한계와 같은 자리)
 *   ■ portal 추적 (2026-09-17 · reviewer BLOCKER) — `hasPortal`(fixed) · `hasPortal menuPosition="absolute"` ·
 *                Datepicker `hasPortal` 을 연 채 문서를 스크롤하고 패널 안에 마우스를 올려 **다시 렌더시킨 뒤**
 *                트리거와의 간격이 그대로인가. 검출 확인 — react-select `MenuPortal` + `rect.top + pageYOffset`
 *                (고치기 전 코드)을 되살리면 absolute 에서 간격 8 → 168 로 잡았다. fixed 는 그 코드에서도 통과한다
 *                (좌표가 스크롤로 바뀌어 갱신이 멈추지 않는다) — 결함 자리는 absolute 하나다
 *   ■ 방향 고정 (2026-09-17 · qa 미실시 항목) — `menuPlacement="bottom"` · `"top"` 데모를 **판정과 반대가 나오는
 *                자리**에서 연다. 검출 확인 — 훅이 고정을 무시하게 하면 두 자리 다 반대 방향으로 잡았다
 *
 * ⚠️ **일부러 도중을 잡는 검사다**(`scripts.md §10` 의 예외). 「전환이 끝난 뒤에 읽는다」는
 *    최종값을 기대값과 견주는 자리의 규칙인데, 여기서 보는 것은 **전환이 일어나는 중이라는
 *    사실 자체**다. 등장 첫 프레임은 바깥 폴링으로는 못 잡아(`enterEmphasized` 가 첫
 *    프레임에 43% 를 쓴다) 브라우저 안에서 `MutationObserver` + `rAF` 로 기록한다.
 *
 * ⚠️ **화면이 늦게 그려져도 같은 답이 나와야 한다** (2027-01-02). 헤드리스는 프레임 사이가 150ms 가까이 벌어지고,
 *    framer 는 닫힌 다음 프레임부터 흐려진다. 밖에서 60ms 뒤 한 번 읽던 퇴장 절은 시작 전의 1 을 읽어
 *    멀쩡한 메뉴를 실패로 적었다. 지금은 브라우저 안에서 프레임마다 적고(`closeAndRecord`), 프레임이
 *    `FRAME_GAP_MAX` 보다 벌어져 판정할 수 없던 판만 다시 잰다. 자리를 잡고 여는 절은 늦게 온 글꼴이 글줄을
 *    늘려 컨트롤이 밀린 판을 다시 잰다(`openPlaced`). `TRIES` 번(퇴장은 `EXIT_TRIES` 번) 해도 못 재면
 *    통과가 아니라 「못 쟀다」로 실패하고 `unstable=` 에 센다.
 *
 * 헛짚기 — 첫 실행(2026-09-16) 대상 3 · 헛짚기 0.
 * 재현성 — **연속 4회 실측**(2026-09-16). 등장(bottom) `ty=-8.0` **고정**(12/12) ·
 *   뒤집힘(top) `6.2 ~ 8.0`. 문턱은 등장 `|ty| ≥ 7`(여유 1.0) · 뒤집힘 `|ty| ≥ 4`(여유 2.2) ·
 *   동일 `|a−b| ≤ 1`(실측 차 0). 뒤집힘만 흔들리는 것은 `key={placement}` remount 가
 *   한 틱을 먹기 때문이고, 그래서 그 절만 하한을 절반에 둔다(아래 주석).
 *   **`verify:a11y` 직후의 부하 조건**(2026-09-17 · 1회) — `failures=0` · 등장 `-8.0` · 뒤집힘 `8.0` ·
 *   모션 감소 퇴장 11 · 7ms. `scripts.md §10` 의 사고가 난 조건이다.
 *   같은 날 연속 실행에서 「기본 모드」 절이 두 판 중 한 판에서 Select · MultiSelect 둘 다 헛짚었다(스크롤 18 · 29px · 탐침 12판 중 2판 재현) — 원인은 컴포넌트가
 *   아니라 Playwright 가 누르기 전에 한 스크롤이었고, 기준 시점을 `pointerdown` 으로 옮겨 고쳤다
 *   (절 안 주석). 고친 뒤 연속 4회 + 부하 1회 전부 통과.
 * **그 첫 실행이 진짜 결함 둘을 잡았다** — `Datepicker` 의 달력이 닫히는 동안
 *   `pointer-events: auto` 라 150ms 안에 같은 자리를 누르면 날짜가 바뀌었다
 *   (escape · outside 두 경로). `Select` 에는 있던 규칙이 Datepicker 에만 없었고
 *   **둘을 따로 보는 검사로는 영영 안 보이는 종류**다. 이것이 이 스크립트의 존재 이유다.
 *
 * 검출력 — `--selftest` 는 **기대 자체를 뒤집어 다시 측정한다**(`SELFTEST_EXPECT`).
 *   해석만 바꾸면 `expect(true, …)` 같은 헛된 단언도 「검출」로 찍힌다 — 첫 판이 그랬고
 *   리뷰에서 BLOCKER 로 잡혔다(`scripts.md §4`). 지금은 부호 · 퇴장 유무 · 포인터 ·
 *   동일성 넷을 실제로 반대로 두고 돌려, 건강한 트리에서 **전부 실패해야** 통과다.
 *   **기대 수는 사례 수에서 센다** — 적어 두면 사례를 더할 때마다 낡는다.
 *
 * 사용:
 *   node scripts/check-menu-motion.mjs                    전체
 *   node scripts/check-menu-motion.mjs --page=select      changed-scope 가 뽑은 슬러그만
 *   node scripts/check-menu-motion.mjs --selftest         검출력 시험
 *
 * dev server 가 없으면 영수증 없이 exit 1 — 그것이 「미실시」의 정의다(`scripts.md §8`).
 */
import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright";
import { onExitReceipt } from "../../../.github/scripts/lib/script-kit.mjs";

const BASE = `http://localhost:${process.env.PORT ?? 3000}`;
const SELFTEST = process.argv.includes("--selftest");
const pageArg = process.argv.find((a) => a.startsWith("--page="));
const SCOPE = pageArg
  ? new Set(pageArg.slice("--page=".length).split(",").filter(Boolean))
  : null;

// worktree 에서도 자기 트리를 보게 한다 — `import.meta.url` 은 심볼릭 링크를 타고
// 메인으로 풀린다 (`scripts.md §8`).
const ROOT = execSync("git rev-parse --show-toplevel").toString().trim();

const ENTER_MS = 200; // d4 — motionTransition.popover
const EXIT_MS = 150; // d3 — motionTransition.popoverExit
const AWAY_PX = 8; // translateY(∓8px)
// 「기본 모드」 절의 전제 — 이보다 아래 공간이 넓으면 메뉴가 그냥 들어가 판정에 구분력이 없다.
// 데모 메뉴(옵션 8개)가 넘는 높이의 하한으로 react-select `minMenuHeight` 기본(140)을 쓴다.
const MENU_MIN_PX = 140;
// 달력이 아래로 펼쳐지는 높이 — 900 에서는 첫 데모 아래가 모자라 위로 뒤집혀 「아래로」를 못 잰다
const TALL_VH = 1200;
const TRIES = 3; // 잴 조건이 안 맞은 판을 다시 재는 횟수
const FRAME_GAP_MAX = EXIT_MS / 2; // 프레임이 이보다 벌어진 판은 퇴장을 못 본 것일 수 있다
const EXIT_LATE_MS = EXIT_MS + 260; // 닫는 입력부터 이 안에 DOM 에서 빠져야 한다
const EXIT_MIN_MS = Math.round((EXIT_MS * 2) / 3); // 150ms 페이드는 이보다 빨리 빠질 수 없다
// 프레임이 느린 기계에서는 멀쩡한 퇴장도 넷에 하나꼴로 위 상한을 넘는다(실측 132번 · 205~532ms). 그래서
// 퇴장은 더 여러 번 재고, 시간 대신 **프레임 수**로 늦은 시작을 가른다 — 멀쩡하면 많아야 2개였다.
const EXIT_TRIES = 5;
const EXIT_OPAQUE_MAX = 3; // 닫는 입력 뒤 아직 흐려지지 않은 프레임이 이보다 많으면 늦게 시작한 것이다
const BACK_MS = 200; // 빠진 뒤 이만큼 더 보고 다시 나타나지 않는지 본다
const LAYOUT_QUIET_MS = 500; // 문서 길이가 이만큼 그대로면 글줄이 멈춘 것으로 보고 자리를 잡는다
const REOPEN_AFTER_MS = 30; // 닫고 이만큼 뒤에 다시 누른다 — 퇴장 150ms 의 앞쪽

/**
 * ★ 기대는 **데이터**다. `--selftest` 가 이 표를 통째로 뒤집어 다시 측정한다 —
 *   해석만 바꾸면 아무것도 재지 않는 단언도 통과한다(리뷰 BLOCKER · 2026-09-16).
 */
const EXPECT = {
  enterSign: -1, // 아래로 펼치면 위(음수)에서 내려온다
  flipSign: 1, // 위로 뒤집히면 아래(양수)에서 올라온다
  exitFades: true, // 닫아도 DOM 에 남아 흐려진다
  exitCompletes: true, // 퇴장이 끝나면 DOM 에서 사라진다
  pointerBlocked: true, // 퇴장 중에는 눌리지 않는다
  singlePanel: true, // 퇴장 중 다시 열어도 패널은 하나다
  sameNode: true, // 퇴장 중 다시 열면 닫기 전의 그 노드가 이어진다 (motion.md §7)
  sameMotion: true, // Select 와 Datepicker 가 같다
  inPlace: true, // 기본 모드 — 제자리 · 아래가 모자라면 뒤집힘 · 페이지 스크롤 0 · 래퍼 0 (A 안 · 2026-09-17 넘침)
  overflow: true, // 넘침 — 방향 · 간격 · 여백 · 부호 · 높이 불변 · 클릭 통과 · 둘이 같은 방향 (Select.md §6-7 「넘침」)
  reducedNoMove: true, // 모션 감소 — 등장 내내 `transform: none` 이고 끝에 보인다
  reducedExitFades: true, // 모션 감소 — 퇴장이 0 이 아니라 페이드로 걸린다 (not zero · 2026-09-17)
  reducedPointerBlocked: true, // 모션 감소 — 퇴장 중에도 눌리지 않는다
};

// ⚠️ **모든 키가 뒤집혀야 한다.** 하나라도 빠뜨리면 그 절은 `--selftest` 에서
//    「못 잡았다」로 남는다 — 첫 판에 「퇴장 완료」·「재개폐」 둘을 빠뜨려 9/33 이 그랬다.
const SELFTEST_EXPECT = {
  enterSign: 1,
  flipSign: -1,
  exitFades: false,
  exitCompletes: false,
  pointerBlocked: false,
  singlePanel: false,
  sameNode: false,
  sameMotion: false,
  inPlace: false,
  overflow: false,
  reducedNoMove: false,
  reducedExitFades: false,
  reducedPointerBlocked: false,
};

const E = SELFTEST ? SELFTEST_EXPECT : EXPECT;

/**
 * 두 소스가 함께 써야 하는 모션 키 — 하나라도 한쪽에만 있으면 「동일」이 깨진 것이다.
 *
 * ⚠️ **주석을 걷어낸 뒤 정규식으로 본다.** 단순 `includes` 는 **주석 줄만으로 만족된다** —
 *    이 파일들의 경고 주석이 `pointerEvents: "none"` 을 그대로 인용하고 있어서, 실제
 *    `exit` 의 한 줄을 지워도 통과했다(리뷰 WARN · 2026-09-16). 그리고
 *    `"motionTransition.popover"` 는 `popoverExit` 의 **부분 문자열**이라 등장 전환을
 *    지우고 퇴장만 남겨도 두 키가 다 통과했다 — `\b` 로 끊는다.
 */
const SHARED_MOTION_KEYS = [
  [/motionTransition\.popover\b/, "등장 전환(d4 200 · enterEmphasized)"],
  [/motionTransition\.popoverExit\b/, "퇴장 전환(d3 150 · exit)"],
  [/scale\(0\.97\)/, "배율"],
  [/pointerEvents:\s*"none"/, "퇴장 중 포인터 차단"],
  [/pointerEvents:\s*"auto"/, "포인터 복원"],
  [/useReducedMotion\(\)/, "모션 감소 분기"],
];

/** 줄 단위로 주석을 걷어낸다 — 블록 주석 본문(`*` 로 시작)과 줄 주석(`//`). */
const stripComments = (src) =>
  src
    .split("\n")
    .filter((line) => !/^\s*(\/\/|\/\*|\*)/.test(line))
    .join("\n");

const SOURCES = {
  Select: "packages/ui/src/components/Select/SelectIndicators.tsx",
  Datepicker: "packages/ui/src/components/Datepicker/DatepickerBase.tsx",
};

const TARGETS = [
  {
    slug: "select",
    label: "Select",
    path: "/components/select",
    opener: "mousedown", // 이 이벤트가 메뉴를 연다
    trigger: ".nui-select__control",
    panel: ".nui-select__menu",
    option: ".nui-select__option",
    closers: ["escape", "outside", "option"],
    // 뒤집힘 방향 절은 `hasPortal` 데모를 집는다 — 기본 모드의 뒤집힘은 「기본 모드」 절과 「넘침」 절이
    // 잰다(기본 `menuPlacement="auto"` · Select.md §6-7 「넘침」). 이 절은 portal 래퍼 안에서의 부호를 본다
    flipTrigger: '[data-demo="has-portal"] .nui-select__control',
    inPlace: true,
    reduced: true,
    // 방향 고정 절 — `menuPlacement="bottom"` · `"top"` 은 판정하지 않는다(Select.md §6-7 「넘침」 1).
    // 자리를 판정과 반대로 둔다 — bottom 은 화면 아래쪽(판정이면 위), top 은 가운데(판정이면 아래)
    fixedPlacement: [
      {
        want: "bottom",
        trigger: '[data-demo="placement-bottom"] .nui-select__control',
        vh: 520,
        block: "end",
      },
      {
        want: "top",
        trigger: '[data-demo="placement-top"] .nui-select__control',
        vh: 1400,
        block: "center",
      },
    ],
    // portal 추적 절 — 연 채 문서를 스크롤하고 옵션에 마우스를 올려(다시 렌더) 래퍼가 컨트롤을 따라가나.
    // `absolute` 가 reviewer BLOCKER 의 자리다(2026-09-17 · 옛 좌표 + 새 스크롤)
    portalTrack: [
      {
        mode: 'hasPortal menuPosition="absolute"',
        trigger: '[data-demo="has-portal-absolute"] .nui-select__control',
      },
      {
        mode: "hasPortal",
        trigger: '[data-demo="has-portal"] .nui-select__control',
      },
    ],
    // 넘침 절 — 기본(첫 컨트롤) · hasPortal 두 모드. Datepicker 와 같은 자리에서 방향이 같아야 한다
    overflow: [
      { mode: "기본", trigger: ".nui-select__control" },
      {
        mode: "hasPortal",
        trigger: '[data-demo="has-portal"] .nui-select__control',
      },
    ],
  },
  {
    slug: "multi-select",
    label: "MultiSelect",
    path: "/components/multi-select",
    opener: "mousedown", // 이 이벤트가 메뉴를 연다
    trigger: ".nui-select__control",
    panel: ".nui-select__menu",
    option: ".nui-select__option",
    closers: ["escape"],
    // 페이지에 `hasPortal` 데모가 없다. 방향 모션은 `NuiMenu` 한 벌이라 Select 가 잰다
    flipTrigger: null,
    inPlace: true,
    reduced: false, // `NuiMenu` 한 벌이라 Select 가 잰다
    overflow: null, // `NuiMenu` 한 벌이라 Select 가 잰다
    portalTrack: null, // `NuiMenuPortal` 한 벌이라 Select 가 잰다
  },
  {
    slug: "datepicker",
    label: "Datepicker",
    path: "/components/datepicker",
    opener: "click", // 이 이벤트가 메뉴를 연다
    trigger: '.nui-datepicker input[placeholder="2026.03.31"]',
    panel: ".nui-datepicker__dropdown",
    option: ".nui-daypicker__day-button",
    closers: ["escape", "outside"],
    // 뒤집힘은 아래 「넘침」 절이 잰다(첫 프레임 부호 포함) — Datepicker.md §6-9
    flipTrigger: null,
    portalTrack: [
      {
        mode: "hasPortal",
        trigger: '.nui-datepicker input[placeholder="잘리지 않는다"]',
      },
    ],
    inPlace: false, // 달력은 원래 제자리다 — 이 절은 Select 의 배치 전환을 잰다
    reduced: true,
    overflow: [
      {
        mode: "기본",
        trigger: '.nui-datepicker input[placeholder="2026.03.31"]',
      },
      {
        mode: "hasPortal",
        trigger: '.nui-datepicker input[placeholder="잘리지 않는다"]',
      },
    ],
  },
];

/**
 * 넘침 절의 자리 넷 (2026-09-17 · Select.md §6-7 「넘침」 · Datepicker.md §6-9).
 *
 * 각 자리는 **전제**를 갖는다 — 데모 배치가 바뀌어 그 자리가 뜻을 잃으면(예: 「아래쪽」인데
 * 아래에 들어간다) 판정 대신 **실패**로 잡는다. `space` 는 `--nui-space-2` 계산값, `H` 는 패널의
 * `offsetHeight` 다. 공간은 판정식 그대로 여백 + 간격(= 2 × space)을 뺀다.
 */
const OVERFLOW_POSITIONS = [
  {
    name: "아래쪽 — 위에 들어간다",
    vh: 520,
    block: "end",
    want: "top",
    fits: true,
    premise: (m) => m.below - 2 * m.space < m.H && m.above - 2 * m.space >= m.H,
  },
  {
    name: "가운데 — 아래에 들어간다",
    vh: 1400,
    block: "center",
    want: "bottom",
    fits: true,
    premise: (m) => m.below - 2 * m.space >= m.H,
  },
  {
    name: "작은 화면 아래쪽 — 둘 다 모자라고 위가 넓다",
    vh: 300,
    block: "end",
    want: "top",
    fits: false,
    premise: (m) =>
      m.below - 2 * m.space < m.H &&
      m.above - 2 * m.space < m.H &&
      m.above > m.below,
  },
  {
    name: "작은 화면 위쪽 — 둘 다 모자라고 아래가 넓다",
    vh: 300,
    block: "start",
    want: "bottom",
    fits: false,
    premise: (m) =>
      m.below - 2 * m.space < m.H &&
      m.above - 2 * m.space < m.H &&
      m.below > m.above,
  },
];

let unstable = 0; // 「못 쟀다」
let retries = 0; // 잴 조건이 안 맞아 다시 잰 판
let failures = 0;
let checks = 0;
let detected = 0;
const targetsSeen = new Set();
// 플래그로 켜는 절의 수 — 범위 안 대상이 플래그를 갖는데 0 이면 실패다 (scripts.md §2 · 리뷰 INFO)
const sections = {
  reopen: 0,
  inPlace: 0,
  reduced: 0,
  overflow: 0,
  portalTrack: 0,
  fixedPlacement: 0,
};

onExitReceipt("check-menu-motion", () => ({
  targets: targetsSeen.size,
  checks,
  ...sections,
  retries,
  unstable,
  failures,
  ...(SELFTEST ? { detected } : {}),
  scope: SCOPE ? [...SCOPE].join(",") : "all",
}));

function expect(pass, label, detail) {
  checks += 1;
  if (SELFTEST) {
    if (!pass) {
      detected += 1;
      console.log(`   🎯 검출 — ${label}`);
    } else {
      failures += 1;
      console.log(`   ❌ 못 잡았다 (뒤집은 기대가 통과했다) — ${label}`);
    }
    return;
  }
  if (pass) console.log(`   ✅ ${label}`);
  else {
    failures += 1;
    console.log(`   ❌ ${label} — ${detail}`);
  }
}

/** 잴 조건이 끝내 안 맞았다 — 통과도 「검출」도 아니다. 뒤집은 기대에서도 실패로 센다. */
function unmeasured(label, why) {
  checks += 1;
  failures += 1;
  unstable += 1;
  console.log(`   ❌ ${label} — 못 쟀다: ${why}`);
}

const ty = (transform) => {
  if (!transform || transform === "none") return 0;
  return Number(transform.replace(/^matrix\(|\)$/g, "").split(",")[5] ?? 0);
};

/**
 * 등장 **첫 프레임**을 브라우저 안에서 잡는다.
 *
 * ⚠️ 바깥에서 폴링하면 못 본다 — CDP 왕복이 `enterEmphasized` 보다 느려 `ty` 가 0 에
 *    붙는다(실측 `ty=0.0` 이 통과로 나왔다). 클릭 **전에** 관찰자를 심는다.
 * ⚠️ 첫 프레임만 봐도 늦을 때가 있다 — 프레임이 벌어지면 8px 이 6.8px 로 읽혔다(2027-01-02). 그래서 패널이
 *    붙는 순간의 값도 적는다. 첫 프레임이 이미 제자리면(등장이 없다) 그 값으로 가리지 않고, 붙은 뒤
 *    방향이 바뀌었으면 화면에 안 나온 것이라 버린다.
 */
async function armEnterRecorder(page, panel) {
  await page.evaluate((sel) => {
    window.__nuiFrames = [];
    window.__nuiWatching = false;
    const read = (el) => {
      const cs = getComputedStyle(el);
      return {
        transform: cs.transform,
        opacity: Number(cs.opacity),
        origin: cs.transformOrigin,
        placement: el.className.includes("--top") ? "top" : "bottom",
      };
    };
    let attached = null;
    const tick = () => {
      const el = document.querySelector(sel);
      if (!el) return;
      const now = read(el);
      if (
        attached?.placement === now.placement &&
        now.transform !== "none" &&
        new DOMMatrix(now.transform).m42 !== 0
      )
        window.__nuiFrames.push(attached);
      attached = null;
      window.__nuiFrames.push(now);
      if (window.__nuiFrames.length < 14) requestAnimationFrame(tick);
    };
    const obs = new MutationObserver(() => {
      if (window.__nuiWatching || !document.querySelector(sel)) return;
      window.__nuiWatching = true;
      attached = read(document.querySelector(sel));
      requestAnimationFrame(tick);
    });
    obs.observe(document.body, { childList: true, subtree: true });
  }, panel);
}

async function readRecordedEnter(page) {
  await page.waitForTimeout(ENTER_MS + 80);
  const frames = await page.evaluate(() => window.__nuiFrames ?? []);
  if (!frames.length) return null;
  return frames.reduce((a, f) =>
    Math.abs(ty(f.transform)) > Math.abs(ty(a.transform)) ? f : a,
  );
}

// 3초는 프레임이 벌어진 것으로 설명되지 않는다 — 다시 재지 않는다
const NOT_OPENED = "등장이 3초 안에 끝나지 않았다";
/** 등장이 끝났나 — 끝나기 전에 닫으면 등장의 `opacity < 1` 을 퇴장으로 읽는다 */
async function waitOpened(page, t) {
  return page
    .waitForFunction(
      (sel) => {
        const el = document.querySelector(sel);
        return el !== null && Number(getComputedStyle(el).opacity) === 1;
      },
      t.panel,
      { timeout: 3000 },
    )
    .then(() => true)
    .catch(() => false);
}

/**
 * 열린 패널을 `close` 로 닫고, 닫는 입력부터 DOM 에서 빠질 때까지 **프레임마다** 적는다.
 *
 * `fading` 은 `opacity < 1` 인 프레임이다. `same` 은 그 패널이 닫기 전의 노드인가 — 퇴장용으로 새로 만든
 * 노드는 처음부터 투명할 수 있어 `opacity` 만 보면 「흐려진다」로 읽힌다. `input` 은 닫는 이벤트다.
 */
async function closeAndRecord(page, t, input, close) {
  await page.evaluate(
    ({ panel, option, input }) => {
      const original = document.querySelector(panel);
      const rec = { start: null, gone: null, frames: [], done: false };
      window.__nuiExit = rec;
      const begin = () => {
        rec.start ??= performance.now();
      };
      addEventListener(input, begin, { capture: true, once: true });
      // 빠진 순간은 DOM 변화로 적는다 — 다음 프레임에 적으면 바로 사라진 패널도 프레임 간격만큼 남은 것으로 읽힌다
      const obs = new MutationObserver(() => {
        if (rec.start === null || document.querySelector(panel)) return;
        rec.gone ??= performance.now();
        obs.disconnect();
      });
      obs.observe(document.body, { childList: true, subtree: true });
      const tick = () => {
        const now = performance.now();
        const el = document.querySelector(panel);
        if (!el) {
          rec.gone ??= now;
          rec.done = true;
          return;
        }
        const cs = getComputedStyle(el);
        const opt = el.querySelector(option);
        const r = opt?.getBoundingClientRect();
        // 브라우저가 가진 전환 시간과 지연 — 프레임이 벌어져도 정확하다 (framer 와 CSS 전환 모두).
        // `setTimeout` 으로 늦춘 시작은 여기 안 나온다. 그것은 `opaque` 와 `exitMs` 가 본다
        const timing = el
          .getAnimations()
          .map((a) => a.effect)
          .find((e) => e.getKeyframes().some((k) => "opacity" in k))
          ?.getComputedTiming();
        rec.frames.push({
          at: now,
          same: el === original,
          opacity: Number(cs.opacity),
          duration: timing?.duration ?? null,
          delay: timing?.delay ?? 0,
          pointerEvents: cs.pointerEvents,
          insidePanel: r
            ? el.contains(
                document.elementFromPoint(
                  r.left + r.width / 2,
                  r.top + r.height / 2,
                ),
              )
            : null,
        });
        // 2초 — 남은 패널(유령)로 판정하는 상한
        if (rec.start !== null && now - rec.start > 2000) rec.done = true;
        else requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    },
    { panel: t.panel, option: t.option, input },
  );
  await close();
  await page
    .waitForFunction(() => window.__nuiExit.done, null, { timeout: 5000 })
    .catch(() => {});
  const rec = await page.evaluate(() => window.__nuiExit);
  await page.waitForTimeout(BACK_MS);
  const back = rec.gone !== null && (await page.locator(t.panel).count()) > 0;
  const fading = rec.frames.filter((f) => f.opacity < 1);
  // 도중 값 — 전환이 없으면 1 에서 0 으로 바로 간다
  const partial = fading.some((f) => f.opacity > 0);
  const after = rec.frames.filter(
    (f) => rec.start !== null && f.at >= rec.start,
  );
  const firstFade = after.findIndex((f) => f.opacity < 1);
  const times = [
    ...after.map((f) => f.at),
    ...(rec.gone === null ? [] : [rec.gone]),
  ];
  const gaps = times.map((at, i) => at - (times[i - 1] ?? rec.start ?? at));
  return {
    fading,
    partial,
    same: fading.length > 0 && fading.every((f) => f.same),
    blocked:
      fading.length > 0 &&
      fading.every(
        (f) => f.pointerEvents === "none" && f.insidePanel === false,
      ),
    back,
    removed: rec.gone !== null && !back,
    opaque: firstFade < 0 ? after.length : firstFade, // 입력 뒤 아직 흐려지지 않은 프레임
    exitMs: rec.gone === null ? null : rec.gone - (rec.start ?? rec.gone), // 닫는 입력 → 빠짐
    duration: fading.find((f) => f.duration !== null)?.duration ?? null,
    delay: Math.max(0, ...rec.frames.map((f) => f.delay)),
    gap: Math.max(0, ...gaps),
  };
}

/** 너무 짧은가 — 프레임 간격이 120ms 안팎이라 벽시계만으로는 30ms 퇴장도 100ms 를 넘는다 */
const tooShort = (exit) =>
  Math.min(exit.exitMs ?? Infinity, exit.duration ?? Infinity) < EXIT_MIN_MS;
/** 제때 흐려지기 시작해 제때 빠졌나 */
const exitInTime = (exit) =>
  exit.removed &&
  exit.delay === 0 &&
  exit.exitMs <= EXIT_LATE_MS &&
  exit.opaque <= EXIT_OPAQUE_MAX;
const lateWhy = (exit) =>
  exit.back
    ? "빠졌다가 다시 나타났다"
    : exit.removed
      ? `닫는 입력부터 ${exit.exitMs.toFixed(0)}ms 뒤에 빠졌고 흐려지기 전 프레임이 ${exit.opaque}개 · 지연 ${exit.delay}ms 다 — ${EXIT_LATE_MS}ms 안 · ${EXIT_OPAQUE_MAX}개까지 · 지연 0 이어야 한다`
      : "2초가 지나도 DOM 에 남아 있다";

/**
 * 퇴장 한 번 — 새로 열고 닫아 적는다. 흐려지는 도중이 안 보이거나 늦게 빠졌는데 **프레임이 벌어져 있었으면**
 * 컴포넌트 탓인지 가를 수 없어 다시 잰다. 프레임이 촘촘했거나, 기계가 느려서 생길 수 없는 결함(새 노드 ·
 * 남거나 다시 나타난 패널 · 너무 빨리 빠짐 · 전환 지연 · 흐려지지 않은 프레임이 여럿)이면 다시 재지 않고
 * 판정한다.
 */
async function measureExit(page, t, input, close) {
  let why = "";
  for (let i = 0; i < EXIT_TRIES; i += 1) {
    if (i > 0) retries += 1;
    await page.goto(`${BASE}${t.path}`, { waitUntil: "networkidle" });
    await openPanel(page, t);
    if (!(await waitOpened(page, t))) return { exit: null, why: NOT_OPENED };
    const exit = await closeAndRecord(page, t, input, close);
    const certain =
      !exit.removed ||
      (exit.fading.length > 0 && !exit.same) ||
      tooShort(exit) ||
      exit.delay > 0 ||
      exit.opaque > EXIT_OPAQUE_MAX;
    const unclear = !exit.partial || exit.exitMs > EXIT_LATE_MS;
    if (certain || !unclear || exit.gap <= FRAME_GAP_MAX) return { exit };
    why = `${EXIT_TRIES}번 모두 ${exit.partial ? `${EXIT_LATE_MS}ms 안에 빠지지 않았다` : "흐려지는 도중이 안 보였다"} (마지막 ${exit.exitMs.toFixed(0)}ms · 프레임 간격 ${exit.gap.toFixed(0)}ms)`;
  }
  return { exit: null, why };
}

/**
 * 퇴장 중에 다시 연다 — 닫기 전 노드와 다시 연 노드를 견준다.
 *
 * 누르는 순간 **닫힌 상태이고 패널이 DOM 에 있어야** 센다(퇴장이 끝난 뒤에 누르면 새 노드가 맞다). 「닫기 전
 * 노드가 있나」로 보지 않는다 — 퇴장용으로 새로 만드는 결함이 「못 쟀다」로 빠진다. 마우스를 미리 옮겨 두고
 * 누른다 — `locator.click` 은 멈추기를 기다려 퇴장이 끝난 뒤에 누르는 판이 섞인다.
 */
async function reopenDuringExit(page, t, afterMs) {
  let why = "";
  for (let i = 0; i < TRIES; i += 1) {
    if (i > 0) retries += 1;
    await page.goto(`${BASE}${t.path}`, { waitUntil: "networkidle" });
    await openPanel(page, t);
    if (!(await waitOpened(page, t)))
      return { overlapping: null, settled: null, why: NOT_OPENED };
    const loc = page.locator(`${t.trigger} >> visible=true`).first();
    const box = await loc.boundingBox();
    await page.mouse.move(box.x + 20, box.y + box.height / 2);
    await loc.evaluate(
      (el, { panel, opener }) => {
        const state = el
          .closest(".nui-select, .nui-datepicker")
          ?.querySelector("[aria-expanded]");
        window.__nuiReopen = {
          original: document.querySelector(panel),
          at: null,
        };
        addEventListener(
          opener,
          () => {
            window.__nuiReopen.at = {
              expanded: state?.getAttribute("aria-expanded") ?? null,
              panel: document.querySelector(panel) !== null,
            };
          },
          { capture: true, once: true },
        );
      },
      { panel: t.panel, opener: t.opener },
    );
    await page.keyboard.press("Escape");
    await page.waitForTimeout(afterMs);
    await page.mouse.down();
    await page.mouse.up();
    const read = () =>
      page.evaluate((sel) => {
        const all = document.querySelectorAll(sel);
        return {
          count: all.length,
          same: all.length > 0 && all[0] === window.__nuiReopen.original,
        };
      }, t.panel);
    // ① 겹침 창 — 퇴장 중인 것과 새로 연 것이 동시에 살아 있을 수 있는 순간이다.
    //    spec §10 의 문장이 가리키는 자리가 여기다 (리뷰 INFO · 2026-09-16).
    await page.waitForTimeout(50);
    const overlapping = await read();
    // ② 완료 후 — 영영 안 사라지는 유령 패널을 잡는다
    await page.waitForTimeout(ENTER_MS + 120);
    const settled = await read();
    const at = await page.evaluate(() => window.__nuiReopen.at);
    if (at?.expanded === "false" && at.panel) return { overlapping, settled };
    why =
      at === null
        ? `누름(${t.opener})이 오지 않았다`
        : at.expanded !== "false"
          ? `누른 순간 aria-expanded=${at.expanded}`
          : "누른 순간 퇴장이 이미 끝나 있었다";
  }
  return { overlapping: null, settled: null, why };
}

/**
 * 문서 길이가 `LAYOUT_QUIET_MS` 동안 그대로일 때까지 기다린다 — `networkidle` 뒤에도 글줄이 늘어난다.
 * 이것만 믿지 않는다. 그 뒤에 밀린 판은 부르는 쪽이 자리를 견줘 버린다.
 */
async function waitLayout(page) {
  await page
    .waitForFunction(
      (quiet) => {
        const now = performance.now();
        const h = document.documentElement.scrollHeight;
        if (window.__nuiLayout?.h !== h) window.__nuiLayout = { h, at: now };
        return now - window.__nuiLayout.at >= quiet;
      },
      LAYOUT_QUIET_MS,
      { timeout: 5000 },
    )
    .catch(() => {});
}

/**
 * 컨트롤을 `block` 자리에 두고 연다. 여는 동안 컨트롤이 밀렸으면 잰 것을 버리고 다시 한다.
 *
 * 늦게 온 글꼴이 글줄을 늘려 `networkidle` 즈음 문서가 29 · 59px 길어진다. 그 사이에 자리를 잡으면 컨트롤이
 * 화면 밖으로 밀리고, `locator.click` 이 그것을 **화면 가운데로** 되돌려 「아래쪽」 자리가 사라졌다
 * (위 236 · 아래 236). 그래서 좌표로 누르고, 놓은 자리와 다 잰 뒤의 자리가 같은지 본다.
 * 반환은 `measure` 의 값이고, 끝내 밀리거나 안 밀렸는데 안 열리면 `null` 이다.
 */
async function openPlaced(page, t, loc, block, measure) {
  const topOf = () => loc.evaluate((el) => el.getBoundingClientRect().top);
  for (let i = 0; i < TRIES; i += 1) {
    if (i > 0) retries += 1;
    await page.goto(`${BASE}${t.path}`, { waitUntil: "networkidle" });
    await waitLayout(page);
    const placed = await loc.evaluate((el, b) => {
      el.scrollIntoView({ block: b });
      return el.getBoundingClientRect().top;
    }, block);
    await page.waitForTimeout(150);
    if (Math.abs((await topOf()) - placed) > 1) continue;
    await armEnterRecorder(page, t.panel);
    const box = await loc.boundingBox();
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    const opened = await page
      .waitForSelector(t.panel, { timeout: 3000 })
      .catch(() => null);
    const value = opened ? await measure() : null;
    // 안 밀렸는데 안 열린 판은 다시 재지 않는다 — 가끔 안 열리는 결함이 가려진다
    if (Math.abs((await topOf()) - placed) <= 1) return value;
  }
  return null;
}

/**
 * 「기본 모드」 절 — 페이지의 **마지막** 컨트롤을 뷰포트 하단에 밀고 연다.
 *
 * 첫 컨트롤은 문서 맨 위라 `block: "end"` 로 못 내려 공간이 넉넉해지고, 그러면 이 절이 아무것도 안 잰다.
 *
 * ⚠️ **기준 시점은 `pointerdown` 이다 — 클릭 명령 전이 아니다** (2026-09-17). 위쪽 레이아웃이
 *    `scrollIntoView` 뒤에 늘어나는 판이 있다(실측 12판 중 2판 · +30px). 그러면 트리거가 화면
 *    밖으로 밀리고 Playwright 가 누르기 **전에** 스크롤해 되돌린다 — 그 스크롤을 「메뉴가 연
 *    스크롤」로 셌다(18 · 29px 헛짚기). 누르는 순간의 `scrollY` 와 아래 공간을 브라우저 안에서 적는다.
 * ⚠️ **누른 뒤에 늘어나는 판도 있다** (2027-01-02 · 스크롤 17px 헛짚기). 브라우저가 보던 자리를 지키려고
 *    `scrollY` 를 올린다. 이때는 컨트롤의 **문서 안 위치**도 같이 바뀐다. 메뉴가 연 스크롤은 그 위치를
 *    바꾸지 않으므로, 위치가 바뀐 판만 버리고 다시 잰다. 끝내 안 맞으면 `null` 이다.
 */
async function openInPlace(page, t) {
  for (let i = 0; i < TRIES; i += 1) {
    if (i > 0) retries += 1;
    await page.goto(`${BASE}${t.path}`, { waitUntil: "networkidle" });
    await waitLayout(page);
    const trigger = page.locator(`${t.trigger} >> visible=true`).last();
    await trigger.evaluate((el) => el.scrollIntoView({ block: "end" }));
    await page.waitForTimeout(150);
    await page.evaluate((sel) => {
      window.__nuiDown = null;
      addEventListener(
        "pointerdown",
        (e) => {
          const r = e.target.closest?.(sel)?.getBoundingClientRect();
          window.__nuiDown = {
            scrollY: window.scrollY,
            below: r ? window.innerHeight - r.bottom : null,
            docTop: r ? r.top + window.scrollY : null,
          };
        },
        { capture: true, once: true },
      );
    }, t.trigger);
    await trigger.click();
    await page.waitForSelector(t.panel, { timeout: 3000 });
    await page.waitForTimeout(ENTER_MS + 120);
    const placed = await trigger.evaluate((el, panel) => {
      const menu = document.querySelector(panel);
      return {
        top: menu?.className.includes("menu--top") ?? null,
        inContainer: !!menu?.closest(".nui-select__container"),
        wrappers: document.querySelectorAll(".nui-select__menu-portal").length,
        scrollY: window.scrollY,
        docTop: el.getBoundingClientRect().top + window.scrollY,
        down: window.__nuiDown,
      };
    }, t.panel);
    const from = placed.down?.docTop ?? null;
    if (from === null || Math.abs(placed.docTop - from) <= 1) return placed;
  }
  return null;
}

/** 넘침 절 — 방향 판정이 쓴 값과 결과를 한 번에 잰다 (자리마다 새 페이지) */
const directions = new Map();

async function openAt(
  browser,
  t,
  trigger,
  vh,
  block,
  { reduced = false } = {},
) {
  const page = await browser.newPage({
    viewport: { width: 1000, height: vh },
    reducedMotion: reduced ? "reduce" : "no-preference",
  });
  const loc = page.locator(`${trigger} >> visible=true`).first();
  const got = await openPlaced(page, t, loc, block, () =>
    measureOpen(page, t, loc),
  );
  return { page, ...(got ?? { first: null, m: null, hitsControl: false }) };
}

async function measureOpen(page, t, loc) {
  const first = await readRecordedEnter(page);
  // 등장이 끝난 뒤 레이아웃 rect 를 읽는다(transform 이 없는 상태)
  await page.waitForTimeout(150);
  const m = await page.evaluate((sel) => {
    const el = document.querySelector(sel);
    const anchor = el?.offsetParent;
    if (!el || !anchor) return null;
    const a = anchor.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    const top = el.className.includes("--top");
    const raw = getComputedStyle(el).getPropertyValue("--nui-space-2").trim();
    const space = raw.endsWith("rem")
      ? Number.parseFloat(raw) *
        Number.parseFloat(getComputedStyle(document.documentElement).fontSize)
      : Number.parseFloat(raw);
    const vh = document.documentElement.clientHeight;
    const list = el.querySelector(".nui-select__menu-list");
    return {
      top,
      H: el.offsetHeight,
      above: a.top,
      below: vh - a.bottom,
      gap: top ? a.top - r.bottom : r.top - a.bottom,
      panelTop: r.top,
      panelBottom: r.bottom,
      vh,
      space,
      listMax: list ? getComputedStyle(list).maxHeight : null,
      count: document.querySelectorAll(sel).length,
    };
  }, t.panel);
  const hitsControl = await loc.evaluate((el) => {
    const root = el.closest(".nui-select, .nui-datepicker");
    const b = el.getBoundingClientRect();
    const at = document.elementFromPoint(b.left + 12, b.top + b.height / 2);
    return Boolean(root && at && root.contains(at));
  });
  return { first, m, hitsControl };
}

async function openPanel(page, t) {
  await page.locator(`${t.trigger} >> visible=true`).first().click();
  await page.waitForSelector(t.panel, { timeout: 3000 });
}

async function run() {
  const res = await fetch(BASE).catch(() => null);
  if (!res?.ok) {
    console.error(`❌ dev server 가 없다 — npm run dev (${BASE})`);
    process.exit(1);
  }

  const browser = await chromium.launch();
  const measured = new Map();

  for (const t of TARGETS) {
    if (SCOPE && !SCOPE.has(t.slug)) {
      console.log(`⏭️  ${t.label} — 범위 밖`);
      continue;
    }
    targetsSeen.add(t.slug);
    console.log(`\n■ ${t.label}`);

    const page = await browser.newPage({
      viewport: { width: 1000, height: TALL_VH },
    });

    // ── 등장 방향 (아래로 펼쳐지는 자리)
    await page.goto(`${BASE}${t.path}`, { waitUntil: "networkidle" });
    await armEnterRecorder(page, t.panel);
    await openPanel(page, t);
    const entering = await readRecordedEnter(page);
    const enterTy = ty(entering?.transform);
    expect(
      entering?.placement === "bottom" &&
        Math.sign(enterTy) === E.enterSign &&
        Math.abs(enterTy) >= AWAY_PX - 1,
      `${t.label} 등장 방향 — 아래로 펼치면 위에서 자란다 (ty=${enterTy.toFixed(1)})`,
      `placement=${entering?.placement} ty=${enterTy.toFixed(1)} — 기대 부호 ${E.enterSign} · |ty| ≥ ${AWAY_PX - 1}`,
    );
    measured.set(t.slug, Math.abs(enterTy));

    // ── 퇴장 · 포인터 (닫는 경로마다)
    for (const closer of t.closers) {
      // react-select 옵션은 `click` 에서 닫힌다 — `mousedown` 부터 재면 누르고 떼는 시간이 섞인다.
      // 바깥 누름은 `pointerdown` 부터 잰다 — Datepicker 는 거기서 닫혀, `mousedown` 부터 재면 바로 사라진 순간을 놓친다
      const input = {
        escape: "keydown",
        outside: "pointerdown",
        option: "click",
      };
      const { exit, why } = await measureExit(
        page,
        t,
        input[closer],
        async () => {
          if (closer === "escape") await page.keyboard.press("Escape");
          else if (closer === "outside") await page.mouse.click(5, 5);
          else
            await page.locator(`${t.option} >> visible=true`).first().click();
        },
      );
      if (!exit) {
        unmeasured(`${t.label} 퇴장 — ${closer}`, why);
        continue;
      }
      expect(
        (exit.same && exit.partial && !tooShort(exit)) === E.exitFades,
        `${t.label} 퇴장 재생 — ${closer}`,
        exit.fading.length > 0
          ? exit.same
            ? `한 번에 투명해졌거나 너무 짧다 (빠지기까지 ${exit.exitMs?.toFixed(0)}ms · 전환 ${exit.duration ?? "-"}ms — ${EXIT_MIN_MS}ms 이상이어야 한다)`
            : "흐려진 것이 닫기 전의 노드가 아니다 — 퇴장용으로 새로 만들었다"
          : exit.removed
            ? "흐려지는 프레임 없이 DOM 에서 사라졌다 (AnimatePresence 가 못 붙잡았다)"
            : "opacity 가 줄어들지 않았다",
      );
      const leak = exit.fading.find(
        (f) => f.pointerEvents !== "none" || f.insidePanel !== false,
      );
      expect(
        exit.blocked === E.pointerBlocked,
        `${t.label} 퇴장 중 포인터 차단 — ${closer}`,
        leak
          ? `opacity=${leak.opacity} 인 프레임에서 insidePanel=${leak.insidePanel} pointerEvents=${leak.pointerEvents}`
          : "흐려지는 프레임이 없다",
      );
      expect(
        exitInTime(exit) === E.exitCompletes,
        `${t.label} 퇴장 완료 — ${closer}`,
        lateWhy(exit),
      );
    }

    // ── 재개폐: 퇴장 중에 다시 열면 닫기 전의 그 노드가 이어진다 (spec §10 · motion.md §7)
    const again = await reopenDuringExit(page, t, REOPEN_AFTER_MS);
    if (again.why) unmeasured(`${t.label} 퇴장 중 재개폐`, again.why);
    else {
      sections.reopen += 1;
      for (const [when, got] of [
        ["겹침 창에서", again.overlapping],
        ["완료 후", again.settled],
      ]) {
        expect(
          (got.count === 1) === E.singlePanel,
          `${t.label} 퇴장 중 재개폐 — ${when} 패널이 하나다`,
          got.count === 0
            ? "다시 열리지 않았다"
            : `패널이 ${got.count}개 — 퇴장 중인 것과 새로 연 것이 겹쳤다`,
        );
        expect(
          got.same === E.sameNode,
          `${t.label} 퇴장 중 재개폐 — ${when} 닫기 전과 같은 노드다`,
          "닫기 전 노드를 버리고 새로 만들었다 (remount) — 현재 값에서 이어지지 않는다",
        );
      }
    }
    // 검출력 — 퇴장이 끝난 뒤에 누른 판을 세지 않고 「못 쟀다」로 두는가
    if (SELFTEST) {
      const before = retries;
      const late = await reopenDuringExit(page, t, EXIT_MS * 6);
      retries = before; // 일부러 만든 판이라 영수증에 세지 않는다
      checks += 1;
      if (late.why) {
        detected += 1;
        console.log(`   🎯 검출 — ${t.label} 늦은 누름: ${late.why}`);
      } else {
        failures += 1;
        console.log(
          `   ❌ 못 잡았다 — ${t.label} 늦은 누름을 퇴장 중으로 셌다`,
        );
      }
    }

    // ── 기본 모드 — 제자리 · 아래가 모자라면 위로 뒤집힘 · 페이지 스크롤 0 · 래퍼 0 (A 안 · Select.md §6-7)
    if (t.inPlace) {
      await page.setViewportSize({ width: 1000, height: 420 });
      const placed = await openInPlace(page, t);
      if (!placed) {
        unmeasured(`${t.label} 기본 모드`, "여는 동안 문서의 글줄이 늘어났다");
        await page.close();
        continue;
      }
      // 누른 순간을 못 적었으면 판정할 기준이 없다 — 원인을 그대로 말하고 실패한다 (리뷰 INFO)
      if (!placed.down || placed.down.below === null) {
        failures += 1;
        checks += 1;
        console.log(
          `   ❌ ${t.label} 기본 모드 — 누른 순간을 기록하지 못했다 (pointerdown 이 ${t.trigger} 에 닿지 않았다) — 기준 시점이 없어 판정할 수 없다`,
        );
        await page.close();
        continue;
      }
      const below = placed.down.below;
      const moved = Math.round(placed.scrollY - placed.down.scrollY);
      // ⚠️ **전제 — 공간이 모자라야 이 절이 무언가를 잰다.** 메뉴가 들어가는 자리(react-select
      //    `getMenuPlacement` 1번 갈래)에서는 기본을 되돌려도 「뒤집기 없음 · 스크롤 0 · 래퍼 0」이
      //    전부 참이다. 데모 끝에 여백이 생기거나 `.last()` 가 바뀌면 조용히 아무것도 안 재게
      //    되므로 전제를 **실패**로 잡는다(리뷰 WARN · 2026-09-17). selftest 는 이 전제를 뒤집지 않는다.
      if (below >= MENU_MIN_PX) {
        failures += 1;
        checks += 1;
        console.log(
          `   ❌ ${t.label} 기본 모드 — 전제 실패: 컨트롤 아래 공간 ${Math.round(below)}px ≥ ${MENU_MIN_PX}px. 메뉴가 들어가는 자리라 이 절이 아무것도 안 잰다 — 데모 배치가 바뀌었는지 본다`,
        );
        await page.close();
        continue;
      }
      // 2026-09-17 — 기본(`menuPlacement="auto"`)도 아래가 모자라면 **뒤집는다**(Select.md §6-7 「넘침」).
      // 예전 기대는 「뒤집지 않음」이었다. 제자리 · 스크롤 0 · 래퍼 0 은 그대로다
      const inPlace =
        placed.top === true &&
        placed.inContainer &&
        placed.wrappers === 0 &&
        moved === 0;
      sections.inPlace += 1;
      expect(
        inPlace === E.inPlace,
        `${t.label} 기본 모드 — 제자리 · 위로 뒤집힘 · 페이지 스크롤 0 · 래퍼 0 (아래 공간 ${Math.round(below)}px)`,
        `menu--top=${placed.top} 컨테이너 안=${placed.inContainer} 래퍼=${placed.wrappers} 스크롤 변화=${moved}px`,
      );
    }

    // ── 뒤집힘 방향 (`hasPortal` 데모가 있는 컴포넌트만)
    if (t.flipTrigger) {
      await page.setViewportSize({ width: 1000, height: 420 });
      // ⚠️ 트리거를 뷰포트 **하단**으로 결정적으로 민다. 데모 배치가 바뀌었다고
      //    이 절이 조용히 미실시가 되면 `key={placement}` 를 아무도 안 재게 된다
      //    (리뷰 WARN · 2026-09-16).
      // ⚠️ `openPanel` 은 페이지의 **첫** 컨트롤을 누른다 — 여기서는 `hasPortal` 데모를 직접 누른다
      const flipLoc = page.locator(`${t.flipTrigger} >> visible=true`).first();
      const flipped = await openPlaced(page, t, flipLoc, "end", () =>
        readRecordedEnter(page),
      );
      const below = await flipLoc.evaluate(
        (el) => window.innerHeight - el.getBoundingClientRect().bottom,
      );
      const flipTy = ty(flipped?.transform);
      // ⚠️ **이 절은 부호 전용이다.** 뒤집힐 때는 `key={placement}` remount 가 한 틱을
      //    먹어 첫 기록 프레임이 이미 진행돼 있다(실측 6.5 · 4.9 — 아래로 펼칠 때는 8.0).
      //    거리의 정확성은 「실측 동일」 절이 bottom 자리에서 8px 하한으로 본다. 여기서
      //    같은 하한을 요구하면 remount 라는 **의도한 동작** 때문에 헛짚는다(`scripts.md §3`).
      //    하한을 절반에 두는 것은 0 부근에서 부호가 흔들리는 것만 막기 위해서다.
      if (!flipped)
        unmeasured(
          `${t.label} 뒤집힘 방향`,
          "패널이 안 열렸거나 여는 동안 컨트롤이 밀렸다",
        );
      else
        expect(
          flipped?.placement === "top" &&
            Math.sign(flipTy) === E.flipSign &&
            Math.abs(flipTy) >= AWAY_PX / 2,
          `${t.label} 뒤집힘 방향 — 위로 뒤집히면 아래(트리거 쪽)에서 자란다 (ty=${flipTy.toFixed(1)})`,
          `placement=${flipped?.placement} ty=${flipTy.toFixed(1)} · 트리거 아래 공간 ${Math.round(below)}px` +
            (flipped?.placement !== "top"
              ? " — 뒤집히지 않았다. 뷰포트나 데모 배치가 바뀌었는지 본다"
              : ` — 기대 부호 ${E.flipSign} · |ty| ≥ ${AWAY_PX / 2}`),
        );
    }

    // ── 모션 감소 — 위치 이동 없음 · 퇴장은 페이드 · 퇴장 중 포인터 차단 (Select.md §10 · motion.md §5-2)
    //    Emil *"not zero"* 를 따른다(2026-09-17 · `sources/emil-apple.md` 「모션 감소」 행 따름).
    //    `reduceMotion` 이 이동을 빼고 `opacity` · `pointerEvents` · 퇴장 시간을 남기고,
    //    `reduceMotionTransition` 이 같은 시간의 페이드를 준다 — 퇴장 150ms.
    //    예전 기대는 「퇴장 즉시」(실측 7~21ms)였다 — 그것이 재던 것이 정본 이탈이었다.
    if (t.reduced) {
      const rm = await browser.newPage({
        viewport: { width: 1000, height: 900 },
        reducedMotion: "reduce",
      });
      await rm.goto(`${BASE}${t.path}`, { waitUntil: "networkidle" });
      await armEnterRecorder(rm, t.panel);
      await openPanel(rm, t);
      // 첫 rAF 가 늦게 오는 판이 있다(탐침 900ms) — 고정 대기 대신 프레임이 다 찰 때까지 기다린다
      await rm
        .waitForFunction(() => (window.__nuiFrames ?? []).length >= 14, null, {
          timeout: 3000,
        })
        .catch(() => {});
      const frames = await rm.evaluate(() => window.__nuiFrames ?? []);
      const moved = frames.filter((f) => f.transform !== "none");
      const last = frames.at(-1);
      // 「끝에 보인다」는 0.99 이상 — 등장이 페이드라 마지막 기록 프레임이 0.999999 일 수 있다.
      // 예전 `duration: 0` 은 한 프레임에 1 이 되어 `=== 1` 이 우연히 맞았다 (scripts.md §10)
      const noMove =
        frames.length > 0 && moved.length === 0 && (last?.opacity ?? 0) >= 0.99;
      sections.reduced += 1;
      expect(
        noMove === E.reducedNoMove,
        `${t.label} 모션 감소 — 등장에 위치 이동이 없다 (프레임 ${frames.length})`,
        frames.length === 0
          ? "프레임을 하나도 못 잡았다"
          : `transform 이 none 이 아닌 프레임 ${moved.length}개 (첫 값 ${moved[0]?.transform ?? "-"}) · 마지막 opacity=${last?.opacity}`,
      );

      // 퇴장은 브라우저 안에서 잰다 — 키를 받은 순간부터 패널이 DOM 에서 빠진 순간까지
      const { exit, why } = await measureExit(rm, t, "keydown", () =>
        rm.keyboard.press("Escape"),
      );
      if (!exit) {
        unmeasured(`${t.label} 모션 감소 — 퇴장`, why);
      } else {
        // 문턱은 `EXIT_MIN_MS`(100ms) — 예전 `duration: 0` 은 7~21ms 에 DOM 을 뺐고, 150ms 페이드는
        // 그보다 빨리 빠질 수 없다. 둘 사이가 넓어 부하에 흔들리지 않는다.
        const fades =
          exit.same && exit.partial && !tooShort(exit) && exitInTime(exit);
        expect(
          fades === E.reducedExitFades,
          `${t.label} 모션 감소 — 퇴장이 페이드로 걸린다 (${exit.exitMs === null ? "-" : exit.exitMs.toFixed(0)}ms)`,
          !exit.removed
            ? lateWhy(exit)
            : `${exit.exitMs.toFixed(0)}ms · 전환 ${exit.duration ?? "-"}ms · 흐려지기 전 프레임 ${exit.opaque} · 흐려지는 프레임 ${exit.fading.length} · 닫기 전 노드 ${exit.same} — 페이드가 ${EXIT_MIN_MS}ms 이상 걸리고 ${EXIT_LATE_MS}ms 안에 끝나야 한다`,
        );
        // 퇴장 중 포인터 차단 — 모션 감소에서도 페이드 150ms 동안 옵션 · 날짜가 눌리면 안 된다
        expect(
          exit.blocked === E.reducedPointerBlocked,
          `${t.label} 모션 감소 — 퇴장 중 포인터 차단`,
          `흐려지는 프레임 ${exit.fading.length}개의 pointer-events=${[...new Set(exit.fading.map((f) => f.pointerEvents))].join(",") || "-"}`,
        );
      }
      await rm.close();
    }

    // ── 방향 고정 — `menuPlacement="bottom"` · `"top"` 은 판정하지 않는다 (Select.md §6-7 「넘침」 1)
    //    판정과 **반대가 나오는 자리**에 둔다 — 판정기가 새어 들면 방향이 뒤집혀 잡힌다.
    //    전제: bottom 자리는 아래가 모자라야, top 자리는 아래가 넉넉해야 이 절이 무언가를 잰다.
    if (t.fixedPlacement) {
      for (const f of t.fixedPlacement) {
        const where = `${t.label} menuPlacement="${f.want}" · 방향 고정`;
        const o = await openAt(browser, t, f.trigger, f.vh, f.block);
        if (!o.m) {
          unmeasured(where, "패널이 안 열렸거나 여는 동안 컨트롤이 밀렸다");
          await o.page.close();
          continue;
        }
        const judged = o.m.below - 2 * o.m.space >= o.m.H ? "bottom" : "top";
        if (judged === f.want) {
          failures += 1;
          checks += 1;
          console.log(
            `   ❌ ${where} — 전제 실패: 판정으로도 ${judged} 가 나오는 자리다(위 ${Math.round(o.m.above)} · 아래 ${Math.round(o.m.below)} · H ${o.m.H}). 이 자리로는 고정을 못 가른다`,
          );
          await o.page.close();
          continue;
        }
        sections.fixedPlacement += 1;
        const got = o.m.top ? "top" : "bottom";
        expect(
          (got === f.want && Math.abs(o.m.gap - o.m.space) <= 1) === E.overflow,
          `${where} — 판정(${judged})과 상관없이 ${f.want} · 간격 ${o.m.gap.toFixed(1)}`,
          `방향 ${got} · 간격 ${o.m.gap.toFixed(1)} (위 ${Math.round(o.m.above)} · 아래 ${Math.round(o.m.below)} · H ${o.m.H})`,
        );
        await o.page.close();
      }
    }

    // ── portal 추적 — 연 채 문서를 스크롤하고 패널 안에 마우스를 올려 다시 렌더시킨 뒤에도 트리거와의
    //    간격이 space-2 인가 (2026-09-17 · Select.md §6-7 「배치의 소유권」 · reviewer BLOCKER).
    //    react-select 의 `MenuPortal` 은 자기 판정 좌표가 같으면 갱신을 멈춰, 옛 좌표에 새 스크롤을 더한
    //    래퍼가 스크롤한 만큼 어긋났다. 스크롤만으로는 안 드러나고 **다시 렌더돼야** 드러난다.
    if (t.portalTrack) {
      for (const { mode, trigger } of t.portalTrack) {
        const where = `${t.label} ${mode} · portal 추적`;
        const p = await browser.newPage({
          viewport: { width: 1000, height: 900 },
        });
        const loc = p.locator(`${trigger} >> visible=true`).first();
        const opened = await openPlaced(p, t, loc, "center", () =>
          waitOpened(p, t),
        );
        if (!opened) {
          unmeasured(where, "패널이 안 열렸거나 여는 동안 컨트롤이 밀렸다");
          await p.close();
          continue;
        }
        const gapOf = () =>
          p.evaluate(
            ({ panel, trig }) => {
              const el = document.querySelector(panel);
              const anchor = [...document.querySelectorAll(trig)].find(
                (n) => n.getBoundingClientRect().height > 0,
              );
              const box = anchor?.closest(
                ".nui-select__container, .nui-datepicker",
              );
              if (!el || !box) return null;
              const a = box.getBoundingClientRect();
              const r = el.getBoundingClientRect();
              return el.className.includes("--top")
                ? a.top - r.bottom
                : r.top - a.bottom;
            },
            { panel: t.panel, trig: trigger },
          );
        // 기대 간격은 `--nui-space-2` 계산값이다 — 넘침 절과 같은 방식으로 읽는다(8 을 박지 않는다)
        const space = await p.evaluate(() => {
          const raw = getComputedStyle(document.documentElement)
            .getPropertyValue("--nui-space-2")
            .trim();
          return raw.endsWith("rem")
            ? Number.parseFloat(raw) *
                Number.parseFloat(
                  getComputedStyle(document.documentElement).fontSize,
                )
            : Number.parseFloat(raw);
        });
        const before = await gapOf();
        await p.mouse.wheel(0, 160);
        await p.waitForTimeout(200);
        // 다시 렌더 — 패널 안 첫 옵션 · 날짜에 마우스를 올린다(Select 는 포커스 옵션이 바뀌어 렌더된다)
        const target = p
          .locator(`${t.panel} ${t.option} >> visible=true`)
          .nth(1);
        const box = await target.boundingBox();
        if (box)
          await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
        await p.waitForTimeout(200);
        const after = await gapOf();
        const scrolled = await p.evaluate(() => window.scrollY);
        sections.portalTrack += 1;
        expect(
          (before !== null &&
            after !== null &&
            box !== null &&
            Math.abs(after - before) <= 1 &&
            Math.abs(after - space) <= 1) === E.overflow,
          `${where} — 스크롤 · 다시 렌더 뒤 간격 유지 (${before?.toFixed(1)} → ${after?.toFixed(1)})`,
          `간격 ${before} → ${after} · 문서 스크롤 ${scrolled} · 옵션 ${box ? "hover" : "못 찾음"}`,
        );
        await p.close();
      }
    }

    // ── 넘침 — 뒤집기 · 여백 · 넓은 쪽 (2026-09-17 · Select.md §6-7 「넘침」 · Datepicker.md §6-9)
    //    두 모드 × 네 자리. 자리마다 새 페이지다 — 스크롤 · 뷰포트가 섞이지 않게.
    if (t.overflow) {
      for (const { mode, trigger } of t.overflow) {
        for (const pos of OVERFLOW_POSITIONS) {
          const where = `${t.label} ${mode} · ${pos.name}`;
          const o = await openAt(browser, t, trigger, pos.vh, pos.block);
          if (!o.m) {
            unmeasured(where, "패널이 안 열렸거나 여는 동안 컨트롤이 밀렸다");
            await o.page.close();
            continue;
          }
          const { m, first } = o;
          if (!pos.premise(m)) {
            failures += 1;
            checks += 1;
            console.log(
              `   ❌ ${where} — 전제 실패: 위 ${Math.round(m.above)} · 아래 ${Math.round(m.below)} · H ${m.H} · 여백 ${m.space}. 데모 배치가 바뀌어 이 자리가 뜻을 잃었다`,
            );
            await o.page.close();
            continue;
          }
          sections.overflow += 1;
          const got = m.top ? "top" : "bottom";
          directions.set(`${t.slug}|${mode}|${pos.name}`, got);

          expect(
            (got === pos.want && m.count === 1) === E.overflow,
            `${where} — ${pos.want === "top" ? "위로 뒤집힌다" : "아래로 열린다"}`,
            `방향 ${got} · 패널 ${m.count}개 (위 ${Math.round(m.above)} · 아래 ${Math.round(m.below)} · H ${m.H})`,
          );
          expect(
            Math.abs(m.gap - m.space) <= 1 === E.overflow,
            `${where} — 트리거와 간격 space-2 (${m.gap.toFixed(1)})`,
            `간격 ${m.gap.toFixed(1)} · 기대 ${m.space} ±1`,
          );
          if (pos.fits) {
            const inside =
              got === "top"
                ? m.panelTop >= m.space - 1
                : m.panelBottom <= m.vh - m.space + 1;
            expect(
              inside === E.overflow,
              `${where} — 뷰포트 여백 ${m.space} 안에 선다`,
              `패널 ${m.panelTop.toFixed(0)}~${m.panelBottom.toFixed(0)} · 뷰포트 ${m.vh}`,
            );
          } else if (m.listMax !== null) {
            // 둘 다 모자라도 **줄이지 않는다** — react-select 의 ③ 줄임이 새면 여기서 걸린다
            expect(
              (m.listMax === "480px") === E.overflow,
              `${where} — 목록 높이가 줄지 않는다 (${m.listMax})`,
              `max-height ${m.listMax} · 기대 480px(maxMenuHeight)`,
            );
          }
          // 첫 프레임 — 트리거 쪽에서 자란다. 부호 전용(뒤집힘 절과 같은 이유로 하한은 절반)
          const firstTy = ty(first?.transform);
          const originY = Number.parseFloat(
            (first?.origin ?? "").split(" ")[1] ?? "0",
          );
          const wantSign = pos.want === "top" ? 1 : -1;
          expect(
            (Math.sign(firstTy) === wantSign &&
              Math.abs(firstTy) >= AWAY_PX / 2 &&
              (pos.want === "top" ? originY > 0 : originY === 0)) ===
              E.overflow,
            `${where} — 첫 프레임 부호 · 원점 (ty=${firstTy.toFixed(1)} · origin-y=${originY})`,
            `ty=${firstTy.toFixed(1)} · origin=${first?.origin} — 기대 부호 ${wantSign} · ${pos.want === "top" ? "bottom" : "top"} left`,
          );
          if (mode === "hasPortal") {
            // 유령 래퍼가 컨트롤 위를 덮는다 — 클릭이 통과해야 한다 (Select.md §6-7 ⚠️)
            expect(
              o.hitsControl === E.overflow,
              `${where} — 래퍼 위 컨트롤 클릭 통과`,
              "컨트롤 가운데의 elementFromPoint 가 컨트롤이 아니다 — 래퍼가 클릭을 먹는다",
            );
          }
          await o.page.close();
        }
      }

      // 모션 감소 — 뒤집힌 자리에서도 이동 없이 페이드
      if (t.reduced) {
        const pos = OVERFLOW_POSITIONS[0];
        const o = await openAt(
          browser,
          t,
          t.overflow[0].trigger,
          pos.vh,
          pos.block,
          { reduced: true },
        );
        const frames = await o.page.evaluate(() => window.__nuiFrames ?? []);
        const moved = frames.filter((f) => f.transform !== "none");
        if (!o.m)
          unmeasured(
            `${t.label} 넘침 · 모션 감소`,
            "패널이 안 열렸거나 여는 동안 컨트롤이 밀렸다",
          );
        else
          expect(
            (o.m?.top === true && frames.length > 0 && moved.length === 0) ===
              E.overflow,
            `${t.label} 넘침 · 모션 감소 — 위로 뒤집힌 자리에 이동 없이 나타난다`,
            `뒤집힘 ${o.m?.top} · 프레임 ${frames.length} · 이동한 프레임 ${moved.length}`,
          );
        await o.page.close();
      }
    }

    await page.close();
  }

  // ── 넘침 동일 — 같은 모드 · 같은 자리에서 Select 와 Datepicker 의 방향이 같다
  if (!SCOPE || (SCOPE.has("select") && SCOPE.has("datepicker"))) {
    const keys = [...directions.keys()].filter((k) => k.startsWith("select|"));
    for (const k of keys) {
      const other = `datepicker|${k.slice("select|".length)}`;
      if (!directions.has(other)) continue;
      expect(
        (directions.get(k) === directions.get(other)) === E.overflow,
        `넘침 동일 — ${k.slice("select|".length)} (Select ${directions.get(k)} · Datepicker ${directions.get(other)})`,
        "같은 자리에서 방향이 갈렸다",
      );
    }
  }

  // ── 동일 ①: 두 소스가 같은 모션 키를 쓴다 (브라우저가 아니라 파일로 잰다)
  if (!SCOPE || (SCOPE.has("select") && SCOPE.has("datepicker"))) {
    console.log("\n■ Select ↔ Datepicker 동일");
    const src = Object.fromEntries(
      Object.entries(SOURCES).map(([name, rel]) => [
        name,
        stripComments(readFileSync(join(ROOT, rel), "utf8")),
      ]),
    );
    for (const [re, label] of SHARED_MOTION_KEYS) {
      const inBoth = Object.values(src).every((s) => re.test(s));
      expect(
        inBoth === E.sameMotion,
        `소스 동일 — ${label} (${re.source})`,
        Object.entries(src)
          .filter(([, s]) => !re.test(s))
          .map(([n]) => `${n} 에 없다`)
          .join(" · ") || "양쪽에 다 있다",
      );
    }

    // ── 동일 ②: 재 보면 이동 거리도 같다
    if (measured.has("select") && measured.has("datepicker")) {
      const a = measured.get("select");
      const b = measured.get("datepicker");
      // 절대값 하한을 함께 본다 — 둘 다 늦게 잡혀 작은 값이면 「틀린 값끼리 통과」가 된다
      const same = Math.abs(a - b) <= 1 && a >= AWAY_PX - 1 && b >= AWAY_PX - 1;
      expect(
        same === E.sameMotion,
        `실측 동일 — 첫 프레임 이동 거리 (${a.toFixed(1)} · ${b.toFixed(1)})`,
        `Select ${a.toFixed(1)} vs Datepicker ${b.toFixed(1)} — 차이 1px 이내 · 각각 ${AWAY_PX - 1}px 이상이어야 한다`,
      );
    }
  } else {
    console.log("\n⏭️  Select ↔ Datepicker 동일 — 범위 밖 (둘 다 있어야 잰다)");
  }

  await browser.close();

  if (checks === 0) {
    console.error(
      "\n❌ 검사한 것이 없다 — 셀렉터나 범위가 늙었다 (scripts.md §2)",
    );
    process.exit(1);
  }

  for (const key of Object.keys(sections)) {
    // 재개폐는 플래그 없이 대상마다 잰다
    const wanted = TARGETS.some(
      (t) => (key === "reopen" || t[key]) && (!SCOPE || SCOPE.has(t.slug)),
    );
    if (wanted && sections[key] === 0) {
      console.error(
        `\n❌ 절 ${key} 이 0건이다 — 플래그를 가진 대상이 범위 안에 있는데 아무것도 안 쟀다 (scripts.md §2)`,
      );
      process.exit(1);
    }
  }

  if (SELFTEST) {
    console.log(`\n🎯 검출력 ${detected}/${checks} (못 잡은 것 ${failures})`);
    process.exit(failures === 0 ? 0 : 1);
  }

  console.log(
    failures === 0
      ? `\n✅ 드롭다운 모션 통과 — 대상 ${targetsSeen.size} · 검사 ${checks}`
      : `\n❌ ${failures}건 실패`,
  );
  process.exit(failures === 0 ? 0 : 1);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
