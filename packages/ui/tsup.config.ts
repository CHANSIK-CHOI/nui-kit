import { defineConfig } from "tsup";

export default defineConfig({
  entry: {
    index: "src/index.ts",
    rhf: "src/rhf.ts",
    // Next 전용 — `next/link` 를 쓰는 ButtonLink. optional peer 라 배럴에서 분리한다
    //
    // `build:js` 가 다 쓴 `dist/next.js` 를 `dist/next.jsx` 로 한 번 더 복사하고, exports 가 둘을 가른다.
    // - `node` 는 `.jsx`: Pages Router 의 서버는 node_modules 의 `.js` 를 묶지 않고 Node 에 넘기는데, Node 는
    //   `next/link` 를 못 찾아 빌드가 멈춘다. `.jsx` 는 Next 가 앱 코드처럼 묶는다
    // - `default` 는 `.js`: Vite 개발 서버는 `.jsx` 를 미리 묶지 않는다. 그러면 CommonJS 인 `classnames` 가 그대로
    //   브라우저에 가서 `@storybook/nextjs-vite` 에서 ButtonLink 가 그려지지 않는다
    // ⚠️ 소스에서 `next/link.js` 로 적어 풀지 않는다 — 빌드는 되지만 서버가 보낸 주소에서 basePath 가 빠진다.
    // Next 를 올릴 때 이 규칙이 그대로인지는 `verify:next-pages` 가, `default` 의 확장자는 `verify:pack` 이 본다.
    next: "src/next.ts",
    // 컴포넌트별 서브패스 — 트리셰이킹 + 'use client' 경계 최소화
    button: "src/button.ts",
    field: "src/field.ts",
    textfield: "src/textfield.ts",
    textarea: "src/textarea.ts",
    checkbox: "src/checkbox.ts",
    radio: "src/radio.ts",
    switch: "src/switch.ts",
    popup: "src/popup.ts",
    toast: "src/toast.ts",
    tooltip: "src/tooltip.ts",
    accordion: "src/accordion.ts",
    select: "src/select.ts",
    datepicker: "src/datepicker.ts",
    icon: "src/icon.ts",
  },
  // App Router 전용 라이브러리 — ESM 단일 포맷.
  // 듀얼 패키지 해저드(CJS/ESM 인스턴스 이중화)를 원천 차단한다.
  format: ["esm"],
  // ⚠️ dts 생성은 tsup 에 맡기지 않는다.
  // tsup 내부 rollup-plugin-dts 가 TypeScript 내부 API 에 의존해 TS 7 에서 깨진다.
  // 선언 파일은 tsconfig.build.json + tsc --emitDeclarationOnly 로 생성한다.
  dts: false,
  clean: true,
  sourcemap: true,
  // rollup treeshake 패스는 module-level directive("use client")를 제거한다.
  // esbuild 자체 treeshaking + splitting + sideEffects 선언으로 충분하므로 끈다.
  treeshake: false,
  splitting: true,
  target: "es2022",
  // 모든 컴포넌트를 클라이언트 컴포넌트로 배포한다 — App Router 가 이 지시어로 경계를 만들고,
  // Pages Router · 순수 React 번들러는 무시한다(Vite/rollup 은 경고만 낸다).
  // tsup 은 기본적으로 'use client' 지시어를 제거하므로 banner 로 강제 보존한다.
  banner: { js: '"use client";' },
  // peer 는 절대 번들에 인라인하지 않는다 (React/RHF 인스턴스 싱글톤 보장)
  external: [
    "react",
    "react-dom",
    "react/jsx-runtime",
    "react-hook-form",
    // ButtonLink 가 next/link 를 쓴다. `/next` 서브패스로만 나가는 optional peer 다.
    "next",
    "next/link",
    // 소비자와 한 벌을 공유해야 한다 — `Icon` 이 소비자의 lucide 컴포넌트를
    // `icon` 으로 받고, `LucideProvider` 의 Context 도 그 한 벌을 지난다.
    "lucide-react",
  ],
});
