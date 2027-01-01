---
---

npm 에 마지막으로 나간 판의 공개 CSS 변수(토큰과 컴포넌트 훅) 이름이 새 빌드에서 사라지면 `verify:pkg` 가 실패한다. 일부러 없앨 때는 minor changeset 에 「**BREAKING** 없앤 CSS 변수:」 줄로 이름을 적는다. 배포물은 바뀌지 않는다.
