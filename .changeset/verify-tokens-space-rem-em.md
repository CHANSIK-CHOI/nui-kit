---
"@nui-kit/react": patch
---

날짜 선택기 캡션의 오른쪽 여백, 토스트 접두 아이콘의 세로 위치, 툴팁 화살표 위치를 고정 rem 값 대신 그 값을 만드는 토큰의 식으로 씁니다. 캡션 여백은 `--nui-size-control-sm` 두 개와 `--nui-space-3`, 토스트 아이콘은 `--nui-font-size-2` × `--nui-line-height-2` 와 `--nui-size-icon-3xl` 의 차의 절반, 툴팁 화살표는 `--nui-size-dot-md` 의 절반입니다. 기본 토큰에서는 화면이 그대로이고, 이 토큰을 덮어쓴 프로젝트에서는 세 자리가 함께 따라갑니다.

토큰 계층 검사(`verify:tokens`)가 컴포넌트 간격 선언의 rem · em 리터럴도 막습니다.
