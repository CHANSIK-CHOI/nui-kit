---
# ── design.md 형식 키 (Google design.md, version alpha) ──
version: alpha
# 바로 위 version 은 Google 형식의 버전이다. nui-kit 디자인 시스템의 버전은 아래 두 줄이다. 킷의 npm 버전과도 다르다
design-system-version: 1
design-system-confirmed: "2026-12-28"
name: nui-kit
theme: light
description: "nui-kit은 컴포넌트 라이브러리이자, 컴포넌트와 페이지를 아우르는 프로젝트 전반의 디자인 시스템입니다. 브랜드 색 하나로 프로젝트의 아이덴티티를 입힐 수 있고, KRDS 접근성 기준을 준수합니다."
colors:
  # 기본 테마의 라이트 값. 상태 색(status) 값은 고정이라 브랜드 색을 바꿔도 그대로다. 브랜드, 보조, 회색 값은 기본 브랜드 색 #6A5C7B 를 생성기에 넣어 뽑았다. 색 토큰 나무: 갈래 bg(바탕), text(글자와 아이콘), line(테두리, 구분선, 포커스), layer(겹쳐 쌓이는 면), status(알림 뜻 넷). CSS 변수로는 점이 하이픈이 된다(colors.bg.brand → --nui-color-bg-brand). scale token 이름은 Colors 머리 문단(color.<팔레트>.<번호>, black 과 white 는 solid 와 a<불투명도 %>). 킷 CSS 에는 이 이름과 옛 이름(--nui-action-primary 꼴)이 함께 있고, 킷 컴포넌트는 고칠 때까지 옛 이름을 읽는다
  bg:
    brand: "#6a5c7b"              # 브랜드 채움 버튼
    brand-hover: "#5d516d"
    brand-pressed: "#433a4f"      # 브랜드 채움 버튼 누름. hover 에 검정 20% 섞음([Colors 9번])
    brand-soft: "#6a0fc60e"       # 연한 면, 브랜드 투명 3번. 본문 면 위에서 브랜드 3번과 같은 색이고, 다크 팝업 안에서도 보인다([Colors 9번])
    brand-soft-hover: "#5507af1a" # 브랜드 투명 4번
    brand-soft-pressed: "#41038d29" # 브랜드 투명 5번
    secondary: "#564f60"
    secondary-hover: "#4b4555"       # 보조 10번
    secondary-pressed: "#35313d"     # hover 에 검정 20% 섞음([Colors 9번])
    secondary-soft: "#f0eef4"        # 연한 면, 보조 3번
    secondary-soft-hover: "#e6e2eb"  # 보조 4번
    secondary-soft-pressed: "#d7d2de" # 보조 5번
    neutral: "#202022"            # 검정 채움 버튼, 켠 체크박스와 라디오와 스위치
    neutral-hover: "#333334"      # 회색 12번에 흰색 10% 섞음(oklab, [Colors 9번]). 다크는 검정 10%
    neutral-pressed: "#464648"    # 회색 12번에 흰색 20% 섞음(oklab, [Colors 9번]). 다크는 검정 20%
    neutral-soft: "#0f0f100e"     # 연한 면, 회색 투명 3번. 밑에 깔린 면에 겹쳐 다크 팝업 안에서도 보인다([Colors 9번])
    neutral-soft-hover: "#14140a16" # 회색 투명 4번
    neutral-soft-pressed: "#0606071d" # 회색 투명 5번
    neutral-subtle: "#14140a16"   # neutral-faint 보다 한 단 진한 옅은 면, 회색 투명 4번
    neutral-faint: "#0f0f100e"    # 가만히 있는 옅은 면, 회색 투명 3번(킷 surface-neutral-soft). hover 와 값이 같아도 역할이 달라 따로 둔다
    hover: "#0f0f100e"            # 테두리 버튼, 목록 행, 표 행에 마우스를 올렸을 때
    pressed: "#14140a16"          # hover 와 같은 자리를 눌렀을 때, 회색 투명 4번
    hover-on-inverse: "#ffffff14"   # 반전 면 위 버튼 hover, color.white.a8. 다크는 color.black.a8
    pressed-on-inverse: "#ffffff1f" # 반전 면 위 버튼 누름, color.white.a12. 다크는 color.black.a12
    disabled: "#0f0f100e"         # 쓸 수 없는 버튼과 입력 칸, 회색 투명 3번([Colors 9번])
    field: "#fcfcfd"              # 입력 칸, 셀렉트, 날짜 칸 바탕, 회색 1번
    field-readonly: "#f9f9f9"     # 읽기만 하는 입력 칸, 회색 2번
    subtle: "#0f0f100e"           # 여러 항목을 묶는 칸의 옅은 면, 회색 투명 3번([Colors 9번])
    track: "#8d8d8f"              # 꺼진 스위치의 트랙
    thumb: "#ffffff"              # 스위치 손잡이, color.white.solid
    handle: "#bbbbbc"             # 바텀 시트 손잡이, 회색 8번
    selected: "#6a0fc60e"         # 선택된 표 행, 카드, 목록 항목. 브랜드 투명 3번
  text:
    default: "#202022"
    muted: "#646465"
    placeholder: "#646465"        # 입력 칸 안내 글, 회색 11번. muted 와 값이 같아도 역할이 달라 따로 둔다
    disabled: "#8d8d8f"
    brand: "#564966"              # 브랜드 글 버튼(text) 글자, 브랜드 11번
    brand-strong: "#3a3442"       # 브랜드 글 버튼(text) 누름 글자, 브랜드 12번
    secondary: "#453e4f"          # 보조 글 버튼(text) 글자, 보조 11번
    secondary-strong: "#2e2b33"   # 보조 글 버튼(text) 누름 글자, 보조 12번
    on-brand: "#ffffff"
    on-secondary: "#ffffff"
    on-neutral: "#fcfcfd"
    on-inverse: "#ffffff"         # scale token color.white.solid
    on-accent: "#ffffff"          # 브랜드 색 체크 표시. text.on-brand 와 같은 색([Colors 10번])
    brand-on-inverse: "#b5a7c5"   # 반전 면 위 브랜드 글자(토스트 안 링크). 기본 색은 브랜드 7번, 다른 색은 생성기가 고른 번호([Colors 10번])
    icon: "#828284"               # 입력 칸 아이콘, 회색 10번
    icon-strong: "#202022"        # 닫기 버튼 아이콘, 회색 12번
    icon-disabled: "#8d8d8f"      # 쓸 수 없는 아이콘, 회색 9번
    icon-brand: "#6a5c7b"         # 픽토그램 포인트 색. 브랜드 9번이라 브랜드 색을 바꾸면 같이 바뀐다(Icons 픽토그램 문단). 뜻을 이 색으로만 그리지 않는다([Don't 10번])
    link: "#564966"               # 본문 안 링크, 브랜드 11번
  line:
    strong: "#8d8d8f"             # 입력 칸, 체크박스, 테두리 버튼의 테두리
    strong-hover: "#828284"       # 입력 칸, 체크박스, line 버튼 테두리 hover, 회색 10번
    strong-pressed: "#646465"     # line 버튼 테두리 누름, 회색 11번
    default: "#d8d8d9"            # 카드, 표 바깥, 여러 요소를 묶는 칸의 테두리
    section: "#0606071d"          # 구역 사이 선, 회색 투명 5번
    subtle: "#0f0f100e"           # 구분선, 표 행 사이
    floating: "#14140a16"         # 대화 상자, 셀렉트 목록, 날짜 고르기 창의 반투명 테두리
    focus: "#6a5c7b"              # 키보드 포커스 링, 포커스가 온 입력 칸. 대비가 3:1 아래면 브랜드 11번([Colors 10번])
    focus-on-inverse: "#b5a7c5"   # 반전 면 위 포커스 표시. text.brand-on-inverse 와 같은 번호([Colors 10번])
    selected: "#6a5c7b"           # 선택된 카드 테두리, 켠 브랜드 체크박스 테두리. 브랜드 9번. 대비가 3:1 아래면 브랜드 11번([Colors 10번])
  layer:
    basement: "#f9f9f9"           # 낮은 면. 부르는 이름이 「낮은 면」이다([Elevation 9번])
    default: "#fcfcfd"            # 본문 면, 카드 면
    floating: "#fcfcfd"           # 대화 상자, 셀렉트 목록, 날짜 고르기 창
    inverse: "#000000"            # 토스트, 툴팁. scale token color.black.solid
    overlay: "#00000080"          # 대화 상자 뒤의 딤. scale token color.black.a50(검은색 50%)
  status:
    # 상태 색 넷은 고정이고, 브랜드 색을 바꿔도 그대로다. 킷이 정해 둔 입력 색 하나씩에 생성기 규칙을 적용해 만든 값이다(Colors Customizing 「상태 색 넷은 고정이고」 문장). 입력 색: 위험 #DE3412, 경고 #FFB114(KRDS), 성공 #079171, 정보 #217CF9. 11번 글자(text)는 [Colors 7번] 을 맞춘 값. 이름은 색 토큰 나무 status 갈래 그대로
    danger:                       # 입력 색 #DE3412, KRDS d6bb184 krds_tokens.css 63행 light danger-50
      solid: "#de3412"            # 위험 9번
      solid-hover: "#c62b14"
      solid-pressed: "#921d0c"    # hover 에 검정 20% 섞음([Colors 9번])
      on-solid: "#ffffff"
      soft: "#fff0ec"             # 알림 면, 상태 색 3번
      soft-hover: "#ffe4de"       # 위험 4번
      soft-pressed: "#ffd5cb"     # 위험 5번
      text: "#b82100"             # 위험 11번
      text-strong: "#762b1d"      # 위험 12번, line 버튼 누름 글자
      text-on-inverse: "#ff9f89"  # 위험 7번, 반전 면 위 10.57:1
      line: "#de3412"             # 오류 입력 칸 테두리, 위험 9번, 기본 면 위 4.45:1
    warning:                      # 입력 색 #FFB114, KRDS d6bb184 krds_tokens.css 83행 light warning-30
      soft: "#fff4e5"
      text: "#986700"
    success:                      # 입력 색 #079171
      soft: "#ddfbf0"
      text: "#00765b"
      text-on-inverse: "#72d0b2"  # 성공 7번, 반전 면 위 11.38:1
    info:                         # 입력 색 #217CF9
      soft: "#eef4ff"
      text: "#0062d5"
  # 상태 색 scale token 1~12번, 라이트. 이름은 color.danger.1 꼴이고 화면과 컴포넌트는 위 status 이름만 쓴다([Colors 5번]). 값이 고정이라 여기 둔다. 브랜드, 보조, 회색 번호의 값은 브랜드 색마다 달라 프리셋 값 파일에 있다(이 저장소에는 아직 없다, `DESIGN.color-values.md` Preset Values)
  danger: {"1": "#fffcfc", "2": "#fff8f6", "3": "#fff0ec", "4": "#ffe4de", "5": "#ffd5cb", "6": "#ffbeb1", "7": "#ff9f89", "8": "#ff6b50", "9": "#de3412", "10": "#c62b14", "11": "#b82100", "12": "#762b1d"}
  warning: {"1": "#fffdfb", "2": "#fffaf2", "3": "#fff4e5", "4": "#ffedd4", "5": "#ffe4be", "6": "#ffdfb1", "7": "#ffd69a", "8": "#ffc877", "9": "#ffb114", "10": "#e49c0e", "11": "#986700", "12": "#664400"}
  success: {"1": "#f9fffc", "2": "#f2fcf9", "3": "#ddfbf0", "4": "#c7f7e6", "5": "#aeefd8", "6": "#95e3c6", "7": "#72d0b2", "8": "#30b993", "9": "#079171", "10": "#078062", "11": "#00765b", "12": "#1f5041"}
  info: {"1": "#fcfdff", "2": "#f7faff", "3": "#eef4ff", "4": "#e1edff", "5": "#d0e2ff", "6": "#b7d4ff", "7": "#98c0ff", "8": "#67a5ff", "9": "#217cf9", "10": "#116ede", "11": "#0062d5", "12": "#214982"}
typography:
  # semantic token: 공통 글자 스타일 여섯과, 여러 컴포넌트가 함께 쓰는 글자 역할 이름 여덟(Typography 두 겹 문단). 역할 이름은 표준 웹 요소 이름이고, 값이 같아도 역할이 다르면 따로 둔다. 한 컴포넌트만 쓰는 글자 이름과 값은 그 컴포넌트의 설계 글에 있다(Components 머리 문단). 공통 글자 스타일 여섯의 CSS 클래스는 아래 차례대로 `nui-typography-page-title`, `nui-typography-section-title`, `nui-typography-subsection-title`, `nui-typography-body`, `nui-typography-body-sub`, `nui-typography-caption` 이다. 역할 이름 여덟은 킷 안에서만 쓰고 클래스로 내지 않는다. 자간은 크기 구간 값([Typography 3번])
  pageTitle: {fontFamily: inherit, fontSize: 2rem, fontWeight: 600, lineHeight: 1.4, letterSpacing: -0.035em}
  sectionTitle: {fontFamily: inherit, fontSize: 1.5rem, fontWeight: 600, lineHeight: 1.4, letterSpacing: -0.03em}
  subsectionTitle: {fontFamily: inherit, fontSize: 1.25rem, fontWeight: 600, lineHeight: 1.5, letterSpacing: -0.025em}
  body: {fontFamily: inherit, fontSize: 1rem, fontWeight: 400, lineHeight: 1.5, letterSpacing: -0.025em}
  bodySub: {fontFamily: inherit, fontSize: 0.875rem, fontWeight: 400, lineHeight: 1.5, letterSpacing: -0.01em}
  caption: {fontFamily: inherit, fontSize: 0.8125rem, fontWeight: 400, lineHeight: 1.5, letterSpacing: -0.01em}
  # 여러 컴포넌트가 함께 쓰는 글자 역할 이름 여덟
  buttonLabel: {fontFamily: inherit, fontSize: 0.9375rem, fontWeight: 600, lineHeight: 1.5, letterSpacing: -0.025em}        # 버튼 라벨(medium)
  buttonLabelSmall: {fontFamily: inherit, fontSize: 0.8125rem, fontWeight: 600, lineHeight: 1.5, letterSpacing: -0.01em}    # 버튼 라벨 small
  buttonLabelLarge: {fontFamily: inherit, fontSize: 1rem, fontWeight: 600, lineHeight: 1.5, letterSpacing: -0.025em}       # 버튼 라벨 large
  inputText: {fontFamily: inherit, fontSize: 1rem, fontWeight: 400, lineHeight: 1.5, letterSpacing: -0.025em}              # 입력 칸 글자
  fieldLabel: {fontFamily: inherit, fontSize: 0.875rem, fontWeight: 400, lineHeight: 1.5, letterSpacing: -0.01em}          # 폼 라벨
  helperText: {fontFamily: inherit, fontSize: 0.8125rem, fontWeight: 400, lineHeight: 1.5, letterSpacing: -0.01em}         # 도움말
  errorMessage: {fontFamily: inherit, fontSize: 0.8125rem, fontWeight: 400, lineHeight: 1.5, letterSpacing: -0.01em}       # 오류 메시지
  choiceLabel: {fontFamily: inherit, fontSize: 1rem, fontWeight: 400, lineHeight: 1.5, letterSpacing: -0.025em}            # 체크박스, 라디오, 스위치 옆 라벨
rounded:
  radius-1: 2px
  radius-2: 4px
  radius-3: 6px
  radius-4: 8px
  radius-5: 10px
  radius-6: 12px
  radius-7: 14px
  radius-8: 16px
  radius-9: 20px
  radius-10: 24px
  full: 9999px
  # 위 radius-1~radius-10, full 은 scale token(프로젝트 화면이 고름). 아래는 한 줄에 나란히 놓이는 컴포넌트(버튼, 아이콘 버튼, 입력 칸, 셀렉트)의 모서리 semantic token 이고 이름이 곧 컴포넌트 이름 꼴 <컴포넌트>.<옵션?>.<요소?>.<속성>이다([Overview 5번], [Shapes]). 값은 scale token 하나를 바로 가리킨다. 값은 높이 40 에 6, 48 에 8, 56 에 10 이다. 그 밖의 컴포넌트 모서리 이름과 값은 그 컴포넌트의 설계 글에 있다(Components 머리 문단)
  button:
    small:
      radius: "{rounded.radius-3}"
    medium:
      radius: "{rounded.radius-4}"
    large:
      radius: "{rounded.radius-5}"
  textfield:
    medium:
      radius: "{rounded.radius-4}"
    large:
      radius: "{rounded.radius-5}"
  select:
    medium:
      radius: "{rounded.radius-4}"
    large:
      radius: "{rounded.radius-5}"
  icon-button:
    small:
      radius: "{rounded.radius-3}"        # 6
    medium:
      radius: "{rounded.radius-4}"        # 8
    large:
      radius: "{rounded.radius-5}"        # 10
spacing:
  space-1: 0.25rem
  space-2: 0.5rem
  space-3: 0.75rem
  space-4: 1rem
  space-5: 1.5rem
  space-6: 2rem
  space-7: 2.5rem
  space-8: 3rem
  space-9: 4rem
  space-10: 6rem
  # 위 space-1~space-10 은 scale token(프로젝트 화면이 고름). 킷 컴포넌트 안 간격 semantic token 의 이름과 값은 그 컴포넌트의 설계 글에 있다([Layout 3번], Components 머리 문단)
  # 페이지 값 (공개 변수 --nui-page-* 로 내보낼 값. 킷에 아직 없고 이름 글자도 정하지 않았다, Known Gaps). 기본값은 페이지 바깥 상자(상단 막대, nav, main 을 모두 담는 상자) 폭 768 미만(375 판) 값이고, -md 는 바깥 상자 폭 768 이상, -lg 는 바깥 상자 폭 1328 이상에서 같은 공개 변수를 덮어쓴다(바깥 상자에 건 container query 의 min-width, [Layout 1번], [Layout 2번]). 바깥 상자 폭은 화면 폭에서 스크롤바가 차지한 폭을 뺀 값이다(스크롤바가 내용 위에 겹치면 화면 폭과 같다). 화면 격자 꼴은 바깥 상자에 거는 이름 둘 `page-nav-inset`(기본, nav 를 내용 상자 앞 세 열에 둠)과 `page-nav-edge`(nav 를 창 왼끝에 붙임)이고 값 토큰이 아니다([Layout 14번]). 두 꼴이 아래 값을 함께 쓴다. 카드, 패널 안을 접는 폭은 여기 담지 않는다([Layout 19번])
  page-edge: "{spacing.space-4}"
  page-edge-md: 2.5rem
  page-max-width: 76rem
  page-nav-width: 17.5rem
  page-gutter: "{spacing.space-4}"
  page-gutter-md: "{spacing.space-5}"
  page-gutter-lg: "{spacing.space-6}"
  page-columns: 4
  page-columns-md: 8
  page-columns-lg: 12
# ── nui-kit 확장 키 (형식 밖, lint token-like-ignored 경고를 받아들임) ──
borders:
  width-1: 1px        # 킷 이름 border-width-1. 포커스 두께는 focus.width
  width-2: 2px        # 킷 이름 border-width-2
sizes:
  size-icon-1: 16px   # 아이콘 크기 셋, 24 가 끝([Icons 2번]). 아이콘 글자 모양 크기라 아래 높이 scale token 과 따로 둔다
  size-icon-2: 20px
  size-icon-3: 24px
  height-1: 24px             # 높이 scale token 여섯(프로젝트 화면이 고름, Shapes Heights and Borders). 정사각 상자도 여기서 고른다
  height-2: 32px
  height-3: 36px
  height-4: 40px
  height-5: 48px
  height-6: 56px
  target-1: 40px             # 누르는 칸 scale token 둘. 이름 하나가 높이와 폭 한 세트(40 × 40)이고, 여기에는 한 변 값을 적는다. 쓸 때 min-width 와 min-height 에 같은 이름을 함께 쓴다. 모바일 Header 안의 아이콘 버튼이 쓰고, 그 밖에서는 까닭을 남기는 예외([Accessibility 2번])
  target-2: 44px             # 높이와 폭 한 세트(44 × 44). 누르는 칸 기본([Accessibility 2번])
  # 아래는 한 줄에 나란히 놓이는 컴포넌트(버튼, 입력 칸, 셀렉트, 아이콘 버튼)의 높이 semantic token, 이름은 컴포넌트 이름 꼴(Shapes Heights and Borders, [Overview 5번]). 높이 scale token 하나를 바로 가리킨다. 그 밖의 높이, 폭, 누르는 칸, 자기 치수 이름과 값은 그 컴포넌트의 설계 글에 있다(Components 머리 문단). 레이어 팝업의 최대 너비와 높이는 [Layout 25번] 이다. 이 묶음에 적은 px 은 표기이고 킷에는 16px 을 1rem 으로 셈해 rem 으로 넣는다(Shapes Heights and Borders)
  button:
    small:
      height: "{sizes.height-4}"    # 40
    medium:
      height: "{sizes.height-5}"    # 48, 기본
    large:
      height: "{sizes.height-6}"    # 56
  textfield:
    medium:
      height: "{sizes.height-5}"    # 48, 기본
    large:
      height: "{sizes.height-6}"    # 56
  select:
    medium:
      height: "{sizes.height-5}"
    large:
      height: "{sizes.height-6}"
  icon-button:
    small:
      size: "{sizes.height-4}"                # 40. 정사각이라 폭도 같다. 같은 크기 버튼과 높이가 같다
    medium:
      size: "{sizes.height-5}"                # 48
    large:
      size: "{sizes.height-6}"                # 56
elevation:
  shadow-1: "0 1px 4px rgb(0 0 0 / 0.08)"
  shadow-2: "0 2px 10px rgb(0 0 0 / 0.10)"
  shadow-3: "0 4px 16px rgb(0 0 0 / 0.12)"
  shadow-floating: "{elevation.shadow-3}"
  blur-1: 8px
  overlay-blur: 0px
focus:
  # 키보드 포커스 표시 값 묶음([Accessibility 3번], Shapes 포커스 링 행). 링은 outline 으로 그리고 그림자로 그리지 않는다. 색은 colors.line.focus, 반전 면 위는 colors.line.focus-on-inverse, 색을 채운 면과 사진 위는 그 면 위 글자색([Colors 10번]), 오류 입력 칸은 colors.status.danger.line. px 그대로 둔다(rem 으로 바꾸지 않음)
  width: 2px                      # outline-width. 모든 요소에서 한 두께
  offset: 2px                     # outline-offset. 요소 밖으로 띄우는 거리
motion:
  duration:
    duration-1: 50ms
    duration-2: 100ms
    duration-3: 150ms
    duration-4: 200ms
    duration-5: 250ms
    duration-6: 300ms
    feedback: "{motion.duration.duration-3}"
    floating-enter: "{motion.duration.duration-4}"
    floating-exit: "{motion.duration.duration-3}"
    overlay-enter: "{motion.duration.duration-6}"
    overlay-exit: "{motion.duration.duration-4}"
  easing:
    enter-emphasized: "cubic-bezier(0.23, 1, 0.32, 1)"
    exit: "cubic-bezier(0, 0, 0.15, 1)"
    drawer: "cubic-bezier(0.32, 0.72, 0, 1)"
    expand: "cubic-bezier(0.5, 1, 0.89, 1)" # 제자리에서 높이가 펼쳐질 때(아코디언)
    color: "ease"
  scale:
    press-bare: 0.90
    press-small: 0.94
    press-medium: 0.96
    press-large: 0.98
    enter-floating: 0.97
# components 묶음은 두지 않는다. 컴포넌트마다 색 짝과 크기는 그 컴포넌트의 설계 글 「값」 표에 있다(Components 머리 문단). 이 묶음이 없어도 형식 검사는 오류 0 이다(Iteration Guide 5)
---

## Overview

nui-kit(줄여 「킷」)은 React 컴포넌트 라이브러리다. 킷을 설치해 쓰는 곳을 이 파일은 「프로젝트」라 부른다. 회사 제품이든 개인 작업이든 같다.

이 파일은 디자인 시스템 버전 1이고, 킷 컴포넌트는 아직 옛 이름과 옛 값을 쓴다(Known Gaps 의 「킷 코드에 아직 없는 이름과 값」). 코드를 이 파일로 옮기는 일은 따로 한다. 다른 일을 하다가 함께 옮기지 않고, 옛 값을 보면 보고에만 적는다.

프로젝트는 컴포넌트의 크기와 모양을 덮어쓰지 않는다. 바꾸는 것은 브랜드 색 하나다(배경 흐림을 켜는 설정은 예외, [Elevation 5번]). 아이콘도 예외다. 아이콘 컨셉을 따로 정한 프로젝트만 그 프로젝트가 직접 만든 세트를 쓰고, 나머지는 nui-kit 기본 아이콘([Icons 1번])을 쓴다. 상태 색(위험, 경고, 성공, 정보)은 고정이라, 어떤 브랜드 색을 골라도 값이 같다. 고른 브랜드 색에서는 브랜드, 보조, 회색 팔레트 12 단계씩이 만들어지고, 그 팔레트로 바탕, 글자, 선, 면 색이 정해진다. 토큰 이름과 컴포넌트 디자인은 어느 프로젝트에서나 그대로다.

브랜드 색이 바뀌어도 변함없이 지키는 규칙은 세 갈래다. 첫째는 모듈과 레이아웃 규칙(컴포넌트를 제작하고 조합하는 법은 Components 와 Hierarchy, 페이지 구성을 조합하는 법은 Layout), 둘째는 KRDS 기반 접근성 규칙(Accessibility), 셋째는 브랜드 색을 대비 기준에 맞추는 장치(Colors Customizing 의 생성기와 브랜드 색 검사, [Colors 1번] 에서 [Colors 3번], [Colors 13번])다.

이 파일은 nui-kit 으로 제작하는 프로젝트 전체의 디자인 시스템이다. 킷 컴포넌트도, 프로젝트의 모든 화면도 이 값과 규칙으로 디자인한다. 여러 컴포넌트나 화면이 같은 답을 써야 서로 어긋나지 않는 것만 여기서 정하고, 한 컴포넌트에만 걸린 값과 규칙은 그 컴포넌트의 설계 글이 정한다(Components 머리 문단).

킷 컴포넌트 안은 semantic token 을 쓰고, 프로젝트 화면은 scale token 에서 고른다. 이 한 규칙이 모서리, 높이, 간격, 움직임에 똑같이 걸린다. 킷 컴포넌트 안의 색은 상태마다 semantic token 하나로 정해 둔다([Overview 1번]). 화면에 semantic token 을 강제하는 곳은 킷 컴포넌트가 맡는 자리와 대비, 접근성이 걸리는 자리뿐이다. 그래서 「화면은 scale token」의 예외는 색과 글자 둘이다. 색은 대비 때문에 화면도 컴포넌트도 semantic token 만 쓴다(바탕과 그 위 글자의 짝이 semantic token 이름에만 있다, [Colors 5번]). 글자는 휴대폰 폭에서 같은 이름이 다른 크기를 가리켜야 해서([Typography 10번]) 화면이 공통 글자 스타일 여섯(semantic token) 가운데 하나에서 시작하고, 맞는 것이 없으면 글자 크기와 굵기 scale token 에서 고른다. 화면이 고르는 범위는 갈래마다 그 절이 적는다.

규칙 줄은 세기를 밝히는 맺음말(세기 말) 넷 「반드시」(MUST), 「하지 않는다」(MUST NOT), 「권장」(SHOULD), 「해도 된다」(MAY)로 맺는다. 세기 말 없이 「한다」로 끝나는 줄은 「반드시」로, 「이다」, 「있다」, 「없다」로 끝나는 줄은 서술로 읽는다.

규칙 줄 머리의 번호는 절 영어 이름과 차례를 대괄호로 묶은 것이다(Colors 셋째 줄은 [Colors 3번], Elevation & Depth 절은 [Elevation 1번] 꼴, Do's and Don'ts 절은 [Do 1번], [Don't 1번] 꼴). 번호 목록과 표 행에는 달지 않는다. 비어 있는 번호는 뺀 규칙의 자리이고 다시 매기지 않는다.

줄 끝 표지는 그 규칙을 어겼을 때 누가 알아채는지다. (막음)은 킷 검사 코드가 어긴 값을 받지 않는다(예 회색에 가까운 브랜드 색은 테마가 만들어지지 않음, [Colors 2번]). (알림)은 도구가 어긴 자리를 짚되 막지 않고 고칠지는 사람이 정한다(예 12px 아래 글자의 개발 빌드 콘솔 경고, [Typography 5번]). (사람)은 짚는 도구가 없어 검수하는 사람이 본다. 표지 없는 줄은 누가 어떻게 확인할지 아직 정하지 않았다. (막음)의 검사 코드는 킷 저장소에 있고, 프로젝트 저장소가 그 검사를 들이지 않았으면 그 프로젝트에서는 (막음) 줄도 사람이 본다.

nui-kit 의 철학은 머리 YAML `description` 이고, 아래 셋은 그 우선순위다. 부딪치면 번호가 작은 쪽을 남긴다.

1. 접근성 최소 기준(Accessibility 절): 어떤 브랜드 색을 골라도 생성기가 글자, 포커스 링, 선택 테두리를 대비 기준에 맞는 색으로 고른다. 그래도 못 미치는 짝이 남으면 브랜드 색 검사가 그 색을 막는다([Colors 1번] 에서 [Colors 3번], [Colors 13번]). 화면을 만드는 사람이 지킬 것은 [Do 10번], [Don't 9번], [Don't 10번] 이다
2. 읽기 쉬움과 구별: 브랜드 색 9번과 상태 색 9번의 색 차이가 작으면 브랜드 색 검사가 알리고([Colors 4번]), 12px 보다 작은 글자를 쓰면 개발 빌드 콘솔에 경고가 뜬다([Typography 5번]). 둘 다 막지 않고 알리기만 한다
3. 프로젝트의 브랜드 색: 브랜드 색 하나로 연다

`DESIGN.color-values.md`는 같은 폴더에 있고, 생성기가 미리 뽑아 둔 색 값만 담는다. 프리셋 185 색마다 뽑은 값을 설명하는 Preset Values 와 기본 브랜드 색의 다크 값 Dark Values 다. 둘이 다르면 이 파일이 맞다.

머리 YAML 의 색 값은 기본 테마의 라이트 값이다. 상태 색(`colors.status`) 값과 토큰 이름, 관계는 고정이라 브랜드 색을 바꿔도 그대로다. 브랜드, 보조, 회색 값은 기본 브랜드 색 #6A5C7B 를 생성기에 넣어 뽑은 것이다. 생성기는 색 하나로 팔레트와 그 위 글자색을 만드는 코드다. 프로젝트가 브랜드 색을 바꾸면 생성기가 브랜드, 보조, 회색 팔레트를 그 색에서 다시 뽑으므로 바탕, 글자, 선, 면 값이 함께 바뀐다.

킷 컴포넌트를 제작할 때는 아래를 지킨다.

- [Overview 1번] 고를 여지를 남기지 않는다. 킷 컴포넌트의 색은 상태마다 semantic token 하나로 정해 둔다(brand 버튼(`color` 속성 값 `primary`) 배경은 기본 상태에서 `{colors.bg.brand}`, 마우스를 올리면 `{colors.bg.brand-hover}`)
- [Overview 2번] 킷 컴포넌트 CSS 는 `.nui-` 로 시작하는 클래스에만 건다. `button` 이나 `*` 처럼 페이지 전체 태그에 거는 규칙은 쓰지 않아서, 킷을 들여도 프로젝트에 있던 요소의 모양은 그대로다 (막음)
- [Overview 3번] 토큰은 지금 컴포넌트만이 아니라 앞으로 생길 컴포넌트와 페이지가 쓰도록 열어 둔다
- [Overview 4번] 비움. 새 컴포넌트를 만드는 조건은 이 파일이 아니라 킷 저장소의 작업 규칙이 정한다
- [Overview 5번] 토큰 층은 raw value, scale token, semantic token 셋이다. 킷 컴포넌트는 semantic token 을 바로 쓰고, 프로젝트 화면은 scale token 에서 고른다(예외는 위 원칙 문단의 색과 글자). 컴포넌트마다 두는 넷째 토큰 층은 없다. 컴포넌트 안 간격, 모서리, 높이, 누르는 칸, 폭은 컴포넌트 이름이 곧 semantic token 이다. 이름은 객체 꼴 `<컴포넌트>.<옵션?>.<요소?>.<속성>` 이고(`button.medium.height`, `button.medium.padding-x`, `popup.radius`, `header.icon-button.target`, `switch.track.width`), 값은 scale token 하나를 바로 가리킨다(`button.medium.radius` → `radius-4`). 가리킬 scale token 이 아직 없으면 그 이름에 px 을 적는다(`switch.track.width`). 값이 겹쳐도 컴포넌트와 자리마다 이름을 따로 두고, 한 이름을 여러 컴포넌트가 나눠 쓰지 않는다. 이름과 값을 적는 자리는 둘이다. 한 줄에 나란히 놓여 서로 맞아야 하는 높이와 모서리는 머리 YAML 의 값 갈래 묶음 아래에 이 이름 그대로 두고(`rounded.button.medium.radius`, `sizes.button.medium.height`), 한 컴포넌트에만 걸린 값은 그 컴포넌트의 설계 글에 둔다(Components 머리 문단). 컴포넌트 크기의 CSS 변수는 킷 안 배선이고, 프로젝트가 덮어쓰는 자리가 아니다. 색은 지금 쓰임 이름(`colors.bg.brand`) 그대로다. CSS 변수로는 컴포넌트 이름 뒤만 하이픈 둘이고 나머지 점은 하이픈 하나다(`--nui-button--medium-height`, 지금 킷 이름과 같다). 갈래 토큰은 점이 모두 하이픈 하나가 되므로(`--nui-color-bg-brand`), 하이픈 둘이 컴포넌트 이름 토큰의 표지다. 움직임은 묶음 이름을 남긴다(`motion.duration.feedback` → `--nui-motion-duration-feedback`). 번호 이름은 겹친 `duration` 을 한 번만 쓴다(`motion.duration.duration-1` → `--nui-motion-duration-1`)

프로젝트 화면을 디자인할 때는 아래를 지킨다.

- [Overview 6번] 킷에 있는 컴포넌트를 쓴다([Do 8번])
- [Overview 7번] 킷에 없는 부품도 이 파일의 토큰으로 디자인한다. 킷이 주지 않는 색(차트, 태그)은 예외이고 프로젝트가 직접 정한다([Colors 6번])
- [Overview 8번] 페이지는 Hierarchy 의 페이지 칸 둘과 Layout 의 Page Regions 로 구성한다

## Colors

색은 12 단계 팔레트 scale token 과 그것을 가리키는 semantic token, 두 층이다. 상태 색 팔레트는 고정이고, 브랜드, 보조, 회색 팔레트는 브랜드 색 하나에서 뽑는다. 단계 3번은 연한 바탕, 9번은 채움 면, 11번은 옅은 글자, 12번은 진한 글자다. 번호마다 라이트 값은 상태 색 넷이 머리 YAML `colors.danger`, `colors.warning`, `colors.success`, `colors.info` 에 있고, 브랜드, 보조, 회색은 프리셋 값 파일에 있다(이 저장소에는 아직 없다, `DESIGN.color-values.md` Preset Values).

scale token 이름은 `color.<팔레트>.<번호>` 이고 투명 계단은 번호 앞에 `a` 를 붙인다(`color.gray.a3`). 검은색과 흰색은 묶음 `color.black`, `color.white` 아래 불투명한 `solid` 와 투명 계단 `a<불투명도 %>` 를 둔다(`color.black.solid` 는 #000, `color.black.a50` 은 검은색 50%). 투명 계단은 검은색이 `a8`, `a12`, `a50`, 흰색이 `a8`, `a12` 다. black 과 white 에는 번호 계단이 없어 `a` 뒤 숫자가 늘 불투명도 % 다(`color.white.a8` 은 흰색 8%, `color.gray.a5` 는 회색 투명 5번). 브랜드 투명 계단은 본문 면(`{colors.layer.default}`) 위에서 같은 번호의 불투명한 색과 같아지는 값이다. 라이트에서 `{colors.layer.inverse}` 는 `color.black.solid`, `{colors.layer.overlay}` 는 `color.black.a50`, `{colors.text.on-inverse}` 는 `color.white.solid`, `{colors.bg.hover-on-inverse}` 는 `color.white.a8`, `{colors.bg.pressed-on-inverse}` 는 `color.white.a12` 를 가리킨다(다크는 `DESIGN.color-values.md` Dark Values).

### Customizing

색을 바꾸는 길은 브랜드 색 하나다. 미리 만들어 둔 색 묶음(프리셋) 가운데 고르거나 직접 넣고, 생성기가 이 한 색에서 브랜드, 보조, 회색 팔레트를 뽑는다.

브랜드 색 말고 색 하나하나를 바꾸는 창구는 없다. 생성기는 KRDS 대비 기준에 맞춰 바탕색과 그 위 글자색을 짝으로 만드는데, 색 하나를 따로 바꾸면 그 짝의 대비가 4.5:1 아래가 될 수 있기 때문이다.

생성기는 아래 넷으로 팔레트를 뽑는다. 프리셋 가운데 검사에 막히는 색은 `DESIGN.color-values.md` Preset Values 에 있다.

1. 선택한 색이 라이트와 다크에서 모두 같은 브랜드 컬러(9번)가 된다. 선택한 색이 solid 버튼의 배경색 그대로 나온다
2. 1~12 사이 간격은 #01796F 의 단 사이 간격 비율을 틀로 쓰고, 1번과 12번도 고정하지 않는다. 예외 둘. 첫째, 다크에서 연한 면을 누른 색(5번) 위 `{colors.text.default}` 가 4.5:1 에 못 미치면 5번만 4.5:1 을 넘을 때까지 어둡게 옮긴다. 브랜드 연한 면은 투명해서, 투명 5번을 면 층 셋에 얹은 색으로 잰다. 브랜드와 보조 팔레트에 똑같이 적용한다. 둘째, 브랜드 팔레트의 옅은 글자(11번)는 회색 1, 2, 3번과 브랜드 3, 4번, 브랜드 투명 3, 4번과 `{colors.bg.hover}` 를 얹은 면 층 위에서 모두 4.5:1 을 넘을 때까지 라이트는 어둡게, 다크는 밝게 옮긴다. 가만히 있는 면과 마우스를 올린 면이 여기 들고, 누른 면은 들지 않는다([Don't 9번])
3. 보조 색과 회색도 같은 한 색에서 뽑는다
4. hover 는 10번에서 시작해 글자 대비 4.5:1 과 9번과의 색 차이(ΔE) 2 를 둘 다 넘을 때까지 옮기고, pressed 는 hover 에 글자 반대 색을 20% 섞되, 브랜드와 보조는 9번과의 색 차이(ΔE)가 4 이상이 될 때까지 더 섞는다([Colors 9번]). 9번 위 글자색을 고를 때와 hover 를 옮길 때 모두 대비를 반올림하지 않고 견준다

상태 색 넷은 고정이고, 브랜드 색을 바꿔도 그대로다. 킷이 정해 둔 입력 색은 위험 #DE3412, 경고 #FFB114 가 KRDS(`krds_tokens.css`, 커밋 d6bb184)의 채움 면 값이고, 성공은 #079171, 정보는 #217CF9 다. 상태 색의 12 단계는 이 입력 색 하나씩에 위 생성기 규칙을 적용해 만들었다(보조 색과 회색을 뽑는 3번은 빼고).

브랜드 색은 생성기를 지난 뒤 검사를 받는다. 검사는 대비를 재는 코드다. 검사를 못 넘으면 까닭과 수치를 보이고 그 색으로 테마를 만들지 않는다.

- [Colors 1번] 브랜드 9번 위 글자(`{colors.text.on-brand}`)가 4.5:1 을 못 넘으면, 검사는 브랜드 색을 고치지 않고 못 넘는 글자색(흰 또는 검정)을 막아 4.5:1 이 되는 쪽을 안내한다 (막음)
- [Colors 2번] 회색에 가까운 색(예 #777777)은 거절한다 (막음)
- [Colors 3번] 이웃 단계의 밝기 순서가 거꾸로 되는 색과, 1번에서 9번까지 밝기 폭이 문턱(라이트 5, 다크 12) 아래인 색은 막는다 (막음)
- [Colors 4번] 브랜드 9번과 상태 색 9번의 색 차이(ΔE)가 10 아래면 안내만 하고 막지 않는다 (알림)
- [Colors 13번] 생성기가 색을 다 고른 뒤, 킷이 함께 쓰는 색 짝을 라이트와 다크에서 모두 다시 잰다. 글자는 4.5:1, 포커스 링과 선택 테두리와 체크 표시 같은 UI 요소는 3:1 이고, hover 와 누름도 잰다. 대비는 반올림하지 않고 견준다. 하나라도 못 미치면 어느 짝이 몇 대 1 인지 보이고 그 색으로 테마를 만들지 않는다. 짝은 라이트 211, 다크 211 개이고, 그 목록 파일은 이 저장소에 아직 없다 (막음)
- [Colors 14번] 포커스 링과 선택 테두리를 브랜드 11번으로 그리는 색이면, 색을 고른 자리에서 그 까닭과 링 색 hex 를 알린다. 버튼 색은 고른 색 그대로라는 것도 함께 알린다 (알림)

### Usage

- [Colors 5번] 컴포넌트와 화면은 semantic token(`{colors.bg.brand}` 같은 이름)만 쓴다. scale token(`color.brand.9` 꼴)과 hex 날값은 쓰지 않는다. 킷이 주지 않는 색(차트, 태그)은 예외이고 프로젝트가 직접 정한다([Colors 6번])
- [Colors 6번] 킷이 주는 색 역할은 브랜드, 보조, 회색, 상태(위험, 경고, 성공, 정보) 넷뿐이고, 차트와 태그 색은 주지 않는다. 프로젝트 화면에 킷 밖 색(차트, 태그, 그 밖에 필요한 색)이 필요하면 프로젝트가 직접 정해 `className` 으로 칠한다. 킷 컴포넌트 안에는 쓰지 않고, 글자와 UI 요소에 쓰면 [Accessibility 1번] 대비를 지킨다
- [Colors 7번] 상태 색 11번 글자는 연한 바탕(3번) 위 4.5:1 로 맞춘다
- [Colors 8번] 비활성 색(`{colors.text.disabled}`)은 바탕과 2.0:1 아래로 내리지 않는다
- [Colors 9번] hover 와 pressed 는 따로 된 토큰이다. hover 는 마우스가 있는 기기에서만 그리고(`@media (hover: hover) and (pointer: fine)`), 누름은 어느 기기에서나 그린다. pressed 는 hover 에 글자색의 반대 색(흰 글자면 검정, 검정 글자면 흰색)을 20% 섞는다. 브랜드와 보조 채움의 누름은 9번과의 색 차이(ΔE)가 4 이상이 될 때까지 섞는 양을 20% 에서 늘린다. 검정 채움(`colors.bg.neutral`)도 hover 와 눌림 토큰 `colors.bg.neutral-hover`, `colors.bg.neutral-pressed` 를 따로 두고, 이 셈을 쓰지 않는다(검정에 가까운 면을 더 어둡게 해야 해서). `colors.bg.neutral-hover` 는 회색 12번에 흰색 10%, `colors.bg.neutral-pressed` 는 흰색 20% 를 섞은 값이다(oklab, 눌림의 20% 는 다른 눌림이 출발하는 양과 같다). 다크에서는 회색 12번이 밝은 회색이라 흰색을 섞으면 바뀐 것이 보이지 않아, 같은 양의 검정을 섞는다. 반전 면(`{colors.layer.inverse}`) 위 버튼은 더 옅다. hover `{colors.bg.hover-on-inverse}` 는 흰색 8%, 눌림 `{colors.bg.pressed-on-inverse}` 는 흰색 12% 를 얹고, 다크는 반전 면이 밝아 검정 8%, 12% 를 얹는다. 연한 면 `colors.bg.brand-soft` 는 브랜드 투명 3번이고, `colors.bg.brand-soft-hover` 는 투명 4번, `colors.bg.brand-soft-pressed` 는 투명 5번이다. 고른 항목의 면 `colors.bg.selected` 도 브랜드 투명 3번이다. 회색 옅은 면(`colors.bg.neutral-soft`, `colors.bg.disabled`, `colors.bg.subtle`)은 회색 투명 3번이고, `colors.bg.neutral-soft-hover` 는 투명 4번, `colors.bg.neutral-soft-pressed` 는 투명 5번이다. 투명한 색은 밑에 깔린 면에 겹쳐, 회색 3번이 바탕인 다크의 팝업 안에서도 면이 보인다. 연한 면 위 글자 `{colors.text.default}` 는 프리셋 185 색 모두 두 테마에서 4.5:1 을 넘는다
- [Colors 10번] 포커스 표시(`{colors.line.focus}`)는 브랜드 9번 테두리(포커스 링)다. 라이트와 다크를 따로 재서, 브랜드 9번으로 그린 포커스 링과 선택된 카드의 테두리(`{colors.line.selected}`)는 그 테마에서 놓일 수 있는 면(면 층 셋, 면 층 셋에 얹은 `{colors.bg.selected}` 와 `{colors.bg.subtle}`) 가운데 하나라도 대비가 3:1 아래면 브랜드 11번으로 그린다. 브랜드 11번으로 바꾸는 이름은 이 둘뿐이다. 반전 면(`{colors.layer.inverse}`) 위 포커스 표시는 `{colors.line.focus-on-inverse}` 로, 반전 면 위 브랜드 글자(`{colors.text.brand-on-inverse}`)와 같은 번호다. 그 번호는 두 테마 모두 7번에서 6, 5, 4, 3번 차례로 반전 면 위 4.5:1 을 처음 넘는 번호이고(대비는 반올림하지 않고 견준다), 생성기가 브랜드 색마다 고른다. 기본 색은 두 테마 모두 7번이다. 토스트 액션과 닫기 버튼이 쓴다. 색을 채운 면(브랜드, 보조, 검정, 상태 색)이나 사진 위에 놓인 요소의 포커스 링은 그 면 위 글자색으로 그린다(브랜드 면이면 `{colors.text.on-brand}`)
- [Colors 11번] 반전 면(`{colors.layer.inverse}`) 위 글자는 `{colors.text.on-inverse}` 다. 토스트 제목과 메시지, 툴팁이 쓴다. 반전 면 위 브랜드 글자 버튼(`{colors.text.brand-on-inverse}`)은 마우스를 올리거나 누르는 동안 글자를 `{colors.text.on-inverse}` 로 바꾼다. 그동안 버튼 면이 글자와 비슷한 밝기로 옮겨 가, 브랜드 글자로는 4.5:1 을 못 넘는 색이 있어서다
- [Colors 12번] 그라디언트 토큰은 없다. 프로젝트 화면에 그라디언트가 필요하면 색 토큰을 `var()` 로 읽어 직접 만든다

다크에서도 같은 semantic 이름이 다크 단을 가리킨다. 흐린 글자는 다크 회색 11번이고, 다른 회색을 지어내지 않는다.

이 절이 정하지 않는 것: 글자 자리마다의 색(Typography), 버튼 단계와 색의 짝(Hierarchy), 다크 값(`DESIGN.color-values.md` Dark Values).

## Typography

글꼴은 프로젝트의 것을 이어받고(`fontFamily: inherit`), nui-kit 은 크기 계단과 굵기로만 글자의 차례를 만든다. 글꼴 자리는 둘이다. 본문 글꼴 하나가 본문과 모든 컴포넌트 글자를 맡고, 큰 제목, 페이지 제목, 절 제목만 다른 글꼴을 고를 수 있다(고르지 않으면 본문 글꼴). 본문 글꼴은 400, 500, 700 파일과 한글 11,172자를 갖춘 것을 고른다. 금액이나 표 숫자를 위아래로 견주는 화면이 있으면 숫자 폭이 같거나 고정폭 숫자 기능이 든 글꼴을 고른다([Typography 11번]). 글꼴마다 앉는 자리는 아래 Font Seats 표다. 킷은 글꼴 파일을 싣지 않고, 프로젝트가 불러오는 파일을 알 수 없어 아래 조합을 막거나 알리지 않는다.

### Font Seats

| 글꼴 | 자리 | 조건 |
| --- | --- | --- |
| Pretendard | 본문까지 | 킷이 고르는 선택 import 한 장을 준다 |
| Noto Sans KR | 본문까지 | 없음. 가변판 파일 하나로 100~900 이 나온다 |
| Gothic A1 | 본문까지 | 없음 |
| 프리젠테이션 | 본문까지 | 2.001 판(한글 11,172자)을 실을 때만. 공식 woff2(1.006)는 한글 2,780자라 본문에 빈칸이 생긴다 |
| IBM Plex Sans KR | 본문까지(조건) | 900 이 없어 히어로에서 900 을 고르면 700 으로 보인다 |
| Spoqa Han Sans Neo | 본문까지(조건) | Original 판일 때만(Subset 판은 한글 2,574자라 빠진 글자가 다른 글꼴로 섞여 나온다). ① 600 이 없어 600 이 기본인 제목(페이지 제목, 절 제목, 소제목, 모달 제목, 토스트 제목)과 버튼, 지금 위치, 600 을 고른 화면 짜임 제목과 가격이 700 으로 보인다 ② 900 이 없어 히어로에서 900 을 고르면 700 으로 보인다 |
| Wanted Sans | 본문까지(조건) | Wanted Sans Std(한글 없는 영문판)가 아닌 판일 때만. 300 이 없어 히어로에서 300 을 고르면 400 으로 보인다 |
| LINE Seed | 본문까지(조건) | ① 500 이 없어 칩, 배지, 표 머리와 500 을 고른 제목, 가격이 400 으로 보인다 ② 600 이 없어 버튼 글자가 700 으로 보인다 ③ 600 이 기본인 제목, 지금 위치와 600 을 고른 가격, 히어로도 700 으로 보인다 ④ 300 이 없어 히어로에서 300 을 고르면 더 가는 100 으로 보인다 ⑤ 숫자마다 폭이 달라 금액과 표의 자릿수가 어긋난다. 고정폭 숫자를 걸어도 같다 |
| 나눔스퀘어 네오 | 본문까지(조건) | LINE Seed 의 ①~③ 과 ⑤(숫자마다 폭이 달라 금액과 표의 자릿수가 어긋난다. 고정폭 숫자를 걸어도 같다). 정적판에 Light 파일이 있어 ④ 는 없다 |
| SUIT | 제목만 | 글자 목록에 한글 11,172 자리가 걸려 있지만 윤곽이 있는 글자는 2,668자라 본문에 빈칸이 생긴다 |
| 페이퍼로지 | 제목만 | 한글 2,780자 |
| 에이투지 | 제목만 | 한글 2,780자 |

- [Typography 1번] 글자 크기는 rem 만 쓴다. 확대를 막는 px 짝을 두지 않는다
- [Typography 2번] 한국어 줄바꿈은 어절 단위(`word-break: keep-all`)가 기본이다. 긴 영문 주소처럼 띄어쓰기가 없는 글은, 여러 줄이 될 수 있는 킷 컴포넌트 글자에서는 `overflow-wrap: anywhere` 로 끊어 칸을 넘지 않게 한다. 프로젝트가 글이나 표를 넣는 아코디언 본문과 팝업 설명, 그리고 페이지 `body` 는 `overflow-wrap: break-word` 로 끊는다. 이 자리에 `anywhere` 를 쓰면 표 칸의 영문이 글자 가운데서 갈린다. 페이지 제목, 절 제목, 소제목이 두 줄 이상이면 줄 길이를 고르게 나눈다(`text-wrap: balance`). 기본값이라 화면이 끌 수 있다. 본문에는 걸지 않는다
- [Typography 3번] 자간은 글자 크기 구간마다 다르다. 12px 에서 14px 은 -1%, 15px 에서 20px 은 -2.5%, 22px 에서 28px 은 -3%, 32px 에서 48px 은 -3.5% 이고, 글자 scale token, 공통 글자 스타일, 컴포넌트 글자의 `letterSpacing` 이 이 값이다. 0% 도 고를 수 있고, 글자마다가 아니라 프로젝트 전체 스위치(`--nui-letter-spacing-*`)로 고른다. 고르면 모든 구간이 0% 다

글자 스타일은 두 층이다. scale token 층은 크기, 행간, 굵기, 자간 묶음(색 없음)이고 68 개다(크기 열다섯 단 × 400, 500, 600, 700, 그리고 32px 이상 넷의 300 과 900). semantic token 층은 어느 화면에나 나오는 제목과 본문의 공통 글자 스타일 여섯(`pageTitle`, `sectionTitle`, `subsectionTitle`, `body`, `bodySub`, `caption`)과 여러 컴포넌트가 함께 쓰는 글자 역할 이름 여덟이고, 머리 YAML `typography` 에 둔다. 킷 컴포넌트는 역할 이름만 쓴다. 공통 글자 스타일은 화면이 처음 쓰는 기본값이고, 머리 YAML `typography` 의 크기는 기본 크기다. 화면 꼴에 맞지 않으면 scale token 에서 같은 자리의 크기 범위 안의 다른 크기로 바꿔 고른다. 쓰임마다 고르는 크기 범위는 아래 계단 표의 묶음이다(본문, 보조 본문, 캡션, 소제목은 12px 에서 20px, 단 12px 은 칩과 배지 자리 [Typography 5번]. 페이지 제목과 절 제목은 22px 에서 32px, 히어로 같은 큰 제목은 36px 에서 48px). 역할 이름은 표준 웹 요소 이름이고(버튼 라벨 `buttonLabel`, `buttonLabelSmall`, `buttonLabelLarge`, 입력 칸 글자 `inputText`, 폼 라벨 `fieldLabel`, 도움말 `helperText`, 오류 메시지 `errorMessage`, 선택지 라벨 `choiceLabel`), 값이 같아도 역할이 다르면 따로 둔다. 상태는 이름 끝 낱말로 붙인다(`navItemCurrent`). 한 컴포넌트만 쓰는 글자(목록 항목, 날짜 칸, 대화 상자, 토스트, 툴팁, nav, 아코디언 머리, 표, 칩)도 같은 꼴로 이름을 짓고, 이름과 값은 그 컴포넌트의 설계 글에 둔다(Components 머리 문단). 여덟의 값은 디자인 시스템을 정한 뒤 컴포넌트 디자인을 Figma 로 하나씩 옮기며 바뀔 수 있다. 화면이 킷에 없는 요소를 디자인할 때와 semantic token 줄이 없는 자리(h4 에서 h6 까지, 히어로, 가격, 표 숫자)는 공통 글자 스타일이나 글자 scale token 에서 고른다. scale token 에서 고를 때도 [Typography 1번] 에서 [Typography 6번] 까지와 [Layout 2번] 을 지킨다(굵기는 [Typography 4번], 글자색은 [Typography 6번] 의 자리별 색). 공통 글자 스타일과 컴포넌트 글자에 줄을 더하는 일은 킷 저장소에서 한다.

화면은 글자 스타일을 CSS 클래스로 건다. 공통 글자 스타일은 `nui-typography-<이름>` 이고 이름의 낱말은 하이픈으로 잇는다(`pageTitle` → `nui-typography-page-title`). 글자 scale token 은 `nui-typography-<px>-<굵기>` 다(`nui-typography-16-600` 은 16px, 굵기 600). 앞 숫자는 차례 번호가 아니라 px 이다. scale token 클래스 끝에 `-md` 를 붙이면 페이지 바깥 상자 폭 768 이상, `-lg` 를 붙이면 1328 이상에서만 걸린다(`nui-typography-48-600-lg`). 폭은 `nui-page` 클래스를 건 페이지 바깥 상자에서 잰다. 이 상자가 없으면 넓은 화면에서도 `pageTitle`, `sectionTitle`, `subsectionTitle` 이 768 미만 값([Typography 10번])으로 나오고, `-md` 와 `-lg` 는 걸리지 않는다. 클래스는 색을 정하지 않으므로 글자색은 [Typography 6번] 대로 따로 준다.

| 크기(px) | 행간 | 이 크기를 쓰는 자리 |
| --- | --- | --- |
| 12, 13, 14, 15, 16, 18, 20 | 1.5배 | 본문, 보조 본문, 캡션, 소제목, 그리고 모든 컴포넌트 글자 |
| 22, 24, 26, 28, 32 | 1.4배 | 페이지 제목, 절 제목 |
| 36, 40, 48 | 1.3배 | 히어로 같은 큰 제목 |

| 자리 | 글자 스타일 |
| --- | --- |
| 페이지 제목, 절 제목, 소제목 | 공통 `pageTitle`, `sectionTitle`, `subsectionTitle` |
| 본문, 보조 글, 캡션 | 공통 `body`, `bodySub`, `caption` |
| 버튼 | `buttonLabelLarge`, `buttonLabel`(중간 크기), `buttonLabelSmall` |
| 필드 라벨, 입력값, 도움말, 오류 글 | `fieldLabel`, `inputText`, `helperText`, `errorMessage` |
| 체크박스, 라디오, 스위치 옆 라벨 | `choiceLabel` |
| 한 컴포넌트만 쓰는 글자 | 그 컴포넌트의 설계 글 |
| h4 에서 h6 까지, 히어로, 가격, 표 숫자 | 글자 scale token 에서 고른다 |

- [Typography 4번] 굵기는 여섯 300, 400, 500, 600, 700, 900 이다. 공통 글자 스타일과 컴포넌트 글자의 기본값은 제목, 버튼, 지금 위치 600, 칩, 배지, 표 머리 500, 그 밖(네비게이션 항목 포함) 400 이다. 화면 짜임 제목(페이지 제목, 절 제목, 소제목, 히어로)과 가격은 500, 600, 700 에서 고르고, 300 과 900 은 32px 이상 히어로 큰 제목에서만 고른다. 컴포넌트 글자는 고르지 않는다
- [Typography 5번] 12px 아래는 계단 밖이라 권하지 않는다. 쓰면 막지 않고 알린다 (알림). 12px 은 칩과 배지 자리이고 글자색은 `{colors.text.default}` 만 쓴다
- [Typography 6번] 자리별 글자색: 제목, 본문, 라벨, 입력값, 선택지 라벨, 목록 항목, 날짜 칸(토요일은 `{colors.status.info.text}`, 일요일은 `{colors.status.danger.text}`), 아코디언 머리, 행 주 글, 칩, 지금 위치는 `{colors.text.default}`. 보조 글, 캡션, 네비게이션 항목, 도움말, 표 머리, 행 보조 글은 `{colors.text.muted}`. 오류 글은 `{colors.status.danger.text}`. 토스트와 툴팁은 `{colors.text.on-inverse}`. 버튼 글자 스타일 셋의 색은 variant 가 정한다
- [Typography 7번] 비활성은 쓰임이 아니라 상태라, 어느 줄이든 `{colors.text.disabled}` 를 겹친다
- [Typography 9번] 입력과 버튼이 나란하면 높이가 먼저 같고, 버튼 글자는 입력값(16px)보다 크게 두지 않는다
- [Typography 10번] 페이지 바깥 상자 폭 768 미만에서 `pageTitle`, `sectionTitle`, `subsectionTitle` 은 같은 이름으로 22, 18, 16px(600)을 가리킨다. 본문, 보조 글, 캡션은 폭과 상관없이 한 값이다. 글꼴에 없는 굵기는 브라우저가 가까운 굵기 파일로 그린다. 600 은 더 굵은 쪽(700)부터, 900 은 있는 가장 굵은 파일을, 300 은 더 가는 쪽부터 찾고 없으면 400 을 그린다
- [Typography 11번] 금액, 표 숫자, 날짜 칸처럼 자릿수를 위아래로 견주는 숫자는 고정폭 숫자(`font-variant-numeric: tabular-nums`)로 쓴다
- [Typography 12번] 휴대폰 폭에서 세 줄 이상이 되는 글은 가운데 맞추지 않고 왼쪽에서 시작한다. 그 글의 제목과 버튼도 함께 왼쪽에 둔다

이 절이 정하지 않는 것: 글꼴 이름(프로젝트), 화면 문구(Writing).

## Layout

간격 scale token 은 4 의 배수 열 단(`space-1` 에서 `space-10`)이다. 프로젝트 화면은 이 scale token 에서 고르고, 킷 컴포넌트 안은 간격 semantic token 을 쓴다([Layout 3번]). 날값을 쓰지 않는다. 묶음 안 간격은 묶음 사이 간격보다 좁게 둔다. 여백을 넓힐 때는 묶음 안은 두고 묶음 사이만 넓힌다. 얼마나 벌릴지는 정하지 않는다. 새 값은 끝 번호 다음으로만 더하고, 두 단 사이 반 단계는 두지 않는다.

자리마다 쓰는 간격 값(화면이 짠 카드 안 여백, 카드와 카드 사이, 페이지 위아래 여백 같은 자리)은 이 파일이 정하지 않고 화면을 디자인하는 쪽이 scale token 안에서 고른다. 이 절이 정하는 것은 간격 scale token, 컴포넌트 안 간격 semantic token 의 이름 꼴([Layout 3번])과 아래 표의 페이지 값(가장자리, 열 수, 열 사이, 내용 상자 최대 폭)이다. 「기본값」 표지가 붙은 줄은 킷이 주는 출발 값이라 프로젝트가 화면 꼴에 맞게 바꿔도 되고, 바꿀 때는 When Changing Defaults 의 조건을 지킨다. 화면 꼴(대시보드, 소개, 글 읽기, 설정, 집중), 블록이 열을 몇 개 차지하나, 띠를 쓰나는 이 절이 말하지 않는다.

| 자리 | 바깥 상자 폭 768 미만(기본) | 바깥 상자 폭 768 이상 | 바깥 상자 폭 1328 이상 |
| --- | --- | --- | --- |
| 가장자리 | `page-edge`(`space-4`) | `page-edge-md`((바깥 상자 폭 − 내용 상자 최대 폭) ÷ 2 가 더 크면 그 값) | `page-edge-md`(같은 셈). `page-nav-edge` 의 nav 있는 페이지는 nav 쪽이 `page-edge-md` 40 이고 오른쪽은 남는 폭이다 |
| 열 수 / 열 사이 | `page-columns` 4 / `page-gutter`(`space-4`) | `page-columns-md` 8 / `page-gutter-md`(`space-5`) | `page-columns-lg` 12 / `page-gutter-lg`(`space-6`). 열 폭 72. `page-nav-edge` 의 nav 있는 페이지는 열 폭 72 를 두고 들어가는 만큼 9~12열([Layout 14번]) |
| 내용 상자 최대 폭(inner) — 기본값 | 바깥 상자 폭 − 가장자리 둘 | `page-max-width` 가운데 | `page-max-width`(1216) 가운데. `page-nav-edge` 의 nav 있는 페이지는 nav 오른쪽에 붙임(nav 끝 280 에서 40 띄운 320 부터) |
| 구역 띠(화면 끝까지 이어지는 띠) | 바탕만 끝까지 채우고, 글은 내용 상자의 왼끝에서 시작([Layout 12번]) | 같음 | 같음 |

내용 상자 최대 폭은 넓은 화면에서 내용이 끝없이 늘어나지 않게 두는 상한이고, 구역 띠의 안 상자(inner)도 이 폭이다. 바깥 상자 폭이 1296(1216 + 가장자리 40 둘) 보다 좁으면 가장자리만 빼고 100% 다.

페이지 바깥 상자는 상단 막대, nav, main 을 모두 담는 상자이고, 페이지 값과 구역 배치는 이 상자의 폭으로 가른다. main 은 nav 와 aside 를 뺀 자리다. 바깥 상자 폭은 container query 가 재는 상자 폭이라 화면 폭에서 스크롤바가 차지한 폭을 뺀 값이다. 스크롤바가 내용 위에 겹치는 환경(macOS 기본)에서는 화면 폭과 같다. 스크롤바가 폭을 차지하는 환경에서는 그만큼 좁아서, 스크롤바가 15 면 창 768 의 바깥 상자는 753 이라 4열이다. 열 수를 실제로 받은 폭으로 가르려는 짜임이라 이 4열이 맞는 값이다. 창 폭으로 가르는 media query 로 짜면 같은 창 768 이 8열, 가장자리 40 이 되어 내용 상자 673 에 열 폭이 63.13 으로 줄어든다.

- [Layout 1번] 폭 경계는 둘이다. `md` 768, `lg` 1328 이고 「이 폭부터 켜짐」(`min-width`) 뜻이다. 페이지 값(가장자리, 열 수, 열 사이)과 구역 배치(nav 와 aside 가 열로 서는 것, Page Regions)를 모두 페이지 바깥 상자 폭에 건다. 두 화면 격자 꼴([Layout 14번])이 같은 경계를 쓰고, 바깥 상자 1328 미만에서는 두 꼴이 px 까지 같다. 1328 부터 `page-nav-inset` 은 nav 가 있어도 nav 없는 페이지와 같은 12열 상자 위에 nav 와 main 을 얹고, `page-nav-edge` 는 nav 를 뺀 자리에 열 폭 72 로 들어가는 만큼 열을 깐다(창 1440 에서 10열, 열 폭 72). 경계는 바깥 상자에 건 container query 로 짠다. container query 는 `var()` 를 못 읽어 경계는 CSS 변수가 아니다. 경계는 rem 으로 넣는다(768 은 48rem, 1328 은 83rem). 열 수가 바뀌는 폭도 같다. rem 값에는 소수가 있어도 되지만, 16px 을 1rem 으로 셈한 px 값은 정수여야 한다(1368 은 85.5rem). 이 파일과 시안에는 px 로 적는다. 화면 검수는 경계 1px 앞뒤(767 과 768, 1327 과 1328)를 바깥 상자 폭으로 두 꼴 모두에서 한다. 스크롤바가 폭을 차지하는 환경에서도 한 번 본다
- [Layout 2번] 모바일을 기준으로 디자인하고 PC 로 넓힌다. 기본값은 모바일(768 미만, 375 판) 값이고, 768 부터와 1328 부터 한 단씩 올린다(16 → 24 → 32, 4 → 8 → 12). 열 폭은 정하지 않고 내용 상자 폭에서 열 사이를 뺀 남는 폭을 열 수로 나눈다(375 에서 73.75, 768 에서 65, 1440 에서 72). 바깥 상자 1328 부터는 내용 상자가 최대 폭 1216 에 닿아 열 폭이 72 로 선다. `page-nav-edge` 의 nav 있는 페이지는 바깥 상자 1328 부터 열 폭 72 를 두고 열 수를 셈한다([Layout 14번]). 버튼과 팝업처럼 컴포넌트 안 간격은 모바일과 PC 에서 한 값이다. Header 양옆 여백은 컴포넌트 안 간격이 아니라 페이지 가장자리다. 위 표의 가장자리 값(`page-edge`, 바깥 상자 768 부터 `page-edge-md`)을 그대로 써서 로고와 본문의 왼끝을 맞추고, Header 이름의 여백 토큰은 두지 않는다. 면도 테두리도 없는 버튼(아이콘 버튼, 글 버튼)이 가장자리나 카드 안쪽 끝에 서면, 누르는 칸이 아니라 보이는 아이콘 상자와 글을 그 끝에 맞춘다. 누르는 칸의 남는 여백은 바깥으로 나간다
- [Layout 3번] 킷 컴포넌트 안 간격(항목 사이와 안쪽 여백)은 컴포넌트 이름 semantic token 을 쓴다([Overview 5번]). 이름 하나가 한 컴포넌트의 한 자리를 맡고, 여러 컴포넌트가 나눠 쓰는 간격 이름은 두지 않는다. Components 목록에서 괄호 안에 든 갈래는 꼴이 부모와 같으면 부모 이름을 쓰고(`ButtonLink` 는 `button.*`, `Alert`, `Confirm`, `LayerPopup` 은 `popup.*`), 꼴이 다르면 제 이름을 둔다(`icon-button.*`, `button-group.*`, `bottom-sheet.*`, `full-popup.*`). 이 줄은 모서리와 높이에도 같다. 값은 scale token `space-*` 하나를 가리키고, 이름과 값은 그 컴포넌트의 설계 글에 둔다(Components 머리 문단). 컴포넌트를 디자인할 때는 정해 둔 값에서 시작한다. 그려 보고 고칠 때, 한 컴포넌트의 값은 설계 글을 먼저 고치고 여러 컴포넌트가 함께 쓰는 값만 디자인 시스템을 먼저 고친다. 이 차례도 모서리와 높이에 같다. 값을 고칠 때 지키는 것은 넷이다. 4 의 배수 열 단에서만 고른다. 묶음 안 간격은 묶음 사이 간격보다 좁다. 화면 폭마다 다른 값을 두지 않는다([Layout 2번]). 안쪽 여백은 [Shapes 5번] 대로 안 상자 모서리를 정하므로 그 컴포넌트의 모서리와 함께 고른다. 높이 이름이 있는 컴포넌트(버튼, 입력, 셀렉트)의 세로 여백은 높이가 정해 이름을 두지 않는다(글줄을 높이 가운데 둔다). 킷 코드를 고칠 때까지 킷은 지금 킷 값으로 돌고, 그 값은 디자인 시스템 값이 아니다. 프로젝트 화면의 간격(페이지 자리 포함)은 semantic token 을 만들지 않고 scale token `space-1` 에서 `space-10` 에서 고른다
- [Layout 12번] 화면 끝까지 이어지는 띠는 바탕만 끝까지 채우고, 글은 띠마다 같은 세로선에서 시작한다. 장식 그림은 대체 텍스트를 비운다
- [Layout 19번] 페이지 열 수와 열 사이는 페이지 바깥 상자 폭으로 바뀌고([Layout 1번], [Layout 2번]), `page-nav-edge` 의 nav 있는 페이지에서 main 열 수는 nav 를 뺀 main 폭으로 셈한다([Layout 14번]). 카드와 패널 안의 재배치는 그 덩어리가 실제로 받은 폭으로 판단한다(container query(컨테이너 쿼리)). 받은 폭은 nav, aside, 안쪽 여백을 뺀 폭이고, 카드 안 요소도 카드 자체 폭으로 접는다. 접는 폭은 공통 경계도 공개 변수도 아니다. 접어도 읽는 차례는 그대로다([Layout 13번])

### Arrangement

- [Layout 6번] 킷 컴포넌트에는 margin 을 직접 쓰지 않는다. 놓는 쪽의 클래스가 준다
- [Layout 22번] 글 앞에 놓는 아이콘, 체크박스, 라디오, 스위치는 글이 두 줄 이상이면 첫 줄 높이의 가운데에 둔다. 여러 줄의 가운데로 내리지 않는다
- [Layout 23번] 그림이 오기 전 자리는 스켈레톤으로 잡고, 그림이 와도 크기가 같아 둘레가 움직이지 않게 한다. 자리는 비율로 잡는다. `width` 와 `height` 속성에 `height: auto` 를 함께 쓰거나 `aspect-ratio` 를 쓴다. 비율은 화면이 고른다. 글을 얹은 사진은 스켈레톤 대신 [Layout 11번] 의 바탕색이 자리를 잡는다
- [Layout 11번] 사진 위에 글을 얹을 때는 아래로 짙어지는 가림막과 사진 전체를 덮는 가림막 가운데 하나를 쓴다. 글은 어느 쪽이든 [Accessibility 1번] 대비를 넘는다. 사진이 오기 전이나 못 왔을 때도 같다. 사진 밑에 글과 대비가 나는 바탕색을 둔다
- [Layout 25번] 레이어 팝업인 경우(화면 가운데에 뜨는 `Alert`, `Confirm`, `LayerPopup`) 최대 너비는 640px, 최대 높이는 720px 이고, 화면 상하좌우에 적어도 휴대폰(화면 폭 768 미만)은 16px(`space-4`), 그보다 넓으면 24px(`space-5`)의 여백을 둔다

### Page Regions

구역은 다섯(Header, nav, main, aside, footer)이고 이름은 HTML 요소 이름과 같다. main 과 Header 는 필수이고, nav, aside, footer 는 화면이 둘지 정하는 선택 구역이다. 대화 상자, 바닥 시트, 토스트, 툴팁은 구역이 아니라 위에 뜨는 층이다.

| 구역 | 모바일과 태블릿(기본, 바깥 상자 폭 1328 미만) | PC(바깥 상자 폭 1328 부터) | 필수와 선택 |
| --- | --- | --- | --- |
| Header | 맨 위, 우측 위 메뉴 버튼 | 맨 위 | 필수 |
| nav | Header 메뉴 버튼으로 여는 메뉴 팝업 | 폭 `page-nav-width` 280. `page-nav-inset`(기본)은 내용 상자 앞 1~3열, `page-nav-edge` 는 창 왼끝 0~280 | 선택 |
| main | 한 열 | `page-nav-inset` 은 내용 상자 넷째 열부터 9열(904), `page-nav-edge` 는 nav 오른쪽 내용 상자에 들어가는 만큼 열(9~12열). nav 가 없으면 12열 상자 전부 | 필수 |
| aside | 두지 않는다. 필요한 내용은 main 안 블록으로 옮긴다 | 오른쪽 열, 폭은 aside 를 처음 쓰는 화면이 정한다 | 선택 |
| footer | 맨 아래 | 맨 아래 | 선택 |

- [Layout 13번] 구역마다 랜드마크 하나이고 `main` 은 한 페이지에 하나다. 읽는 차례는 건너뛰기 링크, Header, nav, main, aside, footer 이고(모바일은 nav 가 Header 메뉴 버튼 안에 있어 건너뛰기 링크, Header, main, footer), 보이는 차례와 같게 두며 main 을 CSS 로 앞당기지 않는다. main 이 화면보다 짧으면 footer 를 화면 아래로 밀어 두고 떠 있게 붙이지 않는다
- [Layout 14번] 화면 격자 꼴은 둘이고, 프로젝트가 페이지 바깥 상자에 이름 하나(class 나 data 속성 값)를 걸어 고른다. `page-nav-inset`(상자 안 꼴)이 기본이고, `page-nav-edge`(창 왼끝 꼴)는 그 이름을 걸 때만 켜진다. 두 꼴이 값 토큰(열 수, 열 사이, 가장자리, `page-max-width`, `page-nav-width`)을 함께 쓰고, nav 없는 페이지는 어느 꼴이든 12열 내용 상자를 가운데에 둔다. 바깥 상자 1328 미만에서는 두 꼴이 같다. nav 는 Header 우측 위 메뉴 버튼으로 여는 메뉴 팝업이고 aside 는 두지 않으며, 격자는 nav 없는 페이지와 같다(바깥 상자 768 부터 8열, 열 사이 24, 가장자리 40, 768 미만은 4열, 열 사이 16, 가장자리 16, 375 판 열 폭 73.75). 1328 부터 꼴이 갈린다. `page-nav-inset` 은 열 격자를 화면의 내용 상자(12열, 열 72, 열 사이 32, 최대 폭 1216, 가운데)에 깔고, nav 는 상자 앞 1~3열(280), 셋째 열 뒤 열 사이 32 를 nav 와 main 사이 틈으로 두고, main 은 넷째 열부터 9열(904)이다. `page-nav-edge` 는 nav 를 창 왼끝 0~280 에 붙이고 열 격자를 nav 를 뺀 자리에 깐다. 내용 상자는 nav 끝에서 가장자리 40 을 띄운 320 에 붙이고, 열 폭 72 와 열 사이 32 를 그대로 두고 들어가는 만큼 열을 깐다. 열 수는 12 를 넘지 않는 (바깥 상자 폭 − 328) ÷ 104 의 정수 부분이고(오른쪽 가장자리 40 이상), 창 1328 에서 9열(904), 1368 에서 10열(1008), 1472 에서 11열(1112), 1576 에서 12열(1216)이다. 창이 넓어지면 오른쪽에 열이 붙고 앞 열 자리는 움직이지 않는다. nav 의 모양(바탕, 경계선, 붙어 있기, 안쪽 스크롤)은 nav 를 만들 때 정한다. 꼴을 고르는 물음은 「nav 없는 페이지와 nav 있는 페이지가 섞이고, 그 사이를 오갈 때 글 시작 자리가 그대로여야 하나」이고, 그렇다면 `page-nav-inset`, 거의 모든 페이지에 nav 가 늘 있고 메뉴가 길며 넓은 창일수록 표와 카드를 더 보여야 하면 `page-nav-edge` 다. 1328 부터 aside 는 오른쪽 열이고 폭은 aside 를 처음 쓰는 화면이 정한다. nav 폭은 두 꼴 모두 `page-nav-width` 280 이라 꼴을 바꿔도 nav 를 다시 그리지 않는다
- [Layout 15번] 모든 페이지 첫 요소는 「본문 바로가기」 건너뛰기 링크다. nav 가 있으면 「메뉴 바로가기」를 더한다. nav 가 메뉴 팝업으로 접힌 폭(1328 미만)에서 「메뉴 바로가기」는 Header 의 메뉴 버튼으로 포커스를 옮긴다. 키보드 포커스가 오면 보인다
- [Layout 16번] 페이지마다 `h1` 하나이고 main 맨 위 페이지 제목이다. Header 의 서비스 이름은 `h1` 이 아니다. 제목 단계는 건너뛰지 않고, 제목이 눈에 안 보이는 화면에도 숨겨서라도 둔다
- [Layout 17번] 같은 앱 안에서 페이지를 옮기면 포커스를 새 페이지 `h1` 으로 옮기고 탭 제목을 바꾼다. 포커스가 간 `h1` 에는 포커스 링을 보이지 않아도 된다. 첫 로드와 같은 페이지 안 앵커 이동에서는 옮기지 않는다
- [Layout 18번] Header 를 화면 위에 붙이면 탭 키나 링크로 간 요소가 Header 밑에 숨지 않게 `scroll-padding-top` 을 Header 높이만큼 둔다. 붙은 Header 는 떠 있는 층이 아니라서 그림자를 두지 않는다. 화면 아래에 붙는 띠(하단 고정 버튼, 결제 요약)도 `scroll-padding-bottom` 을 띠 높이만큼 두어 포커스가 띠 아래로 숨지 않게 한다
- [Layout 21번] 화면 가장자리에 붙는 면(Header, 하단 고정 버튼 영역, `BottomSheet`, `FullPopup`)은 안의 로고, 글, 버튼을 안전 영역 안에 두고, 바탕은 화면 끝까지 채운다. 안전 영역은 노치, 홈 막대, 가로 화면의 양옆 둥근 모서리에 가리지 않는 안쪽 자리이고, CSS 는 `env(safe-area-inset-top)`, `-bottom`, `-left`, `-right` 다. 이 값은 viewport 메타에 `viewport-fit=cover` 가 있어야 들어오고, 없으면 0 이다
- [Layout 24번] 페이지의 `lang` 은 그 페이지 글의 언어다(한국어면 `ko`). viewport 메타에 `maximum-scale` 과 `user-scalable=no` 를 넣지 않는다

### When Changing Defaults

위 표의 「기본값」 줄을 바꿀 때 지키는 조건이다. 조건 자체는 규칙이다.

- [Layout 9번] 내용 상자 최대 폭 `page-max-width` 는 기본값이라 화면마다 바꿀 수 있다. 가장자리 줄(규칙)은 그대로 지킨다

이 절이 정하지 않는 것: 컴포넌트 높이와 모서리(Shapes), 쌓임 순서(Elevation & Depth), 블록을 쌓고 늘어놓는 코드 짜는 법(쌓기는 뒤 블록 margin-top, 나열은 부모 gap).

## Elevation & Depth

깊이는 딤과 면 색으로 만들고, 그림자는 딤 없이 뜨는 것의 경계에만 쓴다. 딤은 팝업 뒤 화면을 어둡게 덮는 막이다.

| 자리 | 그림자 | 반투명 테두리 | 딤 |
| --- | --- | --- | --- |
| `Popup` 다섯(Components 절) | 없음 | `{colors.line.floating}` | `{colors.layer.overlay}` |
| `Select` 목록, `Datepicker` | `{elevation.shadow-floating}` | `{colors.line.floating}` | 없음 |
| `Tooltip`, `Toast`(반전 면) | `{elevation.shadow-floating}` | 없음(보이지 않는 투명 테두리만, [Elevation 1번]) | 없음 |

- [Elevation 1번] 그림자는 한 겹, 순수 검정이다. 반전 면(`Tooltip`, `Toast`)은 보이는 테두리 없이 그림자 혼자 경계를 맡고, 투명 테두리 1px 을 함께 둔다([Accessibility 17번]). 딤 없이 뜨는 `Select` 목록과 `Datepicker` 는 그림자와 반투명 테두리가 함께 맡는다. 다크에서는 그림자만으로 목록 가장자리가 바탕과 구별되지 않는다
- [Elevation 2번] 딤이 깔리는 것은 그림자 없이 딤과 면 색, 반투명 테두리로 띄운다
- [Elevation 3번] 딤은 검정 50% 하나이고 라이트와 다크가 같다. 약한 딤은 없다
- [Elevation 5번] 배경 흐림은 옵션이고 기본은 꺼짐이다. 켜면 semantic token `overlay-blur` 가 `blur-1` 을 가리켜 딤 아래를 흐리고 딤은 그대로다
- [Elevation 7번] 흐린 면 위에 글자를 두지 않는다
- [Elevation 8번] 투명도 줄이기(`prefers-reduced-transparency: reduce`)나 움직임 줄이기(`prefers-reduced-motion: reduce`)에서는 킷 CSS 가 흐림을 끄고 딤만 남긴다. 프로젝트가 끌 수 없다
- [Elevation 9번] 면 층은 다섯이다. `{colors.layer.basement}`(「낮은 면」이라고 부른다), `{colors.layer.default}`, `{colors.layer.floating}`, `{colors.layer.inverse}`, `{colors.layer.overlay}`. 숫자 레벨(elevation 1~5)은 두지 않는다
- [Elevation 10번] 쌓임 순서는 나중에 연 것이 위이고, 겹친다고 z-index 를 올리지 않는다. 토스트는 대화 상자보다 위다
- [Elevation 11번] 안에서 스크롤되는 상자(팝업 본문, 셀렉트 목록, 표)는 아래에 내용이 더 있으면 아래쪽 끝에 상자 면 색이 위로 갈수록 옅어지는 그라디언트를 둔다. 열자마자라도 둔다. 끝까지 내리면 사라진다. 높이는 48px 이다. 위쪽 끝은 스크롤되었을 때만 1px 선을 둔다

다크 `shadow-1`~`3` 은 라이트와 같은 크기에 검정 50%, 68%, 80% 다. 떠 있는 면(`colors.layer.floating`)은 위쪽 밝은 1px 선을 받고, 그림자 없는 대화 상자도 받는다. 반전 면(툴팁, 토스트)은 받지 않는다.

이 절이 정하지 않는 것: 뜨고 지는 움직임(Motion), 어느 팝업을 쓰나([Hierarchy 14번] 과 [Hierarchy 15번], 나머지는 페이지 구조).

## Shapes

모서리는 높이에서 계산식으로 셈하지 않고 두 층에서 고르며, 컴포넌트 크기만 모서리 값을 가른다.

1. scale token `radius-1`~`10`(머리 YAML)
2. semantic token: 컴포넌트 이름 꼴([Overview 5번]). 이 파일에는 한 줄에 나란히 놓이는 컴포넌트의 이름만 둔다. `button.small.radius`, `icon-button.small.radius`(6), `button.medium.radius`, `icon-button.medium.radius`, `textfield.medium.radius`, `select.medium.radius`(8), `button.large.radius`, `icon-button.large.radius`, `textfield.large.radius`, `select.large.radius`(10). CSS 변수는 `--nui-button--medium-radius` 꼴이다. 크기별 값 6, 8, 10 은 높이 40, 48, 56 에 맞춘 2026-11-06 결정 그대로다

semantic token 은 scale token 하나를 가리킨다. 킷 컴포넌트는 semantic token 을 걸고 scale token 을 직접 걸지 않는다. 프로젝트 화면은 scale token(`radius-1` 에서 `radius-10`, `full`, `circle`)에서 고른다. 그 밖의 컴포넌트 모서리 이름과 값은 그 컴포넌트의 설계 글에 있다(Components 머리 문단). 값을 고치는 차례는 [Layout 3번] 과 같다.

- [Shapes 1번] semantic token 의 옵션 자리는 크기 축만 둔다. 상태(hover, disabled)로 모서리를 바꾸지 않는다
- [Shapes 2번] 여러 컴포넌트의 모양을 한 번에 고르는 묶음(모양 프리셋)은 없다
- [Shapes 3번] 알약과 원은 따로 둔 두 값에서 고른다. 알약은 `full`, 정사각 원은 `circle`(50%)이고, 둘 다 scale token 열 단 밖 값이다. `circle` 은 형식 검사가 `%` 단위를 받지 않아 머리 값 목록에 두지 않는다
- [Shapes 6번] 모서리는 상자가 클수록 크고, 화면 위에 뜨는 큰 판끼리는 같다

### Heights and Borders

| 자리 | 값 |
| --- | --- |
| 높이 scale | `{sizes.height-1}` 24, `{sizes.height-2}` 32, `{sizes.height-3}` 36, `{sizes.height-4}` 40, `{sizes.height-5}` 48, `{sizes.height-6}` 56 |
| 누르는 칸 scale | `{sizes.target-1}` 40 × 40, `{sizes.target-2}` 44 × 44. 이름 하나가 높이와 폭 한 세트다 |
| 버튼 | `button.small.height` 40(`height-4`), `button.medium.height` 48(`height-5`, 기본), `button.large.height` 56(`height-6`). 글 버튼(`text`)은 높이를 잡지 않는다([Accessibility 2번]) |
| 입력, 셀렉트 | `textfield.medium.height`, `select.medium.height` 48(`height-5`, 기본), `textfield.large.height`, `select.large.height` 56(`height-6`). 하한은 44 이고, 누르는 칸 기준 `{sizes.target-2}` 에서 온 값이다 |
| 아이콘 버튼 | `icon-button.small.size` 40(`height-4`), `icon-button.medium.size` 48(`height-5`), `icon-button.large.size` 56(`height-6`). 정사각이라 가로와 세로가 같고, 같은 크기 버튼과 높이가 같다. 글 바로 옆에 붙는 `inline` 은 24(`height-1`)이고 `text` 단계만 쓴다([Accessibility 2번]) |
| 테두리 | `borders.width-1`, `width-2` |
| 포커스 링 | 언제나 전체가 보이게 `outline` 으로 그린다. 그림자로 그리지 않는다. 두께는 모든 요소에서 2px(`{focus.width}`)이고, 요소 밖으로 2px(`{focus.offset}`) 띄운다. 틈은 비워 두어 링이 놓인 면이 보인다. 링 색은 `{colors.line.focus}`(반전 면 위 `{colors.line.focus-on-inverse}`, 색을 채운 면과 사진 위는 그 면 위 글자색, 오류 입력 칸 `{colors.status.danger.line}`)다. 두께와 거리 값은 머리 YAML `focus` 묶음 |

상태가 바뀌어도 테두리 두께를 바꾸지 않는다.

높이, 모서리, 아이콘, 누르는 칸에 적은 px 은 표기이고, 킷에는 16px 을 1rem 으로 셈해 rem 으로 넣는다. 테두리와 포커스 링은 px 그대로 둔다. 완전히 둥근 모서리 `full` 도 px 그대로다.

킷 컴포넌트의 높이, 폭, 누르는 칸, 자기 치수는 컴포넌트 이름 semantic token(`button.medium.height`, `checkbox.target` 꼴, [Overview 5번])을 쓴다. 높이와 자기 치수는 높이 scale token 하나를 가리키고(`button.small.height` → `height-4`, `button.medium.height` → `height-5`, `button.large.height` → `height-6`, 입력과 셀렉트도 같은 크기에 같은 scale token), 누르는 칸은 누르는 칸 scale token 하나를 가리킨다. `target-*` 하나는 높이와 폭 한 세트라 `target-1` 은 40 × 40, `target-2` 는 44 × 44 다. 위 표에 없는 컴포넌트 치수의 이름과 값은 그 컴포넌트의 설계 글에 있다(Components 머리 문단). 레이어 팝업의 최대 너비와 높이는 [Layout 25번] 이다. 값을 고치는 차례는 [Layout 3번] 과 같다. 프로젝트 화면은 보이는 높이를 `height-1` 에서 `height-6` 에서(`height: var(--nui-height-5)`), 누르는 칸을 `target-1` 과 `target-2` 에서 고른다. 누르는 칸은 고른 이름 하나를 `min-width` 와 `min-height` 에 함께 쓴다(`min-width: var(--nui-target-2); min-height: var(--nui-target-2)`). 정사각 상자는 높이를 `height-*` 에서 고르고 `aspect-ratio: 1` 로 폭을 맞춘다. 40 은 `height-4` 와 `target-1` 두 이름에 있다. 보이는 높이면 `height-4`, 누르는 칸이면 `target-1` 이다. 아이콘 크기는 `size-icon-1` 에서 `size-icon-3` 에서 고른다([Icons 2번]). `height-1` 과 `size-icon-3` 은 둘 다 24 지만, 상자 치수는 `height-*`, 아이콘 글자 모양은 `size-icon-*` 이다. 새 값은 끝 번호 다음으로만 더한다.

- [Shapes 4번] 버튼과 입력이 한 줄에 놓이면 둘 다 medium(`button.medium.height`, `textfield.medium.height`)이다. 보이는 높이와 누르는 칸(`{sizes.target-2}` 44 이상)은 따로 센다
- [Shapes 5번] 겹친 상자의 안쪽 모서리는 바깥 모서리에서 안쪽 여백을 뺀 값이다. 그 값이 scale token 사이면 가까운 아래 scale token 을 쓴다. 안쪽 여백이 바깥 모서리와 같거나 더 넓으면 뺀 값이 0 이하라 이 셈을 쓰지 않고, 안 상자는 자기 모서리 값을 쓴다(대화 상자 안 버튼)
- [Shapes 7번] 입력 칸, 셀렉트, 여러 줄 입력은 크기가 같으면 모서리와 글의 왼쪽 시작 선이 같다
- [Shapes 8번] 체크박스, 라디오, 스위치는 라벨과의 사이가 같고, 체크박스와 라디오는 상자 크기도 같다

이 절이 정하지 않는 것: 포커스 링 색(Colors), 누르는 칸(Accessibility).

## Components

컴포넌트는 이 파일의 토큰과 규칙, 그리고 그 컴포넌트의 설계 글로 짓는다. 이 파일은 여러 컴포넌트가 같은 답을 써야 하는 것만 정하고, 컴포넌트마다 값은 그 컴포넌트의 설계 글에 있다. 설계 글에서는 맨 앞 「값」 표만 맞다. 그 표의 값은 그 컴포넌트를 그리기 시작할 때의 출발값이고, 그려 보고 바꾸면 설계 글을 먼저 고친다([Layout 3번]). 설계 글은 이 저장소에 없다. 컴포넌트를 버전 1로 짓거나 고치는 일에는 디자인하는 쪽이 그 컴포넌트의 확정한 값을 함께 넘긴다. 넘겨받은 값이 없으면 지금 코드의 값을 그대로 두고, 짐작해 채우지 않는다. Header, nav, 표, 카드, 칩, 스켈레톤은 설계 글도 아직 없다.

지금 킷의 컴포넌트는 아래와 같고, 앞으로 더 늘어난다. 더하면 이 목록에 잇는다. Accordion, Button(ButtonLink, IconButton, ButtonGroup), Checkbox, Datepicker, Field, Icon, Popup(Alert, Confirm, LayerPopup, BottomSheet, FullPopup), Radio, Select, Switch, Textarea, Textfield, Toast, Tooltip.

### Constraints

- [Components 1번] size 기본은 medium 이다. 너비는 컴포넌트가 정한다. variant 가 테두리 두께를 덮지 않는다
- [Components 4번] 딤 없이 뜨는 것의 그림자는 semantic token `shadow-floating` 을 쓴다. 이 이름은 `shadow-1`~`3` 가운데 하나를 가리키고, 그림자를 없애지 않는다

이 절이 정하지 않는 것: prop 이름과 동작(킷 문서와 타입), 버튼 단계(Hierarchy), 표 화면에서 표에 딸린 동작을 놓는 자리(페이지 구조).

## Do's and Don'ts

컴포넌트를 짤 때와 화면을 만들 때 잘 어기는 규칙만 추렸다.

### Do

- [Do 1번] 색은 semantic token(`{colors.bg.brand}`)으로 고른다. 브랜드 색을 따라 바뀐다
- [Do 2번] 화면 간격은 scale token `space-*` 에서, 킷 컴포넌트 안 간격은 컴포넌트 이름 semantic token([Layout 3번])에서 고른다. 13px, 20px 같은 날값은 층 관계를 깬다
- [Do 5번] 킷 컴포넌트 바깥 간격은 놓는 쪽의 클래스가 준다. 컴포넌트는 자기가 놓일 자리를 모른다
- [Do 6번] 상태는 색과 함께 글이나 아이콘으로 알린다. 빨간 테두리만으로는 색약이면 놓친다
- [Do 7번] 라벨은 `Field` 라벨로 단다. placeholder 는 입력하면 사라진다
- [Do 8번] 있는 컴포넌트를 다시 만들지 않는다. 새 컴포넌트 안에서도, 화면에서도 `Button` 같은 있는 컴포넌트를 쓴다. 다시 만든 것에는 상태와 접근성이 빠진다
- [Do 9번] 사소한 삭제는 바로 지우고 `Toast` 「되돌리기」를 단다. 확인 창은 되돌릴 수 없는 일 몫이다
- [Do 10번] 누르는 동안 브랜드 글자와 링크는 `{colors.text.brand-strong}` 으로, 보조 글자는 `{colors.text.secondary-strong}` 으로 바꾼다. 두 이름은 어떤 브랜드 색에서도 누른 면 위 4.5:1 을 넘는다

### Don't

- [Don't 1번] 브랜드 채움 버튼과 검정 채움 버튼을 한 화면에 두지 않는다. `solid` 는 하나, 나머지는 `soft`, `line` 이다
- [Don't 2번] 버튼 셋을 한 줄에 두지 않는다. 넘치면 아이콘 버튼이나 더보기로 접는다
- [Don't 3번] hover 를 그림자, 떠오름, 투명도로 보이지 않는다. hover 는 같은 색조에서 10번부터 시작하는 별도 토큰이다([Colors 9번])
- [Don't 4번] 킷 컴포넌트 면에 그라디언트를 쓰지 않는다. 킷 면은 단색이다 (막음). 예외는 안에서 스크롤되는 상자의 아래쪽 끝 하나다([Elevation 11번]). 화면의 그라디언트는 [Colors 12번]
- [Don't 7번] 토큰이 없는 값을 지어내지 않는다. 일을 맡긴 사람에게 가장 가까운 토큰을 쓸지 묻는다
- [Don't 8번] 화면 이동, 닫기, 뒤로에 확인 창을 띄우지 않는다. 습관이 되면 확인 창이 힘을 잃는다. 사용자가 쓴 내용이 사라질 때만 띄운다. 쓴 것이 없거나, 저장해 두었다가 다시 열 때 되살리면 띄우지 않는다 (사람)
- [Don't 9번] 누른 면(`{colors.bg.pressed}`, 끝이 `-soft-pressed` 인 면) 위에 `{colors.text.brand}`, `{colors.text.link}`, `{colors.text.secondary}` 를 쓰지 않는다. 누른 면은 글자와 밝기가 더 가까워서 브랜드 색에 따라 4.5:1 에 못 미친다. 대신 쓸 이름은 [Do 10번] (사람)
- [Don't 10번] 픽토그램의 뜻을 포인트 색 `{colors.text.icon-brand}` 로만 그리지 않는다. 포인트 색을 지워도 뜻이 통해야 한다. 밝은 브랜드 색은 흰 바탕에서 거의 보이지 않는다 (사람)

이 절이 정하지 않는 것: 값. 줄마다 값은 앞 절이 정한다.

## Accessibility

접근성 바닥은 철학의 1번이라, 이 절의 줄은 모두 「반드시」다.

이 절의 규칙은 KRDS 접근성 기준(2025-08 판)과 WCAG 2.2 AA 를 함께 따른다. KRDS 는 WCAG 2.1 을 따르고, WCAG 2.2 AA 는 2.1 AA 에 새 기준(포커스 가림 2.4.11, 끌기 동작 2.5.7, 누르는 크기 2.5.8 같은 것)을 더한 것이다. 누르는 크기 하한 24 처럼 KRDS 에 없는 값은 WCAG 2.2 에서 온다. 팀 기준 누르는 칸 44 는 WCAG 2.2 의 2.5.5 Target Size (Enhanced)(누르는 크기, 강화) AAA 기준이라, 누르는 크기에서는 팀이 AA 를 넘는다. KRDS 에 못 미치는 자리 넷은 Known Gaps 에 적는다.

- [Accessibility 1번] 대비: 글자 4.5:1, UI 요소 3:1(비활성 글자는 [Colors 8번]). 읽기 전용 칸도 포커스를 받아 비활성 칸의 예외에 들지 않는다. 다만 라벨과 안의 글이 칸이 있음을 알려 주므로 테두리는 3:1 을 지키지 않아도 되고(WCAG 1.4.11 설명 글), 안의 글은 4.5:1 을 지킨다. 입력 칸의 흐린 안내 글(placeholder)도 글자라 4.5:1 이다. 브랜드 색 검사가 킷이 함께 쓰는 색 짝을 모두 재서 못 미치는 브랜드 색을 막는다([Colors 13번]). 프로젝트가 직접 고른 짝은 검사가 재지 않아 화면을 만드는 사람이 잰다 (막음)
- [Accessibility 2번] 누르는 크기: 가로와 세로 모두 44 는 팀 기준이고 24 는 예외 없는 팀 하한이다. 킷 컴포넌트는 `checkbox.target` 같은 semantic token 이 `{sizes.target-2}`(44 × 44, 높이와 폭 한 세트)를 가리키고, 프로젝트 화면은 `{sizes.target-2}` 를 바로 쓴다. WCAG 2.5.8 의 예외 조항을 이 하한에 쓰지 않는다. 체크박스, 라디오, 스위치는 보이는 크기가 더 작아도 누르는 칸은 44 다. 아이콘만인 버튼(`IconButton`)의 누르는 칸은 아이콘 크기와 상관없이 정한다. 모바일 Header(페이지 바깥 상자 폭 768 미만, [Layout 1번] `md` 아래) 안의 아이콘 버튼(뒤로 가기, 검색, 메뉴)은 40 × 40 이 기본이다(`{sizes.target-1}`). 바깥 상자 폭 768 이상의 Header 와 Header 밖의 아이콘 버튼은 44 × 44 가 기본이고, 예외로 40 × 40 까지 허용하며 40 은 까닭을 남기고 쓴다. 예외가 하나 더 있다. 글 줄 안의 작은 아이콘 버튼은 24 × 24 다. 글 줄 안이란 버튼이 글과 같은 줄에 있고 그 글 바로 옆에 붙는 자리이며, 펼침, 정보, 도움말처럼 그 글에 딸린 것만 든다(가격 옆 펼침, 「무료배송」 옆 정보 툴팁). 여기에 40 을 두면 줄 높이를 넘는다. 아이콘은 24 칸 정가운데에 두고, 24 는 하한이라 더 줄이지 않는다. 줄 끝이나 칸 모서리에 따로 선 아이콘(찜, 공유, 닫기, 꺾쇠)과 Header 안 버튼은 글 줄 안이 아니다. 누르는 칸 scale token 에 24 가 없어 정사각 상자 값 `{sizes.height-1}` 로 적는다. 아이콘 버튼을 나란히 둘 때는 누르는 칸끼리 겹치지 않게 둔다. 면도 테두리도 없는 글 버튼(`text`)과 문장 안 링크는 높이를 잡지 않고, 위아래 여백을 더해 누르는 높이를 24 이상으로 둔다. 메뉴와 탭은 글만 있어도 44 다. 40 × 40, 24 × 24, 글 버튼과 링크의 높이 24 는 KRDS 의 44 × 44 권장 아래라 Known Gaps 에 적는다
- [Accessibility 3번] 포커스는 반드시 보인다(예외 [Layout 17번]). 포커스 링은 언제나 전체가 보이게 그린다. 모양은 Shapes 절 포커스 링, 색은 Colors 절 포커스 표시다. 링은 전환 없이 바로 나타나고 사라진다
- [Accessibility 4번] 색만으로 정보를 전하지 않는다. 본문 문장 안 링크와 글 버튼에는 밑줄을 함께 둔다. 메뉴, 목록, 면이나 테두리가 있는 버튼처럼 자리나 모양으로 누르는 것임을 아는 곳은 밑줄이 없어도 된다
- [Accessibility 5번] 폼에는 라벨을 단다. 아이콘만인 컨트롤에는 접근 이름(`aria-label`)을 단다. 보이는 글이 있는 컨트롤에는 `aria-label` 을 덧달지 않는다. 보이는 글만으로 뜻이 모자라 덧달아야 하면 보이는 글을 이름 맨 앞에 그대로 두고 뒤에 덧붙인다(「자세히」 → 「자세히: 배송 안내」). 음성으로 조작하는 사람이 보이는 낱말을 말해 그 컨트롤에 닿아야 해서다(WCAG 2.5.3 Label in Name(이름 속 라벨)). 버튼 글의 꼴은 [Writing 3번]
- [Accessibility 6번] 세로 쌓기로 버튼 차례가 바뀌면 DOM 차례도 바꾸어 Tab 과 화면 낭독기 차례를 보이는 차례와 맞춘다
- [Accessibility 7번] 1초에 3번 이상 깜빡이거나 번쩍이는 것을 두지 않는다
- [Accessibility 8번] 팝업, 목록, 메뉴를 닫으면 포커스를 연 요소로 돌려준다
- [Accessibility 9번] 출시 전에 대비를 테마(라이트, 다크), 바탕 면, 상태(기본, hover, 눌림, 비활성, 오류) 짝마다 잰다. 4.5:1 에 가까운 짝(기본 브랜드 색에서 상태 글자 4.52~4.56:1, 다크 hover 4.55:1. 다른 브랜드 색에서는 더 가까울 수 있다)은 값을 바꿀 때마다 다시 잰다
- [Accessibility 10번] 글자 200% 확대와 320 CSS px 폭(1280 화면 400% 확대)에서 가로 스크롤 없이 글이 잘리지 않는다
- [Accessibility 11번] 출시 전에 키보드만으로, 그리고 화면 낭독기와 그 짝 브라우저 넷(macOS VoiceOver 와 Safari, Windows NVDA 와 Chrome, iOS VoiceOver 와 Safari, Android TalkBack 과 Chrome)으로 실제로 써 보며 짝마다 포커스 차례와 접근 이름을 확인하고, 시험한 짝을 적는다. 낭독기는 짝 브라우저에서만 돌린다(짝이 아니면 찾은 문제가 화면 탓인지 짝 탓인지 가를 수 없다). 시험의 목표는 화면 낭독기 사용자의 경험을 흉내 내는 것이 아니라 사용을 가로막는 코드 문제를 찾는 것이다(web.dev 강좌 「not to emulate the experience of a screen reader user」(화면 낭독기 사용자의 경험을 흉내 내는 것이 아니다))
- [Accessibility 12번] 글을 줄이거나 잘라도 전체 글을 볼 길을 둔다
- [Accessibility 13번] 값을 고르거나 바꾼 것만으로 화면을 넘기거나 제출하지 않는다(WCAG 3.2.2). 넘기는 일은 버튼이나 링크가 한다. 누르면 바로 넘어가는 목록은 라디오가 아니라 버튼이나 링크로 짓는다. 같은 화면 안에서 목록을 거르거나 스위치를 켜는 것은 바로 바뀌어도 된다
- [Accessibility 14번] 「되돌리기」가 든 `Toast` 는 시간이 지나도 스스로 닫히지 않는다(WCAG 2.2.1). 사용자가 페이지를 옮기거나 떠나면 닫힌다
- [Accessibility 15번] 마우스를 올려야만 보이는 글과 버튼을 두지 않는다. 손가락으로 누르거나 키보드로 가도 같은 것이 보인다
- [Accessibility 16번] 글은 그림에 넣지 않고 글자로 둔다(WCAG 1.4.5). 배너처럼 그림과 글이 함께면 그림 위에 글자를 얹는다. 로고와, 글이 그림의 일부인 사진, 화면 갈무리, 도표는 예외다
- [Accessibility 17번] 강제 색 모드(윈도우에서 「대비 테마」를 켠 상태)에서는 바탕색과 그림자가 사라진다. 켬과 끔, 선택, 떠 있는 것의 경계를 바탕색이나 그림자로만 그리지 않고 테두리나 표시가 함께 남게 한다. 평소에 보이지 않아야 하면 투명 테두리로 둔다
- [Accessibility 18번] 사용자 본인의 이름, 이메일, 전화번호, 주소, 생일, 아이디, 비밀번호, 카드 정보를 받는 칸에는 무슨 값인지 `autocomplete` 로 적는다(WCAG 1.3.5). 같은 일을 하는 동안 이미 받은 값은 다시 치게 하지 않고 채워 두거나 고르게 한다(WCAG 3.3.7)
- [Accessibility 19번] 안에서 스크롤되는 상자(긴 팝업 본문, 넓은 표)에 포커스를 받을 요소가 없으면 상자에 `tabindex="0"` 을 단다. Safari 는 이런 상자에 스스로 포커스를 주지 않아 키보드로 끝까지 읽을 수 없다
- [Accessibility 20번] 뜻이 있는 그림에는 무엇이 보이는지 한 구절로 대체 텍스트를 단다. 「사진」, 「이미지」 같은 말과 파일 이름은 넣지 않는다. 그림만 든 버튼과 링크는 그림의 생김새가 아니라 하는 일이나 가는 곳을 적는다. 꾸밈 그림은 비운다([Layout 12번])

이 절이 정하지 않는 것: 컴포넌트마다의 ARIA 짜임(킷 문서와 타입), 움직임 줄이기(Motion).

## Motion

움직임은 짧게 끝나고, 퇴장이 등장보다 짧다.

- [Motion 1번] CSS 시간은 300ms 를 넘지 않는다. 킷 저장소의 토큰 검사가 막는다. 2초 넘게 이어지는 움직임은 없다(예외 스피너와 스켈레톤). 움직임 줄이기에서 이 둘은 [Motion 16번] 맥박이다. 두 반복의 주기는 시간 토큰이 아니라 초 값이다 (막음)

| 자리 | 시간 등장 / 퇴장 | 곡선 등장 / 퇴장 |
| --- | --- | --- |
| 색 전이(hover, 눌림 색, 입력 테두리, 체크와 스위치 색) | `feedback` | `color` |
| `Select` 목록, `Datepicker`, 메뉴 | `floating-enter` / `floating-exit` | `enter-emphasized` / `exit` |
| `Alert`, `Confirm`, `LayerPopup`(페이드와 배율) | `overlay-enter` / `overlay-exit` | `enter-emphasized` / `exit` |
| `FullPopup`, 드로어 | `overlay-enter` / `overlay-exit` | `drawer` / `exit` |
| `Accordion` 높이 | `duration-5` / `duration-4` | `expand` / `exit` |

킷 컴포넌트는 위 표의 semantic token 을 쓴다. 표에 없는 툴팁과 토스트의 시간은 그 설계 글에 있고, 곡선은 [Motion 2번] 과 같다. 프로젝트 화면의 움직임 시간은 scale token `duration-1` 에서 `duration-6` 에서 고른다. 곡선과 배율은 scale token 이 없어 화면도 위 이름 가운데 고른다.

- [Motion 2번] 화면 위로 뜨는 것은 모두 `enter-emphasized` 로 들어온다. 가로로 밀려 나오는 패널만 `drawer` 다
- [Motion 3번] 가장자리에 붙은 면은 그 가장자리에서 나오고 그쪽으로 들어간다
- [Motion 4번] 뜨는 것의 시작 배율은 `enter-floating` 이다. 대화 상자(`Alert`, `Confirm`, `LayerPopup`)의 시작 배율은 설계 글에 있고, 가장자리에서 나오는 면은 배율을 쓰지 않는다
- [Motion 5번] 시작점은 연 버튼 쪽이고 `Alert`, `Confirm`, `LayerPopup` 만 가운데다
- [Motion 6번] `Select` 목록과 `Datepicker` 는 열리는 쪽에서 8px 떨어져 시작한다
- [Motion 7번] 눌림 배율: 면 없는 요소 `press-bare`, 작은 요소 `press-small`, 중간 `press-medium`, 큰 요소 `press-large`. 버튼의 눌림은 버튼 설계 글이 정한다
- [Motion 8번] 딤과 흐림은 패널의 시간, 곡선, 스프링을 그대로 따른다
- [Motion 11번] 끌어서 닫는 면은 닫기 버튼, 딤 누르기, Esc 로도 닫힌다
- [Motion 12번] 움직이는 속성은 transform 과 opacity 다(예외 아코디언 높이). 움직이는 도중에 반대 입력(열리는 중 닫기, 닫히는 중 다시 열기)이 오면 끝을 기다리지 않고 지금 값에서 되돌아간다. 반복되는 것에 keyframes 를 쓰지 않는다([Motion 1번] 예외 둘은 빼고)
- [Motion 19번] 닫히기 시작한 팝업, 목록, 메뉴 안은 닫히는 동안 눌리지 않는다. 마우스, 손가락, 키보드 모두 같다
- [Motion 14번] 하루 100번 넘게 보는 것은 움직이지 않는다

### Reduced Motion

- [Motion 15번] 위치, 크기, 회전 변화만 빼고 받은 시간과 곡선 그대로 페이드한다. 0(바로 나타남)으로 두지 않는다
- [Motion 16번] 스피너와 스켈레톤은 회전과 시머 대신 같은 투명도 맥박으로 1초 안팎에 옅어졌다 짙어진다. 가장 옅을 때 opacity 는 0.6 이하다
- [Motion 17번] 배경 흐림은 끄고 딤만 남긴다
- [Motion 18번] 프로젝트 화면에 움직임 줄이기 토글이 있으면 킷도 따른다

이 절이 정하지 않는 것: 시간과 곡선 값(머리 YAML), 움직임 API 이름(킷 문서와 타입).

## Icons

아이콘은 16~24 의 한 색 그림이고 선 꼴(Line)과 채운 꼴(Fill)이 있다. 48 부터는 픽토그램으로 갈린다.

- [Icons 1번] 기본 아이콘은 nui-kit 이 직접 그린 한 벌이다. 채운 꼴은 채울 면이 있는 아이콘에만 둔다. 꺾쇠, 닫기처럼 선만 있는 아이콘과 검색처럼 채우면 다른 것으로 보이는 아이콘은 선 꼴뿐이다. 지금 선 꼴뿐인 것은 17가지다: 검색, 닫기, 꺾쇠 넷, 체크, 로딩, 메뉴, 더하기, 빼기, 뒤로 가기, 오른쪽 화살표, 더보기, 바깥 링크, 내려받기, 새로고침. 먼저 쓸 29가지와 킷이 이미 쓰는 아이콘이 16, 20, 24 로 모두 갖춰질 때까지 킷과 화면은 지금 아이콘 lucide 를 쓰고, 한 화면에 두 세트를 섞지 않는다. lucide 에는 채운 꼴이 없어, 그동안 글 곁은 선 꼴만 쓰고 켜고 끄는 버튼의 켜짐은 같은 아이콘의 안을 채운다. 다른 아이콘을 더할 때도 아래 크기와 선을 따른다
- [Icons 2번] 크기는 16, 20, 24 셋(`{sizes.size-icon-1}` 에서 `size-icon-3` 까지)이고 24 가 끝이다. 선은 크기와 상관없이 1.5 다. 크기마다 따로 그린 파일을 쓰고, 파일 하나를 키우거나 줄여 다른 크기에 쓰지 않는다(줄이면 선도 같은 비로 얇아져서). 화면에 lucide 를 놓는 동안은 그림이 24 하나뿐이라, 선이 든 요소에 `stroke-width: 1.5px` 과 `vector-effect: non-scaling-stroke` 를 걸어 세 크기 모두 1.5 로 맞춘다. 25 에서 47 까지는 두지 않는다
- [Icons 3번] 글 곁 아이콘은 곁 글 크기로 고른다. 글 13~14 에 16, 15~16 에 20, 18~24 에 24 다. 버튼 안 아이콘도 버튼 라벨 크기로 이 표를 따른다. 아이콘만 있는 버튼은 곁 글이 없어 버튼 높이로 고른다. 24 에 16, 40 에 20, 48 과 56 에 24 다. 꼴은 곁 글 굵기로 고른다. 600 이상 글 곁은 채운 꼴, 400 과 500 글 곁은 선 꼴이다. 켜고 끄는 버튼은 켜짐이 채운 꼴, 꺼짐이 선 꼴이다. 이 버튼은 곁 글 굵기로 꼴을 고르는 규칙의 예외라, 곁 글이 600 이상이어도 이 줄이 앞선다. 채운 꼴이 없는 아이콘은 굵은 글 곁이나 켜짐에서도 선 꼴을 쓴다
- [Icons 5번] 뜻을 더하지 않는 아이콘(같은 뜻의 글 곁에 놓인 아이콘)은 `aria-hidden="true"` 로 낭독에서 숨긴다

픽토그램은 48 이상 자리에 놓이는 그림이다. 중립색 본선(`{colors.text.default}`)에 포인트 색 `{colors.text.icon-brand}`(브랜드 9번) 디테일을 더해 그린다. 뜻은 본선이 전하고 포인트는 꾸밈이다([Don't 10번]). 브랜드 색을 바꾸면 포인트도 같이 바뀐다. 알림창 픽토그램의 포인트는 그 알림 뜻의 상태 색이다. 아이콘을 키운 것은 픽토그램이 아니다(Mews 원문 「Pictograms are not a replacement for icons.」(픽토그램은 아이콘을 대신하지 않는다)에서 우리가 풀어 쓴 문장이다).

## Hierarchy

버튼 무게는 색이 아니라 강조 단계 넷으로 가른다.

| 단계 | 쓰는 자리 | 허용 색 |
| --- | --- | --- |
| `solid` | 주 행동 하나 | `primary`, `neutral`, `danger` |
| `soft` | 주 행동 곁에서 다른 일을 하는 둘째 행동 | `neutral`, `primary` |
| `line` | 무르기, 반복되는 자리(목록 행 버튼) | `neutral`, `danger` |
| `text` | 목록과 문장 안, 면 없이 아이콘만 두는 버튼(팝업 닫기, 뒤로 가기) | 넷 모두 |

- [Hierarchy 1번] 색 역할은 넷 `neutral`, `primary`, `secondary`, `danger` 다. 덜 띄울 것은 색이 아니라 단계로 내린다
- [Hierarchy 2번] 표 밖 조합은 막지 않고 개발 경고로 알린다 (알림)
- [Hierarchy 3번] 가장 센 버튼은 색과 관계없이 한 화면에 `solid` 하나다. 딤이 깔린 `Popup` 은 그 안에서 따로 하나로 센다. 딤 없이 뜨는 옆 패널은 페이지와 한 화면이다
- [Hierarchy 5번] 단계가 넷이라고 버튼 넷을 놓지 않는다. 버튼은 둘까지 나란히 둔다
- [Hierarchy 6번] 자주 되풀이되는 버튼일수록 낮은 단계로 둔다
- [Hierarchy 7번] 주 행동에 아이콘이 없으면 곁 버튼에도 두지 않는다
- [Hierarchy 9번] 확인 버튼은 위험한 일일 때만 위험 색을 쓴다

버튼과 따로, 페이지를 덩어리로 짜는 원칙(페이지 칸)은 둘이다. 주 덩어리와 주 행동을 어디 두나는 페이지 구조가 정한다.

1. 브랜드 색은 주 행동과 하나만 도드라질 자리에만 쓴다 (사람)
2. 보이는 차례와 읽는 차례를 맞춘다 (사람)

### Confirm and Delete

- [Hierarchy 13번] 확인 창은 되돌릴 수 없는 일에 띄운다. 만드는 일은 오래 기다리거나, 되돌릴 수 없거나, 서비스 전체를 크게 바꾸거나, 개인정보와 인증에 닿을 때만 띄운다. 습관적으로 누르게 되니 남용하지 않는다 (사람)
- [Hierarchy 14번] 지우는 일의 세기는 세 단이다. ① 되돌릴 수 없고 중요함: `Confirm` danger ② 지울 것을 보며 골라야 함: `BottomSheet` ③ 되돌릴 수 있음: 바로 지우고 `Toast` 에 「되돌리기」 하나(닫히는 때는 [Accessibility 14번])
- [Hierarchy 15번] 딤이 깔리는 팝업은 짧고 시작과 끝이 분명한 일에만 쓴다. 반복하는 일은 페이지에서, 급하지 않은 알림은 토스트로 한다. 팝업은 한 겹을 권장한다

이 절이 정하지 않는 것: 버튼 색 값(Colors), 버튼 글(Writing).

## Writing

화면 글은 킷 컴포넌트 글이든 프로젝트 화면 글이든 아래를 따른다. 이 절은 화면에 보이거나 낭독되는 글에만 적용하고, 이 파일 같은 문서 글에는 적용하지 않는다. 예문과 날짜, 시간, 수 표기 표, 쓰지 않는 말 목록은 이 절 끝 Writing Examples 다. 합니다체나 높임말이 관례인 프로젝트(공공, 금융, 예약)는 기본 문구를 바꿔 쓰고, 킷 기본값은 그대로 둔다.

- [Writing 1번] 문장으로 끝나는 화면 글은 해요체이고 높임 「시」를 넣지 않는다. 꼭 해야 하는 일은 「해 주세요」, 해 보면 좋은 일은 「해 보세요」로 맺고 「하세요」로는 맺지 않는다
- [Writing 2번] 무엇을 가리키는 이름(버튼 글, 메뉴, 라벨, 숨은 라벨, 상태 이름, 흐린 안내 글)은 명사형에 마침표가 없다. 일어난 일을 알리는 문장은 해요체에 마침표다
- [Writing 3번] 버튼 글은 동사 명사형(「저장」, 「삭제」)이고 「~하기」를 일부러 붙이지 않는다. 한 화면에 지울 것이 둘 이상이면 목적어를 붙인다. 아이콘 버튼의 접근 이름(`aria-label`)도 같은 꼴이다. 보이는 글이 있는 컨트롤의 접근 이름은 [Accessibility 5번] 을 따른다
- [Writing 4번] 「확인」은 알리기만 하는 `Alert` 버튼 하나에만 쓴다. 위험한 확인 버튼은 무엇을 하는지 동사로 쓴다. 예약, 주문, 신청을 취소할지 묻는 창에서는 물러나는 버튼을 「취소」 대신 「닫기」로 쓴다. `Confirm` 이 `tone="danger"` 인데 `confirmLabel` 이 없으면 개발 경고를 낸다 (알림)
- [Writing 5번] 흐린 안내 글은 시키는 말이 아니라 값의 예나 꼴이다. 칸 이름으로 충분하면 비우고, 꼭 지킬 형식과 길이는 칸 아래 도움말에 쓴다
- [Writing 6번] 오류 글은 고칠 길을 먼저 쓴다. 사용자 탓이 아닌 오류는 까닭 한 문장을 앞에 둔다. 사과는 이 오류에서만 해도 된다. 감탄사와 「저희」는 쓰지 않는다
- [Writing 7번] 컴포넌트 안 빈 목록은 무엇이 없나 한 문장이고 버튼을 두지 않는다. 프로젝트 빈 화면은 무엇이 없나, 다음 할 일, 그 일을 하는 버튼 하나다
- [Writing 8번] 부정문 대신 할 수 있는 일을 쓰고, 능동문으로 쓴다. 프로젝트가 다른 날짜 꼴을 쓰면 킷 기본값은 두고 그 프로젝트의 글 규칙에 꼴 한 줄을 적는다
- [Writing 9번] 줄임말과 영문 약어는 풀어 쓴다. 바꿔 쓸 말은 아래 Writing Examples 다
- [Writing 10번] 필수 칸을 점으로 표시한 폼은 맨 위에 그 뜻을 한 줄로 적는다(「점(●)이 있는 칸은 꼭 채워 주세요.」). 한 서비스 안에서는 필수를 표시하거나 선택을 표시하거나 한 가지만 쓴다


### Writing Examples

Writing 절 규칙의 예문과 표기 표다. 프로젝트에서 나온 새 예문은 Iteration Guide 6번처럼 그 프로젝트의 글에 먼저 적는다.

| 자리 | 쓰는 꼴 | 쓰지 않는 꼴 |
| --- | --- | --- |
| 버튼 글 | 「저장」, 「삭제」, 「보내기」, 지울 것이 둘 이상이면 「댓글 삭제」 | 「저장하기」, 「동의합니다」 |
| 알리기만 하는 `Alert` 버튼 | 「확인」 | |
| 위험 확인 버튼 | 「삭제」, 「탈퇴」처럼 하는 일 | 「확인」 |
| 「예약을 취소할까요?」 창의 버튼 둘 | 「닫기」, 「예약 취소」 | 「취소」, 「예약 취소」 |
| 흐린 안내 글 | 「예: 서울 강남구」, 「name@example.com」, 「2026.03.31」, 고르는 칸은 비우거나 「선택」 | 「지역을 입력하세요」 |
| 기본 문구(이름) | 「불러오는 중」, 「날짜 선택」 | 「불러오는 중...」, 「날짜 선택하기」 |
| 부탁하고 권하는 말 | 「입력해 주세요」, 「다시 시도해 보세요」 | 「입력하세요」, 「입력해주세요」 |
| 사용자가 고칠 오류 | 「8자 이상 입력해 주세요.」 | 「비밀번호 형식 오류」 |
| 사용자 탓이 아닌 오류 | 「지금 연결이 불안정해요. 잠시 뒤 다시 시도해 주세요.」 | 「앗! 저희 서버에 문제가 생겼어요!!」 |
| 컴포넌트 안 빈 목록 | 「고를 수 있는 항목이 없어요.」, 「‘서울’과 맞는 항목이 없어요.」 | 「선택 가능한 항목이 없습니다」 |
| 프로젝트 빈 화면 | 「아직 저장한 글이 없어요.」 + 버튼 「글 쓰기」 | |
| 탭 제목 | 「페이지 제목 - 서비스 이름」(사이 기호는 서비스가 고름) | |

표기 표:

| 무엇 | 자리 | 꼴 |
| --- | --- | --- |
| 날짜 | 입력 칸(날짜 고르기, 표의 날짜 열) | 「2026.03.31」(0 채움, 마지막 점 없음, `displayFormat` 기본 `yyyy.MM.dd`) |
| 날짜 | 글 안(안내, 오류, 카드의 날짜 줄) | 「2026. 3. 31.」 |
| 기간 | 모든 자리 | 「2026.03.01 - 2026.03.31」 |
| 시간 | 모든 자리 | 「오후 9:41」(12시간제) |
| 지난 시간 | 알림, 댓글, 후기처럼 얼마나 됐는지가 궁금한 자리 | 「방금 전」, 「3분 전」, 「5시간 전」, 「6일 전」. 7일부터는 날짜 「2026. 3. 31.」. 결제나 예약처럼 정확한 때가 필요한 자리는 처음부터 날짜와 시간 |
| 큰 수 | 정확한 값(금액, 수량) | 「12,300」 |
| 큰 수 | 크기만 알면 되는 자리(조회수, 좋아요) | 「1.2만」 |

화면 글에 쓰지 않는 말: 기술 용어(「토글」, 「에러」), 축약어와 은어, 감탄사(「앗」, 「이런」), 「저희」, 「여기를 누르세요」, 겹친 느낌표.

줄임말과 영문 약어는 풀어 쓴다([Writing 9번]). 「PW」는 「비밀번호」, 「FAQ」는 「자주 묻는 질문」, 「ETA」는 「도착 예정 시각」이다. 프로젝트에서 자주 나오는 줄임말의 짝도 그 프로젝트의 글에 먼저 적는다.

## States

화면 상태는 넷이다. 빈 화면, 로딩, 오류, 권한 없음이고, 없는 페이지와 서버 오류는 오류 안의 갈래다. 덩어리는 본문 안에서 따로 불러오고 따로 실패하는 한 묶음(카드, 표, 목록 하나)이다. 빈 화면, 오류, 권한 없음은 한 꼴(그림, 제목, 설명, 버튼 차례)을 쓰고, 그 꼴과 자리, 로딩 시간의 기본값은 페이지 구조 단계에서 정한다. 아래 규칙은 바꾸지 않는다.

- [States 1번] 상태가 바뀐 것을 낭독기에 알린다. 불러오는 동안 덩어리 안에 숨은 글 「불러오는 중」을 `aria-busy` 와 함께 두고, 끝나 비었거나 실패하면 미리 둔 알림 영역에 한 문장을 낸다. 페이지를 못 보는 상태(없는 페이지, 권한 없음)는 상태 꼴 제목이 `h1` 이다. 「다시 시도」를 누르면 포커스를 덩어리 제목으로 옮기고, 또 실패하면 새 「다시 시도」로 옮긴다
- [States 2번] 상태 꼴에는 오류여도 위험 색을 쓰지 않는다. 위험 색만 아니면 그림 색은 디자인할 때 고른다. 픽토그램이어도 같다
- [States 3번] 상태 꼴 그림은 장식이라 `aria-hidden="true"` 다
- [States 4번] 권한이 없어 못 하는 행동은 비활성 버튼 대신 숨기고 까닭 한 줄을 둔다. 제출 버튼은 숨기지 않는다. 필수 칸이 하나라도 비어 있으면 비활성이고, 모두 차면 활성이다. 값을 지워 필수 칸이 비면 다시 비활성이다. 값이 맞는지는 활성이 된 뒤에 검사해 오류를 보인다(칸을 떠날 때 띄우는 예외는 [States 8번])
- [States 7번] 자동 갱신으로 내용이 바뀌어도 포커스를 옮기지 않는다. 포커스가 있던 요소가 사라질 때만 덩어리 제목으로 옮긴다
- [States 8번] 입력 칸 오류는 제출할 때 처음 띄우고, 값이 맞게 되면 바로 걷는다. 치는 중에는 처음 띄우지 않는다. 아이디 중복처럼 제출 전에 알아야 나은 것은 칸을 떠날 때 띄워도 된다. 제출이 실패하면 입력을 지우지 않고, 포커스를 고칠 첫 칸으로 옮기며, 결과 글은 그 칸이나 그 덩어리 안에 둔다
- [States 9번] 고쳐야 넘어가는 오류는 사라지는 `Toast` 에만 두지 않고 그 칸이나 덩어리 안에 남긴다

## Iteration Guide

킷 컴포넌트나 프로젝트 화면이 이 파일과 다르면 이 파일이 맞다. 킷 코드를 맞추는 일은 Overview 에 적은 대로 따로 한다. 이 파일을 고칠 때는 아래 차례를 따른다.

1. 한 번에 컴포넌트 하나를 고친다
2. 상태는 이름 끝 낱말로 더한다(`bg.brand-hover`)
3. 자리마다 그림자는 Elevation & Depth 표가 정한다
4. 본문은 값을 다시 적지 않고 `{colors.bg.brand}` 처럼 토큰 이름으로 부른다
5. `npx @google/design.md lint DESIGN.md` 를 돌려 오류 0 을 지킨다. 받아들인 경고는 확장 키 넷(`borders`, `sizes`, `elevation`, `focus`), `motion` 안의 이름, 형식이 정한 이름 `primary` 와 절 차례가 우리와 다른 것이다. `motion` 은 형식에 있는 키지만, 형식은 이름마다 `duration`, `delay`, `timingFunction` 을 적고 우리는 `duration`, `easing`, `scale` 로 묶는다. 이 도구의 `export` 는 확장 키 넷과 `motion` 을 내보내지 않으므로 그 값은 머리 YAML 에서 바로 읽는다. `components` 묶음이 없어 이 검사는 글자와 바탕의 대비를 재지 않는다. 대비는 [Accessibility 9번] 대로 따로 잰다
6. 킷 컴포넌트를 짓다 새 패턴이 나오면, 여러 컴포넌트가 함께 쓰는 값은 이 파일에(아래 8번), 한 컴포넌트에만 걸린 값은 그 컴포넌트의 설계 글에 먼저 더하고 그 값으로 짓는다. 프로젝트에 설치된 이 파일은 사본이라 고치지 않는다. 프로젝트 화면에서 나온 새 값은 그 프로젝트의 디자인 글에 적고 그 값으로 짓는다. 다른 프로젝트도 같은 값이 필요해지면 킷 저장소의 이 파일에 더한다. Figma 시안에서는 새 값을 `tmp` 변수로 먼저 그리고, 첫 검토를 지난 뒤 앞에서 정한 글에 더한다
7. 생성기가 뽑은 다크 값과 프리셋 값의 설명은 `DESIGN.color-values.md`에 두고, 원칙과 값은 이 파일에 둔다. 파일 크기를 이유로 값이나 규칙을 덜거나 옮기지 않는다
8. 값은 이 파일 머리 YAML 이 정본이다. 값을 바꿀 때는 머리 YAML 을 먼저 고치고, 커밋 메시지에 바뀜 번호(`DS-YYYYMMDD-NN`)를 적는다. 반영 확정은 병합된 그 커밋이고, Figma 라이브러리는 그 커밋에서만 칠한다. Figma 변수 이름 짝을 적은 `tokens.yml` 과 바뀜 장부 `design-changes.md` 는 이 저장소에 없고, 디자인하는 쪽이 이 파일에 맞춘다

이 절이 정하지 않는 것: 배포와 버전(킷 저장소).

## Known Gaps

이 절은 아직 정하지 않은 것과 KRDS 에 못 미치는 것을 둔다. KRDS 에 못 미치는 것은 넷이다(칩과 배지 12px 글자, 아이콘 버튼 누르는 칸 40 × 40 과 글 줄 안 24 × 24, 글 버튼과 문장 안 링크의 누르는 높이 24, 고대비 테마). 정하지 않은 동안에는 지금 킷 코드의 값을 쓴다.

- 칩과 배지 12px 글자는 KRDS 최소 13px 아래이고, 「KRDS 준수」의 예외다([Typography 5번])
- 아이콘만인 버튼의 누르는 칸 40 × 40 은 KRDS 「아이콘 버튼의 크기를 44px × 44px 이상으로 제공하는 방안을 고려한다」 아래이고, 「KRDS 준수」의 결정한 예외다. 모바일 Header 안은 40 × 40 이 기본이고, 그 밖의 자리는 까닭을 남기고 쓰는 예외다. 글 줄 안의 작은 아이콘 버튼은 24 × 24 다. WCAG 2.5.8 하한 24 를 40 은 넘고 24 는 그대로 채운다([Accessibility 2번])
- 글 버튼(`text`)과 문장 안 링크의 누르는 높이 24 는 KRDS 44 아래이고, 「KRDS 준수」의 결정한 예외다. 44 로 두면 위아래 글줄을 덮고, 이어진 두 줄에 링크가 있으면 누르는 칸이 서로 겹친다. WCAG 2.5.8 하한 24 는 채운다([Accessibility 2번])
- KRDS 선명한 화면 모드(고대비 테마)는 없다. 요구하는 첫 프로젝트에서 연다
- `soft` 버튼의 글자색은 정하지 않았다. 어떤 브랜드 색에서도 연한 면 위 4.5:1 을 지켜야 하고, 값은 버튼을 만들 때 정한다. `{colors.text.default}` 와 브랜드 12번은 프리셋 185 색 모두 두 테마에서 연한 면 위 4.5:1 을 넘는다. 브랜드 11번은 가만히 있을 때와 hover 에서만 4.5:1 을 넘고, 누른 면에서는 쓰지 않는다([Don't 9번])
- 킷 생성기와 브랜드 색 검사 코드는 아직 옛 규칙이다. Colors Customizing 의 1번(고른 색이 늘 9번), 2번의 간격 틀과 두 예외, 4번(hover 를 옮기는 단계), [Colors 3번], [Colors 4번], [Colors 9번] 의 누름 20% 와 색 차이 4 하한(킷은 12% 이고 하한이 없다), [Colors 10번] 의 라이트 링 규칙, [Colors 13번], [Colors 14번] 은 킷 코드를 고칠 때 넣는다. 그때까지 직접 넣은 브랜드 색은 사람이 짝을 잰다
- 2026-12-29 에 더한 규칙 가운데 여섯은 킷 코드에 아직 없고, 킷 컴포넌트와 스타일을 고칠 때 넣는다. 제목 클래스의 `text-wrap: balance`([Typography 2번]), rem 으로 적은 폭 경계(킷은 768px, 1328px, [Layout 1번]), 색을 채운 면과 사진 위의 포커스 링 색([Colors 10번]), 글 버튼의 밑줄([Accessibility 4번]), 스스로 닫히지 않는 「되돌리기」 토스트(킷은 4초 뒤에 닫힘, [Accessibility 14번]), 여러 줄 글의 첫 줄에 맞춘 오류 아이콘([Layout 22번])이다
- 2026-12-30 에 더하거나 바꾼 규칙 가운데 넷은 킷 코드에 아직 없고, 그 컴포넌트를 고칠 때 넣는다. 강제 색 모드에서도 남는 테두리와 표시([Accessibility 17번]), 스크롤되는 상자 아래쪽 끝의 그라디언트([Elevation 11번], 킷은 1px 선이고 킷 검사가 그라디언트를 모두 막는다), 포커스를 받을 요소가 없는 팝업 본문의 `tabindex`([Accessibility 19번]), 레이어 팝업의 화면 여백([Layout 25번], 킷은 화면 폭과 상관없이 양옆 24px, 위아래 20px)이다
- 2027-01-02 에 바꾼 값 가운데 셋은 킷 코드에 아직 없고, 그 컴포넌트를 고칠 때 넣는다. 투명한 브랜드 연한 면([Colors 9번], 킷은 불투명한 브랜드 3, 4, 5번), 반전 면 위 버튼의 8% 와 12%([Colors 9번], 킷의 새 이름 변수는 10% 와 20% 이고, 토스트가 지금 읽는 옛 이름 `--nui-control-bg-hover-on-inverse`, `--nui-control-bg-active-on-inverse` 는 라이트 7.8% 와 11%, 다크 6.3% 와 9.4% 다), 곡선 이름 `expand`(킷에는 옛 이름 `--nui-easing-expand` 로 같은 값이 있다)다
- 2027-01-02 에 정한 아이콘 버튼 규칙 셋은 킷 코드에 아직 없고, 아이콘 버튼을 고칠 때 넣는다. `text` 단계(킷의 `IconButton` 은 `solid` 와 `line` 만 받는다), 글 바로 옆에 붙는 24 크기 `inline`, 버튼 높이로 고르는 아이콘 크기([Icons 3번], 킷은 40 에 16, 48 에 20 이다)다
- 누름의 색 차이 하한 4([Colors 9번])는 버튼을 만들 때 휴대폰에서 눌러 보고 확정한다
- 개발 경고 셋은 킷 코드에 아직 없다. 12px 아래 글자([Typography 5번]), 표 밖 버튼 조합([Hierarchy 2번]), `confirmLabel` 없는 위험 `Confirm`([Writing 4번])이다. 그때까지 사람이 본다
- 가장자리 공개 변수(`--nui-page-edge` 꼴)를 CSS `@property` 로 길이 타입 등록할지는 정하지 않았다. 킷 저장소에 화면 격자를 짜기 전에 정한다
- 영상과 소리 부품, 매체 대체 기준(자막, 대본, 화면 해설)은 없다. 영상을 처음 쓰는 프로젝트에서 연다. 열 때 WCAG 2.2 A 등급 가운데 화면이 갖출 넷을 함께 정한다: 녹화 영상 자막 켜고 끄기(1.2.2), 영상을 넣은 같은 페이지에 두는 대본(1.2.3), 3초 넘게 저절로 나는 소리를 멈추거나 끄는 길(1.4.2), 저절로 움직이는 것을 멈추는 길(2.2.2)

### 킷 코드에 아직 없는 이름과 값

이 파일의 이름과 값을 킷 코드로 옮기는 일은 아직 끝나지 않았다. 아래는 2026-12-28 에 킷 0.2.0 의 `tokens.css` 와 견준 것이다. 여기 「없다」고 적은 CSS 변수를 쓰면 값이 비어 적용되지 않는다. 코드를 짤 때는 설치된 킷 CSS 에 있는 이름을 쓴다.

| 갈래 | 킷에 없는 이름 | 이름은 같고 값이 다른 것 |
| --- | --- | --- |
| 색 | 브랜드 투명 3번(`color.brand.a3`). `colors.bg`, `colors.text`, `colors.line`, `colors.layer`, `colors.status` 의 이름 84개는 0.2.0 에는 없고 그 뒤에 더했다. 킷 컴포넌트는 아직 옛 이름(`--nui-action-primary` 꼴)을 읽는다 | 회색 옅은 면 다섯(`bg.neutral-soft`, `bg.neutral-soft-hover`, `bg.neutral-soft-pressed`, `bg.disabled`, `bg.subtle`). 이 파일은 회색 투명 3, 4, 5번이고, 킷은 아직 불투명한 회색 3, 4, 5번이다([Colors 9번]). 브랜드 연한 면 넷(`bg.brand-soft`, `bg.brand-soft-hover`, `bg.brand-soft-pressed`, `bg.selected`)도 이 파일은 브랜드 투명 3, 4, 5, 3번, 킷은 불투명한 같은 번호다. 브랜드 투명 4번과 5번(`--nui-color-brand-a4`, `--nui-color-brand-a5`)은 라이트 값이 같고 다크 값이 다르다. 킷 다크는 #d0a6fc30, #d3affd3f 이고 이 파일은 #c295fa29, #cca6fe38 이다(킷은 회색 1번, 이 파일은 회색 2번 위에서 맞췄다). 반전 면 위 버튼 둘(`bg.hover-on-inverse`, `bg.pressed-on-inverse`)은 이 파일이 8%, 12%, 킷이 10%, 20% 다. 상태 색 1~12번(`--nui-color-danger-9` 꼴)과 기본 브랜드 색(브랜드, 보조, 회색 1~12번)은 0.2.0 뒤에 이 파일 값으로 바꿨다. `color.black` 은 킷에 없고 `color.white` 는 `--nui-color-white` 하나뿐이다 |
| 글자 | 없음. 글자 클래스 `nui-typography-*`(공통 글자 스타일 여섯과 글자 scale token 68개), 폭을 재는 상자 `nui-page`, 자간 `letter-spacing-6` 과 `letter-spacing-7` 은 0.2.0 에는 없고 그 뒤에 더했다. 크기와 굵기의 CSS 변수는 13, 14, 16, 18, 20px 과 400, 700 뿐이라, 다른 크기와 굵기는 클래스로 건다. 역할 이름 여덟의 값은 킷 안에 있고, 킷 컴포넌트는 아직 그 값을 읽지 않는다 | 없음. 자간 `letter-spacing-1` 에서 `letter-spacing-5` 는 0.2.0 에서 모두 0 이고, 그 뒤에 이 파일 값(-1%, -2.5%)으로 바꿨다. 킷 컴포넌트 글자는 아직 0 이라 자간 스위치(`--nui-letter-spacing-*`)를 따라오지 않는다 |
| 모서리 | 없음. `radius-6` 에서 `radius-10` 은 0.2.0 에는 없고 그 뒤에 더했다 | 없음. `radius-1` 에서 `radius-5` 는 0.2.0 에서 4, 6, 8, 10, 12 이고, 그 뒤에 이 파일 값 2, 4, 6, 8, 10 으로 바꿨다. 킷 컴포넌트의 모서리는 아직 옛 값이다 |
| 간격 | 없음. `space-6` 에서 `space-10` 은 0.2.0 에는 없고 그 뒤에 더했다 | 없음 |
| 페이지 | `page-*` 전부. 공개 변수 이름 글자도 아직 정하지 않았다 | |
| 크기 | 없음. `height-*`, `target-*`, `size-icon-1` 에서 `size-icon-3` 은 0.2.0 에는 없고 그 뒤에 더했다. 킷 컴포넌트는 아직 옛 이름(`size-control-md` 꼴)을 읽는다 | 없음 |
| 그림자와 흐림 | 없음. `shadow-floating`, `blur-1`, `overlay-blur` 는 0.2.0 에는 없고 그 뒤에 더했다 | 없음. `shadow-1` 에서 `shadow-3` 은 0.2.0 뒤에 이 파일 값으로 바꿨다. 킷 컴포넌트의 그림자는 아직 옛 두 겹이다 |
| 포커스 | 없음 | 없음. `focus-offset` 은 0.2.0 에서 4px 이고, 그 뒤에 이 파일 값 2px 로 바꿨다. 킷 컴포넌트는 아직 4px 을 띄운다 |
| 움직임 | `--nui-motion-easing-expand`(옛 이름 `--nui-easing-expand` 만 있다). 그 밖에 `--nui-motion-` 으로 시작하는 이름은 0.2.0 에는 없고 그 뒤에 더했다. 0.2.0 에 있던 `--nui-duration-1`~`-6`, `--nui-easing-exit`, `--nui-easing-enter-emphasized` 는 새 이름을 가리키고, 컴포넌트를 다 옮기면 지운다 | 없음. `easing-enter-emphasized` 는 0.2.0 뒤에 이 파일 값으로 바꿨다. 킷의 대화 상자, 목록, 달력, 툴팁, 토스트는 아직 옛 곡선으로 움직인다 |

컴포넌트 이름 토큰 가운데 버튼, 아이콘 버튼, 입력 칸, 셀렉트의 높이와 모서리는 같은 이름의 변수를 킷 컴포넌트 CSS 가 이미 읽는다(`--nui-button--medium-height` 꼴). 기본값은 높이와 small 모서리(6)가 이 파일과 같고, medium 과 large 모서리는 킷이 6 과 8, 이 파일이 8 과 10 이다.
