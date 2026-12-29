---
"@nui-kit/react": minor
---

Pretendard 를 고르는 CSS 한 장 `styles/font-pretendard.css` 를 더합니다. 불러오지 않으면 화면은 지금과 같습니다.

- `npm install pretendard` 뒤 `import "@nui-kit/react/styles/font-pretendard.css";` 와 프로젝트 CSS 의 `body { font-family: var(--nui-font-family-base); }` 를 더하면 화면 글꼴이 Pretendard 가 됩니다. `preflight.css` 를 쓰면 `body` 줄은 필요 없습니다. 다만 프로젝트 CSS 가 이미 `body` 글꼴을 정했으면 그 값이 이기므로, 그 줄을 위 값으로 바꿔야 합니다
- `body` 에 걸지 않으면 버튼과 입력 칸처럼 글꼴을 직접 거는 자리만 바뀌고, 라벨과 에러 문구, 툴팁은 `body` 글꼴을 따릅니다
- 글꼴 파일은 킷에 들어 있지 않습니다. 공식 `pretendard` 패키지를 optional peer(`^1.3.6`)로 씁니다
- 프로젝트 `package.json` 이 `pretendard` 를 1.3.6 보다 낮은 버전에 묶어 두었으면(예: `"1.3.5"`, `"~1.2.1"`) 킷을 올리기 전에 `npm install pretendard@1` 을 먼저 실행하세요. 그대로 올리면 npm 이 `ERESOLVE` 로 멈춥니다
