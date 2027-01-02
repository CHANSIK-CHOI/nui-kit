---
"@nui-kit/react": patch
---

`Select` 와 `MultiSelect` 를 `menuPlacement="top"` 으로 연 채로 값을 `"auto"` 로 바꾸면 메뉴가 아래로 뒤집혀, 화면 아래쪽에서는 화면 밖으로 나가던 것을 고쳤습니다. 이제 닫을 때까지 위에 그대로 있고, 다음에 열 때부터 `"auto"` 로 자리를 정합니다.
