---
"@nui-kit/react": patch
---

Next.js Pages Router 에서 `ButtonLink` 를 쓰면 빌드가 멈추던 것을 고쳤습니다. Next 14, 15, 16 의 Pages Router 에서 설정 없이 빌드되고, `basePath` 를 쓰는 앱에서도 링크 주소가 맞습니다.

- 가져오는 이름(`@nui-kit/react/next`)과 타입은 그대로입니다. 안쪽에 `dist/next.js` 와 내용이 같은 `dist/next.jsx` 가 늘고, 서버 쪽에서 찾을 때(exports 의 `node` 조건) 그 파일을 씁니다.
- 0.2.0 에서 이 문제를 피하려고 `next.config` 에 적은 `transpilePackages: ["@nui-kit/react"]` 는 지워도 되고 두어도 됩니다.
