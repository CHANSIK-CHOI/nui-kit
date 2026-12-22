---
"@nui-kit/react": patch
---

움직임 줄이기(`prefers-reduced-motion: reduce`) 설정에서 로딩 스피너(`SpinnerIcon`, Button 로딩 상태, `.nui-icon--spin`)가 멈추던 것을, 돌지 않고 1초에 한 번 옅어졌다 짙어지도록(불투명도 1 ↔ 0.6) 바꿨습니다. 멈춘 호는 작업이 멈춘 것처럼 보이기 때문입니다. 새 keyframes `nui-spin-fade` 가 더해졌고, 클래스 이름과 공개 API 는 그대로입니다.
