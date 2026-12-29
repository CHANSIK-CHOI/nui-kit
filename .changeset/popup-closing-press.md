---
"@nui-kit/react": patch
---

확인 창 같은 팝업의 버튼을 빠르게 두 번 누르면 `onConfirm` 이 두 번 실행되던 것을 고쳤습니다. 닫히기 시작한 팝업은 마우스, 터치, 키보드 어느 것으로도 다시 눌리지 않습니다. `Alert`, `Confirm`, `LayerPopup`, `BottomSheet`, `FullPopup` 다섯 모두에 적용됩니다.
