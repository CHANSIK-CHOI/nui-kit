---
"@nui-kit/react": patch
---

스크롤바가 자리를 차지하는 환경에서 `body` 에 `position: absolute` 를 두었거나, `body` 에 `position: relative` 를 두고 `html` 에 `width: 100%` 를 둔 프로젝트에서 팝업을 열면 뒤 페이지가 스크롤바 폭만큼 넓어지던 것을 고쳤습니다.

`body` 에 `box-sizing: content-box` 와 좌우 안쪽 여백, 최대 폭을 함께 둔 프로젝트에서 팝업을 열면 뒤 페이지가 안쪽 여백만큼 좁아지던 것도 고쳤습니다. 이것은 스크롤바와 상관없이 생기던 것입니다.
