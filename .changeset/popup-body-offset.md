---
"@nui-kit/react": patch
---

`body` 에 최대 폭과 `margin: 0 auto` 를 두거나, 브라우저 기본 여백 8px 을 지우지 않았거나, `position: relative` 를 둔 프로젝트에서 팝업을 열면 뒤 페이지가 옆이나 위아래로 옮겨 가던 것을 고쳤습니다.

`body` 에 `transform`, `filter`, `perspective` 를 두면 팝업이 화면 밖에 뜰 수 있습니다. 이 스타일은 `body` 안의 요소에 두세요.
