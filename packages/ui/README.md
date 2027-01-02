# @nui-kit/react

Next.js 와 React 를 위한 UI 컴포넌트 라이브러리.
모든 컴포넌트는 클라이언트 컴포넌트(`"use client"`)로 배포된다 — App Router 가 이 지시어로
서버/클라이언트 경계를 만들고, Pages Router 와 순수 React 번들러는 무시한다.

| 환경 | 상태 |
| --- | --- |
| Next.js App Router | 문서 사이트와 검사 스크립트가 여기서 돈다 |
| Next.js Pages Router | Next 14, 15, 16 에서 `ButtonLink` 의 빌드와 링크 주소를 검사한다. 전역 CSS 는 `_app` 에서 불러온다 |
| 순수 React (Vite 등) | 배럴과 컴포넌트 서브패스는 `next` 없이 설치·타입체크된다. `ButtonLink` 만 Next 전용이라 `/next` 서브패스에 있다 |

## 설치

```bash
npm install @nui-kit/react lucide-react
```

아이콘은 `lucide-react` 를 씁니다. 소비자 프로젝트와 **같은 한 벌을 나눠 쓰므로**
직접 설치합니다 — 그래야 `<Icon icon={Star} />` 로 넘긴 아이콘과 라이브러리 안의
아이콘이 한 세트가 됩니다.

`react-hook-form` 은 RHF 래퍼(`/rhf`)를 사용할 때만, `next` 는 `ButtonLink`(`/next`)를
사용할 때만, `pretendard` 는 [글꼴](#글꼴-선택) 파일을 불러올 때만 필요합니다. 셋 다 optional peer 입니다.

```jsonc
"peerDependencies": {
  "react": "^18 || ^19",
  "react-dom": "^18 || ^19",
  "lucide-react": "^1.39.0",
  "next": ">=14",                // optional — /next 사용 시에만
  "react-hook-form": ">=7.50.0", // optional — /rhf 사용 시에만
  "pretendard": "^1.3.6"         // optional — styles/font-pretendard.css 사용 시에만
}
```

## 스타일 불러오기

### 전체

```ts
import "@nui-kit/react/styles/index.css";
```

### 온디맨드

```ts
import "@nui-kit/react/styles/tokens.css"; // 1회 필수
import "@nui-kit/react/styles/button.css";
import "@nui-kit/react/styles/typography.css"; // 글자 클래스를 쓸 때
```

### reset (선택)

기본 배포 CSS 에는 reset 이 **포함되어 있지 않습니다.** 필요할 때만 명시적으로:

```ts
import "@nui-kit/react/styles/preflight.css";
```

### 글꼴 (선택)

킷은 글꼴 파일을 싣지 않고, 컴포넌트는 페이지의 글꼴을 그대로 따릅니다. Pretendard 를 쓰려면 공식 패키지를
설치하고 CSS 한 장을 더 불러옵니다.

```bash
npm install pretendard
```

```ts
import "@nui-kit/react/styles/index.css";
import "@nui-kit/react/styles/font-pretendard.css";
```

프로젝트 CSS 에서 `body` 에도 같은 글꼴을 겁니다. `preflight.css` 를 불러오면 이 줄은 필요 없습니다.
다만 프로젝트 CSS 가 이미 `body` 글꼴을 정했으면 그 값이 이기므로, 그 줄을 아래처럼 바꿉니다.

```css
body {
  font-family: var(--nui-font-family-base);
}
```

- `body` 에 걸지 않으면 버튼과 입력 칸처럼 글꼴을 직접 거는 자리만 Pretendard 가 됩니다. 라벨, 에러 문구, 툴팁은
  `body` 글꼴을 따르므로 한 화면에 두 글꼴이 섞입니다.
- 번들러가 `pretendard` 패키지를 찾아 넣습니다. 설치하지 않으면 빌드가 멈추고, 번들러 없이 `<link>` 로 걸면
  글꼴을 찾지 못합니다.
- 프로젝트 `package.json` 이 `pretendard` 를 1.3.6 보다 낮은 버전에 묶어 두었으면(예: `"1.3.5"`, `"~1.2.1"`), 이 파일을
  쓰지 않아도 킷을 설치할 때 npm 이 `ERESOLVE` 로 멈춥니다. `npm install pretendard@1` 로 먼저 올립니다.
- 이 파일은 자간을 바꾸지 않습니다. [글자 클래스](#글자-클래스)의 글자가 붙어 보이면 `:root` 에서 `--nui-letter-spacing-1` 부터
  `--nui-letter-spacing-7` 까지를 `0` 으로 둡니다.

## 소비자 프로젝트에 영향을 주지 않는 이유

| 장치 | 내용 |
| --- | --- |
| 네임스페이스 | 모든 클래스와 container 이름이 `nui-` 프리픽스 (`.nui-button`) |
| Cascade Layers | 모든 CSS 가 `@layer nui.*` 안에 있어, 여러분의 unlayered CSS 가 **항상 우선** |
| reset 분리 | 전역 태그 셀렉터는 opt-in `preflight.css` 에만 존재 |
| 서드파티 격리 | 내부 사용 라이브러리 스타일도 `.nui-*` 스코프 안에서만 오버라이드 |

## 커스터마이징

**`!important` 는 필요 없습니다.** 이 라이브러리의 CSS 는 전부 `@layer nui.*` 안에
있고, 여러분이 그냥 쓴 CSS 는 레이어 밖입니다. Cascade 는 상세도보다 레이어를 **먼저**
보므로, 레이어 밖 규칙이 상세도와 무관하게 항상 이깁니다.

```css
/* 이것으로 충분합니다 */
.my-button {
  border-radius: 0;
}
```

오히려 `!important` 를 붙이면 자기 규칙끼리 부딪힙니다 —
`.my-button { border-radius: 0 !important }` 를 쓰면 `.my-button:hover` 의 값이 안 먹습니다.

### 색은 CSS 변수로 열지 않습니다

**색 변수는 공개 API 가 아닙니다.** 컴포넌트별(`--nui-button-bg`)이든
역할별(`--nui-action-primary`)이든 덮어쓰기를 권하지 않습니다.

배경과 글자는 짝이기 때문입니다. 배경만 바꾸면 글자색은 우리 값이 그대로 남아
대비가 깨지는데, **그 사실이 화면에 드러나지 않습니다.** 저시력 사용자에게만 영향을
줍니다.

색을 바꾸는 길은 **브랜드 색 하나**입니다. 프리셋에서 고르거나 `npx nui-theme --accent` 로
만듭니다. 킷 컴포넌트 하나의 색만 따로 바꾸는 API 는 없습니다.

차트나 태그처럼 킷이 주지 않는 색만 프로젝트가 정해 `className` 으로 칠합니다. 킷 컴포넌트
안에는 쓰지 않습니다. 글자는 바탕과 4.5:1, 아이콘이나 테두리 같은 UI 요소는 3:1 이상이
되는 색을 고릅니다.

```css
/* 킷에 없는 태그. 배경과 글자를 한자리에서 정합니다 */
.my-tag {
  background: #ede9fe;
  color: #5b21b6;
}
```

**브랜드 색은 프리셋에서 고릅니다.** 185색 중 하나를 고르면 버튼·입력창·선택
컨트롤·회색까지 **대비를 유지한 채** 함께 바뀝니다. 185색이 전부 패키지에 들어 있어
번호의 CSS 를 한 줄 더 불러오면 됩니다.

```tsx
// app/layout.tsx
import "@nui-kit/react/styles/index.css";
import "@nui-kit/react/styles/themes/preset-42.css";
```

미리보기와 번호는 문서 사이트의 「브랜드 색 고르기」에 있습니다. 다크는 OS 설정을
자동으로 따르고, `<html data-theme="dark">` 또는 `"light"` 로 강제할 수 있습니다.

**목록에 없는 색은 명령으로 만듭니다.** 설치돼 있으면 바로 됩니다. `./nui-theme.css` 가
생기고 루트 `layout` 에 import 한 줄이 들어갑니다. 다시 실행하면 덮어씁니다.

```bash
npx nui-theme --accent "#b1002a"     # 목록에 없는 색
npx nui-theme --preset 42            # 프리셋도 같은 명령. 패키지에 든 파일을 복사합니다
```

```tsx
// app/layout.tsx — 명령이 넣는 줄. --no-apply 를 주면 직접 넣습니다
import "@nui-kit/react/styles/index.css";
import "../nui-theme.css";
```

고른 색은 색조의 원천이고 9단계는 그 색조로 만든 채움입니다. 페이지 배경과 구분되는 한
고른 색이 9단계에 그대로 앉고, 배경에 녹는 색이면 같은 색조의 가장 가까운 채움이 대신 앉습니다.
명령이 그 사실을 전후 값과 함께 찍습니다. 프리셋을 고를 때 쓴 기준(회색 제외 · 채움 위 글자 ·
본문 글자 대비)에 못 미치는 색은 받지 않고, 이유를 찍은 뒤 아무것도 바꾸지 않습니다.

### 치수·모양·선 두께는 컴포넌트별로 엽니다

바꾸면 결과가 바로 보이고 짝이 없는 값들입니다. 이름은
`--nui-{컴포넌트}--{옵션?}-{요소?}-{속성}` 규칙을 따릅니다. 컴포넌트 이름 뒤에 대시가 두 개입니다.

```css
:root {
  --nui-button--large-height: 3.75rem; /* 버튼 · large 옵션 · 높이 */
  --nui-button--medium-radius: 0; /* 버튼 · medium 옵션 · 둥글기 (large · small 은 따로) */
  --nui-button--border-width: 2px;
}
```

| 컴포넌트 | 공개 변수 |
| --- | --- |
| Button · ButtonLink | `-large-height` `-medium-height` `-small-height` · `-large-padding-x` `-medium-padding-x` `-small-padding-x` · `-large-radius` `-medium-radius` `-small-radius` · `-text-padding-x` `-text-padding-y` · `-min-width` · `-gap` · `-round-radius` · `-border-width` |
| IconButton | `--nui-icon-button--large-size` `-medium-size` `-small-size` · `-large-radius` `-medium-radius` `-small-radius` · `-round-radius` · `-border-width` |
| Textfield · Search · Password | `--nui-textfield--medium-height` `-large-height` · `-medium-radius` `-large-radius` · `-border-width` |
| Select · MultiSelect | `--nui-select--medium-height` `-large-height` · `-medium-radius` `-large-radius` · `-border-width` |
| ButtonGroup | `--nui-button-group--gap` |
| Popup | `-lg-width` `-md-width` `-sm-width` · `-radius` · `-border-width` |
| BottomSheet | `--nui-bottom-sheet--handle-width` `-handle-height` (손잡이 막대) |
| Textarea | `-min-height` · `-radius` · `-border-width` |
| Datepicker | `-dropdown-radius` · `-day-size` `-day-button-size` `-day-radius` · `-border-width` |
| Accordion | `-box-radius` · `-separated-radius` `-separated-gap` · `-border-width` |
| Field | `-gap` · `-grid-gap` · `-row-label-width` |
| Toast | `-width` · `-radius` |
| Tooltip | `-max-width` · `-radius` |
| Checkbox | `--nui-checkbox--size` · `--nui-checkbox--square-radius` · `--nui-checkbox--border-width` |
| Radio | `--nui-radio--size` · `--nui-radio--border-width` |
| Switch | `--nui-switch--width` `--nui-switch--height` · `--nui-switch--border-width` (**2px 까지**) |

`--nui-switch--border-width` 에는 상한이 있습니다. 썸과 트랙 사이 여백이 2px 뿐이라
3px 이상을 주면 썸이 한쪽으로 밀립니다. 더 두꺼운 테두리가 필요하면
`--nui-switch--height` 를 함께 키우세요.

크기 옵션이 있는 것은 옵션별로 이름이 나뉩니다. `--nui-button--medium-height` 하나만 두면
`:root` 에 값을 넣는 순간 large·medium·small 이 전부 같은 높이가 되어 크기 variant 가
죽기 때문입니다.

**옵션 이름은 prop 값 그대로입니다.** `size="large"` 면 `--large-`, `shape="round"` 면
`--round-` 입니다. 코드에서 읽은 낱말을 그대로 찾을 수 있습니다.

**컴포넌트가 다르면 변수 이름도 다릅니다.** `Button` 은 `--nui-button--`,
`IconButton` 은 `--nui-icon-button--`, `ButtonGroup` 은 `--nui-button-group--` 입니다.
`IconButton` 만 손볼 때 옆의 `Button` 이 따라 움직이지 않습니다.

> ⚠️ **`--nui-_` 로 시작하는 변수는 내부 배선입니다.** variant 가 갈아끼우는 수단이므로
> 덮어쓰면 variant 가 무력화됩니다. 공개 API 가 아니며 예고 없이 바뀔 수 있습니다.

## 컴포넌트

| 컴포넌트 | 서브패스 | 온디맨드 CSS |
| --- | --- | --- |
| `Button` · `IconButton` · `ButtonGroup`(`.Item`) | `/button` | `button.css` |
| `ButtonLink` — **Next.js 전용** (`next/link`) | `/next` | `button.css` |
| `Field`(`.Item` `.Grid` `.Header` `.Label` `.Message`) | `/field` | `field.css` |
| `Textfield` · `Search` · `Password` · `Message` | `/textfield` | `textfield.css` |
| `Textarea` | `/textarea` | `textarea.css` |
| `Checkbox` · `CheckboxGroup` | `/checkbox` | `checkbox.css` |
| `Radio` · `RadioGroup` | `/radio` | `radio.css` |
| `Switch` | `/switch` | `switch.css` |
| `Select` · `MultiSelect` | `/select` | `select.css` |
| `Datepicker` · `DateRangePicker` · `DateMultiplePicker` | `/datepicker` | `datepicker.css` |
| `Accordion`(`.Item` `.Head` `.Button` `.Panel`) | `/accordion` | `accordion.css` |
| `LayerPopup` · `BottomSheet` · `FullPopup` · `PopupHost` · `useAlert` · `useConfirm` | `/popup` | `popup.css` |
| `Toast` · `ToastHost` | `/toast` | `toast.css` |
| `Tooltip` | `/tooltip` | `tooltip.css` |
| `Icon` | `/icon` | `icon.css` |

**서브패스 이름과 CSS 이름은 항상 같습니다.** 온디맨드로 쓸 때 헷갈릴 일이 없습니다.

### 아이콘

아이콘은 [`lucide-react`](https://lucide.dev) 를 씁니다. **아이콘이 지나는 문은 `Icon` 하나**라
크기 · 색 상속 · 스크린리더 규칙이 어디서든 같습니다.

```tsx
import { Icon } from "@nui-kit/react";
import { Star } from "lucide-react";

<Icon icon={<Star />} size={20} />;
<Button icon={<Icon icon={<Star />} />}>즐겨찾기</Button>;
```

`title` 을 주면 스크린리더가 읽고, 없으면 장식으로 건너뜁니다. `size` 는 14 · 16 · 20 · 24 를
씁니다. 버튼이나 컨트롤 안에 넣을 때는 자리가 크기를 정하므로 `size` 를 주지 않아도 됩니다.

컴포넌트가 쓰는 열한 개(`DelIcon` · `CloseIcon` · `SearchIcon` · `ShowPwIcon` · `HidePwIcon` ·
`CalendarIcon` · `AttentionIcon` · `SuccessIcon` · `InfoIcon` · `WarningIcon` · `SpinnerIcon`)는
`/icon` 에서 가져옵니다.
이름이 자리를 말합니다.

직접 그린 SVG 는 `viewBox` 와 도형을 주면 같은 규칙을 따릅니다.

```tsx
<Icon viewBox="0 0 24 24" size={20} title="별점">
  <path d="…" fill="currentColor" />
</Icon>
```

팝업 계열(`useAlert()` · `useConfirm()` · `useLayerPopup()` · `useBottomSheet()` ·
`useFullPopup()`)과 `Toast`(`useToast()`)는 훅으로 엽니다. 그래서 Host 로 앱을 **반드시**
감쌉니다. 앱 루트에서 한 번만 합니다.

```tsx
// app/layout.tsx
import { PopupHost, ToastHost } from "@nui-kit/react";

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ko">
      <body>
        <PopupHost>
          <ToastHost>{children}</ToastHost>
        </PopupHost>
      </body>
    </html>
  );
}
```

두 Host 모두 `children` 을 **필수**로 받는 래퍼입니다. portal 컨테이너는 없으면
직접 만들므로 따로 심을 필요가 없습니다.

**Host 가 없으면 팝업·토스트가 그려지지 않습니다.** 개발 모드에서는 콘솔에 한 줄이 납니다.

`body` 에 `transform` · `filter` · `perspective` 를 두면 팝업이 화면이 아니라 `body` 를 기준으로
놓여, 긴 페이지에서는 화면 밖에 뜹니다. 이 스타일은 `body` 안의 `div` 에 두세요.

`Alert` · `Confirm` 은 훅에 넘기는 옵션이 곧 내용입니다 — 컴포넌트가 없습니다.
`LayerPopup` · `BottomSheet` · `FullPopup` 은 팝업을 **컴포넌트로 만들고** 훅에 등록합니다.
`PopupHost` 가 넣는 runtime 다섯(`id` · `open` · `isTopmost` · `onRequestClose` ·
`onCloseComplete`)을 셸에 그대로 펼칩니다. 열려 있는 동안 배경 스크롤은 잠기고 배경은
`inert` 가 됩니다. `PopupHost` 밖에서 셸을 직접 렌더하면 그려지지 않습니다.

```tsx
function SortSheet(runtime: BottomSheetComponentProps) {
  return (
    <BottomSheet {...runtime} shouldCloseOnDrag title="정렬">
      <Button variant="line" onClick={runtime.onRequestClose}>최신순</Button>
    </BottomSheet>
  );
}

const bottomSheet = useBottomSheet();
bottomSheet.open({ component: SortSheet });

const alert = useAlert();
alert.open({ title: "저장했어요.", confirmLabel: "닫기" });
```

`BottomSheet` 는 `shouldCloseOnDrag` 를 주면 위에 손잡이가 생기고, **위쪽 44px 띠**를 아래로
끌어 닫을 수 있습니다. 제목과 본문은 끄는 면이 아니라 글을 긁고 스크롤하는 데 지장이 없습니다.
기본은 꺼져 있습니다.

**끌어서 닫기를 켜면 닫기 버튼이 기본으로 사라집니다.** 손잡이가 닫는 자리라 × 가 중복이기
때문입니다. 둘을 함께 두려면 `hasCloseButton` 을 명시합니다. 손잡이 막대만 감추는
`hasDragHandle={false}` 도 있지만, 띠가 24px 로 줄고 끌 수 있다는 것을 알릴 길도 없어져
권하지 않습니다.

토스트는 **읽는 동안 사라지지 않습니다.** 마우스가 올라가 있거나, 포커스가 안에
있거나, 다른 탭에 가 있으면 시간이 멈추고 돌아오면 남은 시간부터 다시 갑니다.

```tsx
const toast = useToast();

toast.open({ message: "저장을 완료했어요.", tone: "success" });

// 되돌릴 수 있는 행동에는 액션 하나를 붙입니다. 누르면 실행하고 닫힙니다.
toast.open({
  message: "항목을 삭제했어요.",
  action: { label: "되돌리기", onClick: restore },
});

// 직접 닫게 하려면 닫기 버튼을 켭니다. 기본값은 꺼짐입니다.
toast.open({ message: "동기화하고 있어요.", duration: 0, closable: true });
```

`tone` 은 `"default"` · `"success"` · `"error"` 셋입니다. `success` 와 `error` 에는
아이콘이 함께 붙어 색만으로 구분하지 않습니다.

### react-hook-form 래퍼

`@nui-kit/react/rhf` 에서 가져옵니다. `control` 만 넘기면 값과 에러를
스스로 소유합니다.

`RHFTextfield` · `RHFSearch` · `RHFPassword` · `RHFTextarea` ·
`RHFCheckbox` · `RHFRadio` · `RHFSwitch` ·
`RHFSelect` · `RHFMultiSelect` ·
`RHFDatepicker` · `RHFDateRangePicker` · `RHFDateMultiplePicker`

```tsx
import { useForm } from "react-hook-form";
import { RHFTextfield } from "@nui-kit/react/rhf";

const { control } = useForm<{ name: string }>();

<RHFTextfield control={control} name="name" rules={{ required: "이름을 입력해 주세요." }} />;
```

값과 변경 콜백은 RHF 가 소유하므로 `value` · `onChange` · `name` · `onBlur` 는
받지 않습니다 (날짜 계열은 `selected` · `onSelectedChange`).

## 사용

```tsx
// 배럴
import { Button, Field, Textfield } from "@nui-kit/react";

// 컴포넌트별 서브패스 (트리셰이킹)
import { Button } from "@nui-kit/react/button";
import { Textfield } from "@nui-kit/react/textfield";

// react-hook-form 래퍼 (react-hook-form 설치 필요)
import { RHFTextfield } from "@nui-kit/react/rhf";
```

배럴로 가져오든 서브패스로 가져오든 **같은 React Context 를 공유**하므로
`Field` + `Textfield` 조합을 서로 다른 경로에서 import 해도 정상 동작합니다.

### Button 로딩

```tsx
<Button isLoading={isSaving} onClick={save}>저장</Button>
```

`isLoading` 이면 아이콘 자리에 스피너가 돌고 이 버튼을 거치는 클릭·Enter·Space 와 폼
제출이 막히며 `aria-busy="true"` 가 붙습니다. `form.requestSubmit()` 이나 핸들러 직접
호출은 막지 않으니 재진입 방지는 핸들러 쪽에서 합니다. 라벨은 그대로 보이고,
스크린리더에는 이름 뒤에 `loadingLabel`(기본 "처리 중")이 설명으로 읽힙니다.
**포커스가 그 버튼에 없어도 들립니다** — 문구가 화면 밖 공용 `role="status"` 영역에
놓이므로, 폼에서 Enter 로 제출해 포커스가 입력창에 있을 때도 로딩 시작이 읽힙니다.
다만 **완료는 알리지 않습니다.** 버튼은 결과가 성공인지 실패인지 모르기 때문에,
결과는 `Toast` 나 에러 메시지로 알립니다. `disabled` 와는 다릅니다 — 색이 바뀌지 않고
포커스가 남습니다. "조건이 맞으면 된다"가 disabled, "지금 처리 중"이 loading 입니다.
`ButtonLink` 는 받지 않습니다.

### 폼 입력의 자동 완성

**`autoComplete` 를 기본으로 끄지 않습니다.** 이름 · 이메일 · 전화 · 주소 · 생년월일처럼
개인정보를 받는 입력에는 용도를 지정하세요 — WCAG 1.3.5(Identify Input Purpose)와 KRDS
가 요구하는 것이고, 손 떨림 · 인지 장애 · 모바일 사용자에게는 실질적인 접근성 장치입니다.

```tsx
<Textfield autoComplete="name" />                 // 켠다 (권장)
<Search autoComplete="off" />                     // 검색어 이력이 싫으면 끈다
<Datepicker autoComplete="bday" />                // 생년월일
<Password autoComplete="current-password" />      // 비밀번호 관리자
```

### 선택 컨트롤의 중간 상태

하위 항목이 **일부만** 선택된 "전체 선택" 체크박스는 `indeterminate` 로 그립니다.
대시(−)로 보이고 스크린리더에는 `aria-checked="mixed"` 로 읽힙니다. `CheckboxGroup` 이
대신 계산해 주지는 않습니다 — 값은 소비자가 소유합니다.

```tsx
<Checkbox
  checked={checked.length === options.length}
  indeterminate={checked.length > 0 && checked.length < options.length}
  onChange={toggleAll}
/>
```

### 체크박스의 두 가지 모양

`shape` 이 상자를 그릴지 체크만 둘지 정합니다. 기본은 `square` 입니다.

```tsx
<Checkbox checked={agreed} onChange={toggle} />                  // square — 상자 안에 체크
<Checkbox shape="ghost" checked={agreed} onChange={toggle} />    // 체크만
```

`ghost` 는 필수 선택이 아니고 항목이 셋 이하인 자리에 씁니다. 상자가 없어 외곽선
대비 요건(3:1)을 만족하지 못하므로, 공공 서비스처럼 KRDS 준수가 요구되는 화면에서는
`square` 를 씁니다. 상자가 없으니 「일부」를 그릴 자리도 없어 `ghost` 에는
`indeterminate` 를 줄 수 없습니다 — 타입이 막습니다.

⚠️ **`CheckboxProps` 를 감쌀 때는 `Omit` 이 아니라 `DistributiveOmit` 을 씁니다.**
`shape` 으로 갈리는 유니온이라 평범한 `Omit` 은 갈래를 접습니다. 접히면 감싼 타입을 다시
`<Checkbox>` 에 넘길 수 없고, 막아 둔 `ghost` + `indeterminate` 조합이 통과합니다.

```tsx
import type { CheckboxProps, DistributiveOmit } from "@nui-kit/react";

type MyCheckboxProps = DistributiveOmit<CheckboxProps, "className">;   // ✅
// type MyCheckboxProps = Omit<CheckboxProps, "className">;            // ❌ 갈래가 접힌다
```

갈래가 없는 다른 컴포넌트의 props 에는 `Omit` 과 결과가 같으므로 아무 데나 써도 됩니다.

### 여러 줄 입력의 글자 수

`Textarea` 에 `maxLength` 를 주면 영역 아래 오른쪽에 카운터가 붙습니다. 제한이 곧
조건이라 켜고 끄는 별도 prop 은 없습니다. 세는 단위는 브라우저의 `maxlength` 와 같은
UTF-16 코드 단위여서 이모지는 2로 세집니다.

### 툴팁이 잘릴 때

말풍선은 트리거 옆에 붙으므로 `overflow: hidden` 인 조상에서 잘립니다. `hasPortal` 을
켜면 `body` 로 내보내고 스크롤 · 창 크기 변화를 따라갑니다 — 팝업 패널 안의 툴팁이
대표적인 자리입니다. 터치 기기에서는 탭으로 열고 닫습니다.

```tsx
<Tooltip content="설명" hasPortal>
  <IconButton aria-label="검색"><SearchIcon /></IconButton>
</Tooltip>
```

⚠️ 잘림만 없앱니다. 뷰포트 밖으로 밀리는 것은 그대로여서 화면 가장자리에서는
`placement` 를 골라야 합니다.

### ⚠️ Server Component 에서 쓸 때 — dot notation 불가

모든 컴포넌트는 `"use client"` 로 배포됩니다. Server Component 에서 이들을 import 하면
React 는 client reference 프록시로 치환하는데, **정적 프로퍼티(dot notation)는 `undefined`
가 됩니다.** 그래서 서브 컴포넌트를 named export 로도 함께 제공합니다.

```tsx
// ❌ Server Component — 런타임 에러 (Element type is invalid)
<Field.Label>이름</Field.Label>

// ✅ Server Component — named export 사용
import { Field, FieldLabel } from "@nui-kit/react";
<FieldLabel>이름</FieldLabel>

// ✅ Client Component ("use client") — dot notation 사용 가능
<Field.Label>이름</Field.Label>
```

| dot notation | named export |
| --- | --- |
| `Field.Item` | `FieldItem` |
| `Field.Grid` | `FieldGrid` |
| `Field.Header` | `FieldHeader` |
| `Field.Label` | `FieldLabel` |
| `Field.Message` | `FieldMessage` |
| `ButtonGroup.Item` | `ButtonGroupItem` |
| `Accordion.Item` | `AccordionItem` |
| `Accordion.Head` | `AccordionHead` |
| `Accordion.Button` | `AccordionButton` |
| `Accordion.Panel` | `AccordionPanel` |

### ButtonLink 는 Next.js 전용 — `@nui-kit/react/next`

`ButtonLink` 만 `next/link` 를 사용합니다. 그래서 배럴이 아니라 `/next` 서브패스로만
나가고, `next` 는 optional peer 입니다 — `/next` 를 가져오지 않으면 `next` 가 없어도
설치 · 타입체크 · 번들이 됩니다.

```tsx
import { ButtonLink } from "@nui-kit/react/next";

<ButtonLink href="/orders" color="primary">주문 내역</ButtonLink>
```

**0.2.0 을 Pages Router 에서 쓴다면** `next/link` 를 찾지 못한다는 오류로 빌드가 멈춥니다.
`next.config` 에 아래 한 줄을 적으면 됩니다. App Router 와 0.2.0 뒤의 버전에는 필요 없습니다.

```js
// next.config.mjs
export default { transpilePackages: ["@nui-kit/react"] };
```

Next 가 아닌 환경에서 버튼 모양의 링크가 필요하면 `getButtonClassName` 으로 자기 라우터의
Link 에 같은 클래스를 붙입니다.

```tsx
import { getButtonClassName } from "@nui-kit/react";

<Link to="/orders" className={getButtonClassName({ color: "primary" })}>주문 내역</Link>
```

### Select / MultiSelect 와 `react-select`

`Select` 와 `MultiSelect` 는 내부적으로 `react-select` 을 씁니다. `react-select` 은
**dependency 이므로 따로 설치할 필요가 없고**, 소비자 프로젝트가 같은 라이브러리를
쓰더라도 서로 간섭하지 않습니다 — 우리 스타일은 `nui-select__*` 클래스만 겨냥합니다.

값은 옵션 객체가 아니라 **원시값**으로 주고받습니다.

```tsx
import { Select, MultiSelect } from "@nui-kit/react";

const OPTIONS = [
  { label: "서울", value: "seoul" },
  { label: "부산", value: "busan" },
];

<Select options={OPTIONS} value={city} onChange={setCity} />;
<MultiSelect options={OPTIONS} value={cities} onChange={setCities} />;
```

**스타일을 더 손볼 때 알아둘 것.** `react-select` 은 emotion 으로 스타일을
주입하는데, 그 클래스는 CSS 레이어 밖에 있어 `@layer nui.components` 안의 규칙보다
항상 우선합니다. 그래서 이 컴포넌트는 `unstyled` 로 구동하면서 **충돌하는 속성만
emotion 쪽에서 걷어내** CSS 가 책임지게 합니다.

- 치수·모양은 위 커스터마이징 절의 CSS 변수로 조정합니다
  (`--nui-select--medium-height` / `--large-height` / `--medium-radius` / `--large-radius` /
  `--border-width`). 옵션 낱말은 `size` 값 그대로입니다. 색은 브랜드 색을 따릅니다
- `styles` prop 을 직접 넘기면 그 정리된 값 위에 얹히므로 의도대로 덧칠됩니다
- 다만 **메뉴 최대 높이는 CSS 가 아니라 `maxMenuHeight` prop** 으로 조정합니다.
  메뉴를 위로 뒤집을지 계산할 때 이 값으로 자른 높이를 쓰므로, CSS 로 덮으면
  실제 높이와 계산이 어긋납니다 (기본값 `480`)

**메뉴는 컨트롤 바로 아래 제자리에 뜹니다.** 스크롤하면 컨트롤과 함께 움직이고, 아래 공간이
모자라면 **위로 뒤집힙니다** — 화면 가장자리와 8px 를 띄우고, 위아래 모두 모자라면 넓은 쪽으로
열리며 높이는 줄지 않습니다. 페이지는 스크롤하지 않습니다. `Datepicker` 의 달력과 같은 규칙입니다.
`overflow: hidden` 인 조상(카드 · 팝업) 안에서는 잘리므로 그때 `hasPortal` 을 켭니다 —
`Datepicker` · `Tooltip` 과 같은 이름입니다.

`menuPlacement` 는 `react-select` 의 이름과 값 그대로지만 **뜻이 다릅니다** — 기본 `"auto"` 는
위치 모드와 상관없이 화면 기준으로 뒤집고, `"bottom"` · `"top"` 은 그 방향에 고정합니다.

```tsx
<Select options={OPTIONS} />                          // 제자리 — 기본. 아래가 모자라면 위로 뒤집힌다
<Select options={OPTIONS} menuPlacement="bottom" />   // 언제나 아래
<Select options={OPTIONS} hasPortal />                // body 로 나가 잘리지 않는다. 뒤집기는 같다
<Select options={OPTIONS} menuPosition="static" />    // 문서 흐름 안. 아래 내용을 밀어낸다
<Select options={OPTIONS} menuPortalTarget={modalEl} /> // 특정 요소로 내보낸다 — hasPortal 보다 우선
```

`hasPortal` 은 여러 컴포넌트에 걸친 이 라이브러리의 이름이고, **어느 요소로** 내보낼지는
`react-select` 의 `menuPortalTarget` 그대로입니다. `menuPosition` 도 `react-select` 의 prop
이름 그대로이고, 값 `"static"` 만 이 라이브러리가 더한 것입니다. **감싼 라이브러리에만 있는
prop 은 이름을 바꾸지 않습니다** —
`menuPlacement` · `maxMenuHeight` · `menuPortalTarget` · `filterOption` 모두 `react-select`
문서의 이름 그대로 넘깁니다.

**칩의 × 는 Tab 으로 닿는 버튼입니다.** 칩이 여럿이면 앞에서부터 하나씩 잡히고 그다음이
입력창입니다. <kbd>Enter</kbd>·<kbd>Space</kbd> 로 지우고, 지운 뒤 포커스는 이전 칩(없으면
입력창)으로 갑니다. 접근 이름은 기본 "서울 옵션 삭제" 이고 `removeButtonLabel` 로 바꿉니다 —
라벨을 끼워 넣는 자리가 언어마다 달라 문자열이 아니라 함수를 받습니다.

```tsx
<MultiSelect removeButtonLabel={(label) => `Remove ${label}`} />
```

**`value` 는 `options` 안에 존재하는 값이어야 합니다.** 옵션을 비동기로 불러오는
동안처럼 `options` 에 없는 값을 넣으면 선택이 표시되지 않고 placeholder 가 보입니다
(원시값 API 의 구조적 특성입니다).

**`components` 는 렌더 밖에서 선언하세요.** `react-select` 공식 권고이기도 합니다 —
매 렌더 새 컴포넌트 함수를 넘기면 내부 input 이 remount 되어 포커스와 입력 중이던
검색어가 사라집니다.

```tsx
// ❌ 렌더 안에서 컴포넌트를 새로 만든다
<Select components={{ Option: (props) => <CustomOption {...props} /> }} />

// ✅ 모듈 스코프에 한 번만 선언한다
const SELECT_COMPONENTS = { Option: CustomOption };
<Select components={SELECT_COMPONENTS} />
```

`styles` 는 컴포넌트가 아니라 함수 객체라 인라인으로 넘겨도 remount 되지 않습니다.

### Datepicker 계열과 `react-day-picker`

`Datepicker` · `DateRangePicker` · `DateMultiplePicker` 는 내부적으로
`react-day-picker` 를 씁니다. **dependency 이므로 따로 설치할 필요가 없고,
기본 CSS(`react-day-picker/style.css`)도 불러올 필요가 없습니다.**

```tsx
import { Datepicker, DateRangePicker } from "@nui-kit/react";

<Datepicker selected={date} onSelectedChange={setDate} />;
<DateRangePicker selected={range} onSelectedChange={setRange} />;
```

- **입력창에 날짜를 직접 칠 수 있습니다.** 형식은 `displayFormat`(기본 `yyyy.MM.dd`),
  기간은 `2026.09.01 - 2026.09.05` 처럼 앞뒤 공백을 둔 대시로 잇습니다.
  읽을 수 없는 글자나 절반만 친 기간은 입력창을 벗어나는 순간 **치기 전 값으로**
  되돌아갑니다. 달력으로 고를 수 없는 날짜(`disabled` · `startMonth`~`endMonth` 밖)는
  쳐서도 넣을 수 없습니다. 예전처럼 달력으로만 받으려면 `isTextInputBlocked` 를 줍니다
- `DateMultiplePicker` 는 달력으로만 고릅니다 — 여러 날짜를 한 칸에 쳐 넣는 구분자 규칙을 두지 않았습니다
- `DateRangePicker` 는 시작·종료가 모두 정해지기 전까지 `undefined` 를 넘깁니다
- `dayPickerProps` 로 `react-day-picker` 설정을 그대로 전달합니다

**클래스 이름이 겹치지 않는 이유.** 라이브러리의 `classNames` 를 통째로
`nui-daypicker__*` 로 갈아끼운 뒤 우리 CSS 로 그립니다. 소비자 프로젝트가 같은
라이브러리를 따로 쓰더라도 서로 간섭하지 않습니다. 달력 세부 스타일을 손보려면
`nui-daypicker__day` 처럼 우리 클래스를 대상으로 하면 됩니다.

블록이 둘입니다 — `nui-datepicker`(입력 필드와 캘린더 팝업),
`nui-daypicker`(달력 내부).

`DateRange` 같은 타입과 기본 포맷터는 배럴에서 함께 내보냅니다.

```tsx
import { DateRangePicker, type DateRange } from "@nui-kit/react";
```

**알려진 제약**
- 기간(`DateRangePicker`)은 최소 2일입니다 — 하루짜리 기간은 만들 수 없습니다
- 캘린더 팝업은 기본으로 portal 을 쓰지 않으므로 `overflow: hidden` 인 조상 안에서
  잘릴 수 있습니다 — `hasPortal` 로 내보냅니다
- 월 전환 애니메이션(`animate`)은 지원하지 않습니다
- 달력 컨트롤의 접근 이름은 한국어가 기본입니다. 다른 언어를 쓰려면
  `dayPickerProps.labels` 와 `calendarLabel` 을 함께 넘깁니다

## 글자 클래스

화면의 제목과 본문에 `DESIGN.md` 의 글자 스타일을 거는 클래스입니다. 크기, 행간, 굵기, 자간을 함께 정하고 글꼴과 색은
바꾸지 않습니다. `index.css` 에 들어 있고, 온디맨드로 쓰면 `tokens.css` 와 `typography.css` 를 불러옵니다.

```tsx
// app/layout.tsx
<body>
  <div className="nui-page">{children}</div>
</body>
```

```tsx
<h1 className="nui-typography-page-title">주문 내역</h1>
<p className="nui-typography-body">최근 3개월 주문입니다.</p>
```

| 클래스 | 크기 |
| --- | --- |
| `nui-typography-page-title` | 22px, 768 부터 32px |
| `nui-typography-section-title` | 18px, 768 부터 24px |
| `nui-typography-subsection-title` | 16px, 768 부터 20px |
| `nui-typography-body` | 16px |
| `nui-typography-body-sub` | 14px |
| `nui-typography-caption` | 13px |

여섯에 맞는 것이 없으면 크기와 굵기를 직접 고릅니다. 이름은 `nui-typography-<px>-<굵기>` 이고, 끝에 `-md` 를 붙이면 768
부터, `-lg` 를 붙이면 1328 부터만 적용됩니다.

```tsx
<h1 className="nui-typography-32-600 nui-typography-40-600-md nui-typography-48-600-lg">
```

- 크기는 12, 13, 14, 15, 16, 18, 20, 22, 24, 26, 28, 32, 36, 40, 48 이고 굵기는 400, 500, 600, 700 입니다. 32 부터는
  300 과 900 도 있습니다.
- **768 과 1328 은 창이 아니라 `nui-page` 의 폭입니다.** `nui-page` 가 없으면 넓은 화면에서도 제목이 모바일 크기이고,
  `-md` 와 `-lg` 클래스는 아무 일도 하지 않습니다.
- `nui-page` 는 `body` 가 아니라 그 안의 `div` 에 겁니다. `body` 에 걸면 `body { overflow: hidden }` 으로 스크롤을 막을 수
  없습니다.
- `nui-page` 는 폭만 재고 여백은 주지 않습니다. 좌우 여백은 그 안의 요소에 줍니다. `nui-page` 에 주면 여백을 뺀 폭으로
  재어 바뀌는 자리가 밀립니다. 폭이 내용에 따라 정해지는 자리(`flex: 1` 이 없는 가로 flex 자식)에 두면 폭이 0 이 됩니다.
- 이 클래스는 `@layer nui.utilities` 안에 있습니다. 프로젝트에 레이어 없이 쓴 `h1 { font-size: 40px }` 가 있으면 그 규칙이
  이깁니다. 클래스를 쓰려면 그 규칙을 지우거나 `nui` 보다 앞선 레이어에 넣으세요. 레이어는 뒤에 선언한 쪽이 이기므로, 예를
  들어 `base` 레이어에 넣었다면 킷 CSS 보다 먼저 `@layer base, nui;` 로 차례를 정합니다.
- 자간을 모두 0 으로 두려면 `:root` 에서 `--nui-letter-spacing-1` 부터 `--nui-letter-spacing-7` 까지를 `0` 으로 둡니다.

## 디자인 문서

패키지에는 디자인 시스템 문서 두 장이 함께 들어 있습니다. 설치하면 `node_modules/@nui-kit/react/DESIGN.md` 로
바로 열립니다.

| 파일 | 내용 |
| --- | --- |
| `DESIGN.md` | 머리 YAML 에 토큰 값, 본문에 컴포넌트와 화면을 만드는 규칙 |
| `DESIGN.color-values.md` | 기본 브랜드 색의 다크 값, 프리셋 185색 값의 설명 |

- 두 파일의 원본은 킷 저장소 루트에 있습니다. 설치된 파일은 그 버전의 사본이라, 고쳐도 다시 설치하면 원래대로
  돌아갑니다.
- 문서와 킷 코드가 아직 다른 곳은 `DESIGN.md` 의 Known Gaps 에 적혀 있습니다. CSS 변수는 설치된 킷의 CSS 에 있는
  이름만 쓰세요. 없는 이름을 쓰면 그 선언이 적용되지 않습니다.
- 머리 YAML 의 키 이름과 본문의 절 제목은 공개 API 가 아닙니다. 버전마다 바뀔 수 있습니다.
- `@google/design.md` 의 `export` 로 토큰을 뽑으면(0.5.0 에서 확인) `borders`, `sizes`, `elevation`, `focus`,
  `motion` 이 빠집니다. 앞의 넷은 그 형식에 없는 키이고, `motion` 은 형식이 정한 꼴과 다르게 적었기 때문입니다.
  이 값들은 `DESIGN.md` 머리에서 직접 읽으세요.
- 프로젝트에서 만든 새 패턴을 이 문서에 올리는 절차와 픽토그램 크기 토큰은 아직 없습니다.

## 버전 정책

지금은 0.x 입니다. 0.x 동안은 이렇게 올립니다.

- 0.y.z 의 z(patch) — 고친 것과 문서만. 화면 · 타입 · 공개 CSS 변수 · CLI 가 하는 일을 바꾸지 않습니다.
  `npm install` 이 적는 `^0.y.z` 는 patch 만 받으므로, patch 는 여러분 모르게 들어가도 안전해야 합니다.
- 0.y 의 y(minor) — 깨지는 변경(BREAKING)이 들어갈 수 있습니다. CHANGELOG 의 **BREAKING** 표기와 옮기는 방법을
  함께 적습니다. `^0.2.0` 은 0.3.0 을 받지 않으니, 올릴 때는 CHANGELOG 를 읽고 직접 올려 주세요.
- 공개 CSS 변수의 이름을 바꾸면 옛 이름은 **다음 minor 까지** 그대로 동작합니다.
- 글자 클래스 `nui-typography-*` 와 `nui-page` 도 이름을 바꾸면 옛 이름을 **다음 minor 까지** 남깁니다.
- px 과 굵기가 든 글자 클래스는 그 크기와 굵기를 바꾸지 않습니다. `nui-typography-16-600` 은 언제나 16px, 600 입니다.
  행간과 자간, 그리고 `nui-typography-page-title` 처럼 쓰임으로 부르는 여섯의 값은 minor 에서 바뀔 수 있습니다.
- 공개 API 는 이것뿐입니다 — `exports` 에 적힌 경로 · 그 타입 · 공개 CSS 변수(문서 사이트 「커스터마이징」의
  전체 목록) · 글자 클래스 `nui-typography-*` 와 `nui-page` · `nui-theme` 명령과 옵션 · 그 명령이 만드는 `nui-theme.css` 의 형식. `--nui-_*` 내부 변수는
  공개 API 가 아니며 예고 없이 바뀝니다. 그 밖의 `nui-` 클래스 이름을 바꿀 때는 CHANGELOG 에 **BREAKING** 으로 적습니다.
- `nui-theme` 의 종료 코드는 성공이 `0`, 실패는 0 이 아닌 값이고 실패 꼴마다 값이 하나입니다. `1` 은 이 입력으로는
  만들 수 없다는 뜻입니다(명령 줄이 틀림, 없는 프리셋 번호, 기준에 못 미치는 색). `2` 는 파일을 읽거나 쓰지 못했다는
  뜻입니다(`--out` 폴더가 없거나 쓸 수 없음, layout 을 고칠 수 없음, 설치가 깨짐). 실패하면 아무 파일도 바꾸지
  않습니다. 실패 꼴이 늘면 새 값을 더하고, 있는 값의 뜻은 바꾸지 않습니다.
- 결과(만든 파일, 넣은 import, `--no-apply` 로 받은 넣을 줄)는 stdout 에, 오류와 경고는 stderr 에 씁니다.
  기계가 읽는 출력은 공개 API 입니다. 지금은 종료 코드와 만든 파일이 그것이고, stdout 의 문장은 사람이 읽으라고
  쓴 것이라 바뀔 수 있으니 스크립트에서 읽지 마세요. 옵션이나 기계가 읽는 출력을 빼거나 뜻을 바꿀 때는 한 판
  앞서 명령이 stderr 에 경고를 찍고, 그다음 판에서 뺍니다.
- 컴포넌트마다 버전을 따로 두지 않습니다. 킷 전체가 버전 하나입니다.
- 1.0 부터는 semver 를 그대로 따릅니다 — 깨지는 변경은 major 에서만.

## 라이선스

MIT
