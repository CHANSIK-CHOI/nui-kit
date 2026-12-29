---
"@nui-kit/react": minor
---

`DESIGN.md` 의 글자 스타일을 거는 클래스와 페이지 바깥 상자를 더합니다. 있던 이름과 컴포넌트의 모양은 그대로입니다.

- `nui-typography-page-title`, `-section-title`, `-subsection-title`, `-body`, `-body-sub`, `-caption`: 화면 제목과 본문. 제목 셋은 768 부터 커집니다
- `nui-typography-<px>-<굵기>`: 크기와 굵기를 직접 고를 때. 끝에 `-md` 를 붙이면 768 부터, `-lg` 를 붙이면 1328 부터만 적용됩니다
- `nui-page`: 768 과 1328 을 재는 상자입니다. `body` 안의 `div` 하나에 겁니다. 이 상자가 없으면 제목은 넓은 화면에서도 모바일 크기입니다
- 새 파일 `styles/typography.css`. `styles/index.css` 에도 들어 있습니다

새 변수 `--nui-letter-spacing-6`(-0.03em, 22px 에서 28px)과 `--nui-letter-spacing-7`(-0.035em, 32px 에서 48px)을 더합니다. 자간을 0 으로 두려고 `--nui-letter-spacing-1` 부터 `-5` 까지를 덮어썼다면 이 둘도 함께 `0` 으로 두세요.
