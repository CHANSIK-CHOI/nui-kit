---
"@nui-kit/react": minor
---

컴포넌트의 CSS 전환이 `--nui-duration-3` 대신 `--nui-motion-duration-3` 처럼 `motion-` 이 붙은 이름을 읽습니다. 두 이름의 값이 같아 화면은 바뀌지 않습니다.

프로젝트의 `:root` 에서 `--nui-duration-3`, `--nui-duration-4`, `--nui-duration-5`, `--nui-easing-exit` 를 덮어쓰고 있었다면 그 값이 컴포넌트의 색, 테두리, 아이콘 전환에 더는 닿지 않습니다. 덮어쓰는 이름을 `--nui-motion-duration-3` 처럼 바꿉니다. 누를 때 줄어드는 시간(`--nui-duration-pressed`)은 아직 `--nui-duration-3` 을 거칩니다. 그래서 `:root` 에서 `--nui-duration-3` 만 덮어쓰면 눌림과 색 전환의 시간이 달라지고, `--nui-motion-duration-3` 을 덮어쓰면 둘이 함께 바뀝니다.
