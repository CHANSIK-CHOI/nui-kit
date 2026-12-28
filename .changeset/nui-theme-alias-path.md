---
"@nui-kit/react": patch
---

`nui-theme` 이 `import "@/nui-theme.css"` 처럼 별칭으로 부른 테마도 알아보고, import 없이 `"use client"` 로 시작하는 layout 에서는 그 지시어 뒤에 새 줄을 넣습니다.

0.2.0 에는 루트 layout 을 고치는 자리에 결함이 둘 더 있었습니다. 둘 다 명령은 경고 없이 성공으로 끝났습니다.

- layout 이 테마를 별칭으로 부르면 명령이 그 줄을 알아보지 못했습니다. 프리셋 앞에 있던 별칭 줄은 그대로 남고 상대 경로 줄이 하나 더 생겨 고른 색이 프리셋에 졌고, `--out brand.css` 처럼 이름을 바꿔 다시 부르면 뒤에 남은 옛 색이 이겼습니다. 이제 별칭 줄을 적힌 글자 그대로 프리셋 뒤로 옮기고, 옛 테마를 부르는 별칭 줄이면 새 줄을 그 뒤에 둡니다
- import 가 하나도 없고 `"use client"` 로 시작하는 layout 이면 새 import 두 줄이 지시어 앞에 들어가 Next 빌드가 실패했습니다. 이제 지시어 뒤에 넣습니다

이미 그렇게 된 앱은 이렇게 고칩니다.

- 고른 색이 나오지 않는 layout 은 같은 명령을 `--out` 까지 그대로 다시 돌립니다
- `"use client"` 로 시작하던 layout 의 빌드가 실패하면 지시어 앞에 들어간 두 줄(`@nui-kit/react/styles/index.css` 와 테마)을 지우고 명령을 다시 돌립니다

별칭은 명령을 부른 폴더의 `tsconfig.json`(없으면 `jsconfig.json`)에 적힌 `paths` 와 `baseUrl`, 그 파일이 `extends` 한 설정, `package.json` 의 `imports` 에서 읽습니다. `imports` 나 패키지의 `exports` 가 `import` 와 `require` 를 다른 파일로 보내면 layout 의 import 가 쓰는 쪽을 봅니다. 번들러 설정에만 적은 별칭은 읽지 못합니다. 어느 파일인지 찾지 못한 CSS import 가 있으면 stderr 로 알리고, 종료 코드는 0 그대로입니다.

명령, 옵션, 종료 코드, 만드는 파일은 그대로입니다.
