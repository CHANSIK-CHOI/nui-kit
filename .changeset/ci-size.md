---
---

CI 에 크기 검사(`size` 잡, `npm run verify:size -w @nui-kit/react`)를 더한다. JS 진입점과 CSS 의 gzip 크기, 설치 크기가 선을 넘으면 실패하고, PR 이 늘린 몫을 표로 보인다. 배포물은 바뀌지 않는다.
