---
"@nui-kit/react": patch
---

`nui-theme` 이 루트 layout 에 넣는 테마 import 를 이제 마지막 `@nui-kit/react/styles/` import 뒤에 둡니다. 패키지 프리셋을 import 하는 layout 에서도 고른 색이 화면에 나옵니다.

0.2.0 은 테마 줄을 `@nui-kit/react/styles/index.css` 바로 뒤에 넣었습니다. layout 이 `@nui-kit/react/styles/themes/preset-42.css` 같은 프리셋도 import 하고 있으면 테마 줄이 프리셋보다 앞에 놓였고, 뒤에 오는 프리셋이 이겨서 고른 색이 화면에 나오지 않았습니다. 명령은 경고 없이 성공으로 끝났습니다.

- 이미 그렇게 된 layout 은 명령을 한 번 다시 돌리면 테마 줄이 프리셋 뒤로 옮겨집니다. 한 줄에 import 를 여럿 쓴 layout 에서도 테마 import 만 떼어 옮깁니다
- 프리셋을 import 하지 않던 layout 은 영향이 없습니다
- 프리셋 import 줄은 지우지 않습니다. 이제 쓰이지 않으니 지워도 된다고 안내만 합니다
- layout 을 찾지 못했을 때와 `--no-apply` 의 안내도 같은 자리를 알려 줍니다

명령, 옵션, 종료 코드, 만드는 파일은 그대로입니다.
