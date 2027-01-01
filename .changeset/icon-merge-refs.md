---
"@nui-kit/react": patch
---

`Icon` 에 `ref` 를 주면 `icon` 으로 넘긴 엘리먼트의 `ref` 가 비던 것을 고쳤습니다. `<Icon ref={a} icon={<Star ref={b} />} />` 에서 이제 `a` 와 `b` 가 모두 같은 SVG 를 받습니다.
