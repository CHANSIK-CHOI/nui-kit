---
"@nui-kit/react": minor
---

**BREAKING** `DESIGN.md` 의 모서리, 높이, 누르는 칸, 간격, 그림자, 움직임 값을 CSS 변수에 넣습니다. 이름이 같고 값이 바뀐 변수가 열다섯입니다. 컴포넌트는 옛 값을 따로 들고 있어 화면이 바뀌지 않지만, 이 변수를 프로젝트 CSS 에서 직접 읽는 자리는 모양이 바뀝니다.

- `--nui-radius-1` ~ `-5`: 4, 6, 8, 10, 12px → 2, 4, 6, 8, 10px. 옛 모양을 지키려면 번호를 하나씩 올립니다(`--nui-radius-2` → `--nui-radius-3`)
- `--nui-letter-spacing-1` ~ `-5`: 0 → 1, 2번은 -0.01em, 3 ~ 5번은 -0.025em
- `--nui-shadow-1`: 넓게 퍼지는 한 겹 → 작은 한 겹. 라이트의 색은 남색에서 검정으로 바뀝니다
- `--nui-shadow-2`, `-3`: 두 겹 → 한 겹. 라이트의 색은 남색에서 검정으로 바뀌고, 다크에서는 위쪽의 밝은 1px 안쪽 선이 없어집니다
- `--nui-focus-offset`: 4px → 2px
- `--nui-easing-enter-emphasized`: `cubic-bezier(0.16, 1, 0.3, 1)` → `cubic-bezier(0.23, 1, 0.32, 1)`

컴포넌트는 당분간 이 열다섯을 읽지 않습니다. `:root` 에서 이 변수를 덮어써도 컴포넌트 모양은 바뀌지 않습니다. 모서리는 `--nui-button--medium-radius` 같은 컴포넌트 변수가 있는 자리만 그 변수로 옮길 수 있습니다. 자간, 그림자, 포커스 거리와 셀렉트 목록, 바텀시트의 모서리에는 대신할 변수가 없습니다.

새 변수: `--nui-radius-6` ~ `-10`, `--nui-space-6` ~ `-10`, `--nui-height-1` ~ `-6`, `--nui-target-1` ~ `-2`, `--nui-size-icon-1` ~ `-3`, `--nui-shadow-floating`, `--nui-blur-1`, `--nui-overlay-blur`, `--nui-motion-duration-1` ~ `-6`, `--nui-motion-duration-feedback`, `--nui-motion-duration-floating-enter` / `-exit`, `--nui-motion-duration-overlay-enter` / `-exit`, `--nui-motion-easing-exit`, `--nui-motion-easing-enter-emphasized`, `--nui-motion-easing-drawer`, `--nui-motion-easing-color`, `--nui-motion-scale-press-bare` / `-small` / `-medium` / `-large`, `--nui-motion-scale-enter-floating`.

움직임 변수의 새 이름은 `--nui-motion-` 으로 시작합니다. 전부터 있던 `--nui-duration-1` ~ `-6`, `--nui-easing-exit`, `--nui-easing-enter-emphasized` 는 같은 값의 새 이름을 가리키며 그대로 쓸 수 있습니다. 컴포넌트를 새 이름으로 다 옮긴 뒤의 버전에서 지우니, 직접 쓰는 자리는 `--nui-duration-3` → `--nui-motion-duration-3` 처럼 바꿔 두면 됩니다.
