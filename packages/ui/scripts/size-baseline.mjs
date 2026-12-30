/**
 * `check-size.mjs` 가 쓰는 기준값. 선은 여기 적지 않고 `lineOf` 가 이 값에서 셈한다.
 *
 * 값을 바꾸는 때는 둘이다.
 *   올릴 때  늘어난 까닭이 있는 변경이면 그 PR 에서 새로 잰 값으로 바꾸고, 까닭을 PR 본문에 적는다
 *   내릴 때  남는 몫보다 크게 줄였으면 같은 PR 에서 새로 잰 값으로 바꾼다. 안 내리면 줄인 만큼 다시 늘어도 모른다
 * 단위는 바이트다. JS 와 CSS 는 gzip 9, 설치 크기는 압축을 푼 크기다.
 */

/** JS 진입점: `package.json` `exports` 의 이름. 0.2.0 을 잰 값이다. */
export const JS_BASELINE = new Map([
  [".", 128_528],
  ["./rhf", 114_880],
  ["./next", 1_917],
  ["./button", 2_630],
  ["./field", 3_296],
  ["./textfield", 3_244],
  ["./textarea", 2_603],
  ["./checkbox", 1_859],
  ["./radio", 1_712],
  ["./switch", 1_463],
  ["./popup", 53_418],
  ["./toast", 46_451],
  ["./tooltip", 45_484],
  ["./accordion", 45_925],
  ["./select", 80_918],
  ["./datepicker", 76_689],
  ["./icon", 1_617],
]);

/**
 * CSS: `styles/` 바로 아래 파일. 0.2.0 을 잰 값이고, `index` `tokens` `typography` 셋만 새 색, 치수, 글자 이름이
 * 들어온 뒤(fb3a514)의 값이다. 그 셋은 `gzip -9` 명령으로 재서 이 검사의 값과 몇십 B 다르다. 옛 이름을 지우면
 * 모두 다시 잰다.
 */
export const CSS_BASELINE = new Map([
  ["index.css", 16_533],
  ["tokens.css", 5_375],
  ["typography.css", 1_310],
  ["popup.css", 3_180],
  ["datepicker.css", 2_652],
  ["select.css", 2_088],
  ["checkbox.css", 2_066],
  ["button.css", 1_885],
  ["radio.css", 1_744],
  ["switch.css", 1_740],
  ["textfield.css", 1_567],
  ["accordion.css", 1_338],
  ["textarea.css", 1_276],
  ["field.css", 1_243],
  ["toast.css", 1_099],
  ["tooltip.css", 734],
  ["icon.css", 290],
  ["preflight.css", 211],
  ["utilities.css", 176],
]);

/** 선 없이 값만 보이는 CSS 와 그 까닭. 여기에도 위 표에도 없는 파일은 실패한다. */
export const CSS_RECORD_ONLY = new Map([
  [
    "font-pretendard.css",
    "글꼴 이름만 바꾸는 파일이라 아직 선을 정하지 않았다",
  ],
]);

/** 설치 크기: `npm pack` 의 `unpackedSize`. 0.2.0 의 값이다. 의존 패키지는 세지 않는다. */
export const INSTALL_BASELINE = 2_424_038;
