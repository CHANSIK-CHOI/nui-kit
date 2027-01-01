---
"@nui-kit/react": minor
---

`DESIGN.md` 의 색 이름 84개를 CSS 변수로 더합니다. `colors.bg.brand` 는 `--nui-color-bg-brand`, `colors.status.danger.text` 는 `--nui-color-status-danger-text` 이고, 라이트와 다크 값이 함께 들어 있습니다. 컴포넌트는 아직 옛 이름(`--nui-action-primary` 꼴)을 읽고, 옛 이름도 그대로 남아 있습니다. 새 이름은 색 번호(`--nui-color-brand-9` 꼴)를 가리켜 브랜드 프리셋을 바꾸면 따라옵니다. 다른 색을 섞어 만드는 넷(`--nui-color-bg-brand-pressed`, `--nui-color-bg-secondary-pressed`, `--nui-color-bg-neutral-hover`, `--nui-color-bg-neutral-pressed`)은 기본 브랜드 색에서 셈한 값이라 아직 따라오지 않습니다.
