# nui-kit DESIGN.color-values.md

이 파일은 같은 폴더 `DESIGN.md` 의 짝이고, 색 생성기가 미리 뽑은 값만 다룬다. 기본 브랜드 색의 다크 값(Dark Values)을 싣고, 프리셋 185 색마다 뽑은 값(Preset Values)은 설명만 싣는다. 원칙과 값은 `DESIGN.md` 가 정본이고, 둘이 다르면 `DESIGN.md` 가 맞다. 킷의 기본 색은 회색 옅은 면 다섯(`bg.neutral-soft` 와 그 hover, pressed, `bg.disabled`, `bg.subtle`), 브랜드 연한 면 넷(`bg.brand-soft` 와 그 hover, pressed, `bg.selected`), 반전 면 위 버튼 둘(`bg.hover-on-inverse`, `bg.pressed-on-inverse`)을 빼고 이 파일과 같다. 프리셋 185 색과 `npx nui-theme` 로 만든 색은 아직 옛 생성기 값이다(`DESIGN.md` Known Gaps).

## Dark Values

다크 테마에서 쓰임 이름이 가리키는 값이다. 이름과 관계는 라이트와 같다(`DESIGN.md` 머리 `colors`). 상태 색(`status`) 값은 고정이라 브랜드 색을 바꿔도 그대로다. 브랜드, 보조, 회색 값은 기본 브랜드 색 #6A5C7B 로 뽑았고, 브랜드 색을 바꾸면 생성기가 다시 뽑는다.

| 이름 | 다크 값 | 이름 | 다크 값 |
| --- | --- | --- | --- |
| `bg.brand` | 브랜드 9 #6a5c7b | `text.default` | 회색 12 #eeeeef |
| `bg.brand-hover` | 브랜드 10 #7d718c | `text.muted` | 회색 11 #b5b3b8 |
| `bg.brand-soft` | 브랜드 투명 3 #b181f616 | `text.disabled` | 회색 9 #706d73 |
| `text.on-brand` | #ffffff | `status.danger.text` | 위험 11 #ffab98 |
| `bg.secondary` | 보조 9 #a39bae | `text.on-inverse` | 회색 1 #111112 |
| `text.on-secondary` | #000000 | `layer.basement` | 회색 1 #111112 |
| `bg.neutral` | 회색 12 #eeeeef | `layer.default` | 회색 2 #1a191a |
| `text.on-neutral` | 회색 1 #111112 | `layer.floating` | 회색 3 #232224 |
| `bg.neutral-soft` | 회색 투명 3 #f7eaf714 | `layer.inverse` | 회색 12 #eeeeef |
| `status.danger.solid` | 위험 9 #de3412 | `layer.overlay` | #00000080 (라이트와 같음) |
| `status.danger.solid-hover` | #e65941 | `bg.disabled` | 회색 투명 3 #f7eaf714 |
| `status.danger.on-solid` | #000000 | `bg.hover` | 회색 투명 3 #f7eaf714 |
| `line.strong` | 회색 9 #706d73 | `line.default` | 회색 6 #3b3a3d |
| `bg.track` | 회색 9 #706d73 | `line.subtle` | 회색 투명 3 #f7eaf714 |
| `status.danger.line` | 위험 9 #de3412 | `line.floating` | 회색 투명 4 #f5ecff1c |
| `line.focus` | 브랜드 11 #bfafd2 | `line.focus-on-inverse` | 브랜드 7 #574c65 (`text.brand-on-inverse` 와 같은 번호) |
| `status.danger.soft` | 위험 3 #4e1406 | `status.warning.text` | 경고 11 #ffdfb0 |
| `status.warning.soft` | 경고 3 #483000 | `status.success.text` | 성공 11 #6ddbb9 |
| `status.success.soft` | 성공 3 #083227 | `status.info.text` | 정보 11 #a4c8ff |
| `status.info.soft` | 정보 3 #0f2956 | `bg.neutral-pressed` | 회색 12에 검정 20% #b1b1b1 |
| `bg.neutral-faint` | 회색 투명 3 #f7eaf714 (`bg.hover` 와 같은 값, 역할이 달라 따로) | `status.danger.solid-pressed` | hover 에 흰색 20% #ef7e69 |
| `status.danger.soft-hover` | 위험 4 #6e1200 | `status.danger.soft-pressed` | 위험 5 #871c05 |
| `status.danger.text-strong` | 위험 12 #ffdbd3 | `status.danger.text-on-inverse` | 위험 7 #b52911 |
| `status.success.text-on-inverse` | 성공 7 #0a765b | `bg.neutral-hover` | 회색 12에 검정 10% #cfcfd0 |
| `bg.hover-on-inverse` | `color.black.a8` #00000014 | `bg.pressed-on-inverse` | `color.black.a12` #0000001f |
| `bg.brand-pressed` | hover 에 검정 20% #5b5267 | `bg.brand-soft-hover` | 브랜드 투명 4 #c295fa29 |
| `bg.brand-soft-pressed` | 브랜드 투명 5 #cca6fe38 | `bg.secondary-hover` | 보조 10 #afa8b9 |
| `bg.secondary-pressed` | hover 에 흰색 20% #bfb9c7 | `bg.secondary-soft` | 보조 3 #312e35 |
| `bg.secondary-soft-hover` | 보조 4 #47434d | `bg.secondary-soft-pressed` | 보조 5 #5c5763 |
| `bg.neutral-soft-hover` | 회색 투명 4 #f5ecff1c | `bg.neutral-soft-pressed` | 회색 투명 5 #fbedfc24 |
| `bg.neutral-subtle` | 회색 투명 4 #f5ecff1c | `bg.pressed` | 회색 투명 4 #f5ecff1c |
| `bg.subtle` | 회색 투명 3 #f7eaf714 | `bg.handle` | 회색 8 #625f65 |
| `text.placeholder` | 회색 11 #b5b3b8 | `text.brand` | 브랜드 11 #bfafd2 |
| `text.brand-strong` | 브랜드 12 #e5d8f6 | `text.secondary` | 보조 11 #d8cfe3 |
| `text.secondary-strong` | 보조 12 #efe8f9 | `text.on-accent` | #ffffff (`text.on-brand` 와 같은 색) |
| `text.brand-on-inverse` | 브랜드 7 #574c65 | `text.link` | 브랜드 11 #bfafd2 |
| `text.icon` | 회색 10 #7d7a80 | `text.icon-strong` | 회색 12 #eeeeef |
| `text.icon-disabled` | 회색 9 #706d73 | `text.icon-brand` | 브랜드 9 #6a5c7b |
| `line.strong-hover` | 회색 10 #7d7a80 | `line.strong-pressed` | 회색 11 #b5b3b8 |
| `line.section` | 회색 투명 5 #fbedfc24 | `bg.field` | 회색 2 #1a191a |
| `bg.field-readonly` | 회색 1 #111112 | `bg.thumb` | 회색 1 #111112 |
| `bg.selected` | 브랜드 투명 3 #b181f616 | `line.selected` | 브랜드 11 #bfafd2 |

- `line.focus` 는 라이트와 단 번호가 다르다. 기본 브랜드 색은 다크에서만 9번이 놓인 면 위 3:1 아래라 11번을 쓴다. 밝은 브랜드 색은 라이트에서도 11번을 쓴다(`DESIGN.md` [Colors 10번]). `status.danger.line` 은 다크에서도 9번이 기본 면 위 3.84:1, 떠 있는 면 위 3.47:1 이라 라이트와 같은 9번이다
- 상태 색 넷은 고정이고, 브랜드 색을 바꿔도 그대로다. `DESIGN.md` Colors Customizing 「상태 색 넷은 고정이고」 문장의 입력 색(위험 #DE3412, 경고 #FFB114 는 KRDS, 성공 #079171, 정보 #217CF9)에 생성기 규칙을 적용해 만든 다크 값이다. 다크 11번 넷은 연한 바탕(3번) 위 8.08:1 이상이라 [Colors 7번] 으로 고친 것이 없다(고친 것은 라이트 11번 경고 하나). 다크 위험 9번 위 글자는 검정이다(브랜드 9번 위 글자와 같은 셈: 흰색과 검정 가운데 9번과 10번 둘 다에서 4.5:1 인 쪽이고, 흰색은 10번 #e65941 위 4.5:1 아래).
- `bg.selected` 의 다크 값은 라이트와 같은 단(브랜드 투명 3)이다. 브랜드 투명 3, 4, 5번은 다크 본문 면(회색 2번) 위에서 브랜드 3, 4, 5번과 같은 색이고, 팝업 면(회색 3번) 위에서는 면과의 대비가 1.14:1 이다(불투명한 3번은 1.02:1). `line.selected` 는 브랜드 9번이 기본이고, 놓인 면과의 대비가 3:1 아래면 브랜드 11번이다(`DESIGN.md` [Colors 10번]). 기본 브랜드 색에서는 9번이 페이지 위 2.86:1 이라 브랜드 11 #bfafd2 다
- `bg.field`, `bg.field-readonly`, `bg.thumb` 은 라이트와 가리키는 색이 다르다. 입력 칸은 본문 면(`layer.default`)과, 읽기만 하는 입력 칸은 낮은 면(`layer.basement`)과 같은 색이라는 라이트의 관계를 다크에서도 지켜, 라이트의 회색 1, 2번이 다크에서는 2, 1번이 된다. 스위치 손잡이는 회색 1번이고 켠 트랙(`bg.neutral`) 위 16.27:1, 끈 트랙(`bg.track`) 위 3.7:1 이다. 라이트와 같은 흰색이면 켠 트랙 위 1.15:1 이라 손잡이가 보이지 않는다
- `bg.neutral-hover`, `bg.neutral-pressed`, `bg.hover-on-inverse`, `bg.pressed-on-inverse` 는 라이트와 섞거나 얹는 색이 다르다. 다크에서는 검정 채움 버튼과 반전 면이 밝은 회색 12번이라, 흰색 대신 라이트의 흰색과 같은 양의 검정을 쓴다(`DESIGN.md` [Colors 9번]). 검정 채움 버튼은 기본 색과의 대비가 hover 1.34:1, 누름 1.85:1 이고 글자 대비는 12.12:1, 8.8:1 이다. 반전 면 위 버튼은 면과의 대비가 hover 1.19:1, 누름 1.32:1 이다
- 보조 색 1~12번 다크 값은 #121113 #1a191b #312e35 #47434d #5c5763 #706a77 #827c8b #948c9e #a39bae #afa8b9 #d8cfe3 #efe8f9 다

## Preset Values

프리셋은 미리 골라 둔 입력 색 185 개다. 생성기 규칙은 `DESIGN.md` Colors Customizing 의 넷이다. 지금 결정(hover 규칙, pressed 20%, 기본 색 #6A5C7B, 보조 색, 다크 5번 예외, 브랜드 11번 옮김, 두 테마 포커스 규칙, 반전 면 위 번호)으로 185 색을 다시 뽑은 값은 값 파일 하나에 있고, 그 파일은 이 저장소에 아직 없다. 아래에서 「파일」은 그 값 파일이다. 누름과 9번의 색 차이(ΔE) 하한 4(`DESIGN.md` [Colors 9번])와, 투명한 연한 면을 면 층 셋에 얹어 잰 셈(`DESIGN.md` Colors Customizing 2번, [Colors 10번])도 들어 있다. 하한 4 때문에 20% 보다 더 섞은 누름은 막지 않은 183 색 가운데 브랜드 라이트 68, 다크 21, 보조 다크 27 색이다. `DESIGN.md` [Colors 13번] 이 다시 재는 색 짝은 라이트 211, 다크 211 이다.

- 브랜드 투명 a3, a4, a5 는 본문 면(`layer.default`, 라이트 회색 1번, 다크 회색 2번) 위에서 브랜드 3, 4, 5번과 같아지는 값이다. 회색 투명 a3~a7 은 두 테마 모두 회색 1번 위에서 맞춘 값이다
- 실은 것: 색마다 라이트와 다크의 브랜드 1~12, 회색 1~12, 투명 단(브랜드 a3~a5, 회색 a3~a7), hover(`--nui-color-brand-hover`), pressed(`--nui-color-brand-active`), 9번 위 글자색, 포커스 단, 반전 면 위 브랜드 글자와 포커스 링의 단, 보조 S(9번)와 그 위 글자색, 보조 1~12번과 hover, pressed, 막힘 여부와 까닭. 칸 뜻은 파일 머리 `meta.fields` 에 있고, 기본 색 #6A5C7B 도 `default` 로 한 줄 싣는다
- 프리셋 185 색 가운데 검사에 막히는 색은 둘(108 Spring Lily, 161 Nyctophile Blue)이다. 막지 않은 183 색 가운데 hover 를 10번에서 옮긴 색은 32 이고, 나머지 151 색은 hover 가 10번과 같은 값이다
- 막지 않은 183 색과 기본 브랜드 색에서 위 짝 목록을 반올림하지 않고 다시 재면 기준에 못 미치는 짝이 없다
- 포커스 링(`line.focus`)과 선택된 카드의 테두리(`line.selected`)는 파일의 `focusStep` 번호를 함께 쓴다(`DESIGN.md` [Colors 10번]). 183 색 가운데 11번을 쓰는 색은 라이트 108, 다크 62 이고, 한 테마라도 11번인 색은 170 이다
- 브랜드 11번을 `DESIGN.md` Colors Customizing 2번의 둘째 예외로 옮긴 색은 183 색 가운데 라이트 112, 다크 7 이다(파일의 `text11Moved`). 기본 브랜드 색은 이미 넘어서 옮기지 않았다
- 브랜드 색 체크 표시(`text.on-accent`)는 파일의 `onBrand9` 를 쓴다. 183 색 가운데 127 색이 검정이다
- 반전 면 위 브랜드 글자(`text.brand-on-inverse`)와 포커스 링(`line.focus-on-inverse`)은 파일의 `inverseBrandStep` 번호를 함께 쓴다(`DESIGN.md` [Colors 10번]). 막지 않은 183 색에서 라이트는 모두 7번이고, 다크는 7번 75, 6번 20, 5번 88 색이다. 두 테마 모두 4.5:1 아래인 색은 없다(가장 낮은 값 라이트 5.58:1, 다크 4.50:1). 기본 브랜드 색은 두 테마 모두 7번이다
- 다크 5번을 `DESIGN.md` Colors Customizing 2번의 예외로 어둡게 옮긴 색은 막지 않은 183 색 가운데 브랜드 63, 보조 68 이다(파일의 `soft5Moved`). 옮긴 뒤 183 색 모두 다크 5번과, 투명 a5 를 면 층 셋에 얹은 면 위에서 `text.default` 가 4.5:1 을 넘는다(얹은 색을 정수로 반올림한 값과 하지 않은 값 둘 다). 투명 a5 와 반전 면 위 브랜드 글자 단은 옮긴 5번에서 뽑았다. 기본 브랜드 색은 이미 넘어서(투명 a5 를 얹은 면 8.56:1, 보조 5번 6.04:1) 옮기지 않았다
- 보조 1~12번은 보조 S 를 9번 입력 색으로 두고 `DESIGN.md` Colors Customizing 의 1, 2, 4번 규칙을 적용해 뽑는다(상태 색 넷과 같은 방법). `bg.secondary-hover` 는 10번에서 시작한 값, `bg.secondary-pressed` 는 hover 에 글자 반대 색 20% 를 섞은 값이고([Colors 9번]), 파일의 `secondary.hover`, `secondary.pressed` 가 이 값이다. 막지 않은 183 색 모두 두 테마에서 9번, hover, pressed 위 글자와 3번 위 11번 글자가 4.5:1 을 넘는다

값이 있는 다른 곳과 이 파일과 다른 곳은 아래다.

| 파일 | 실은 것 | 이 파일과 다른 곳 |
| --- | --- | --- |
| 킷 저장소 `packages/ui/presets.json` | 185 색 이름과 입력 hex | 단계 값이 없음(입력 hex 는 같음) |
| 킷 저장소 `packages/ui/styles/themes/preset-1.css` ~ `preset-185.css`(빌드하면 생긴다) | 185 색 테마 | 2026-09-02 옛 엔진 값, `brand-hover` 없음 |
