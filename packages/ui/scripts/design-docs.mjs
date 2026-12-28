// 저장소 루트의 디자인 문서 두 장을 tarball 에 싣는다. `npm pack` 과 `npm publish` 가 묶기 직전(prepack)에 copy 를,
// 묶은 뒤(postpack)에 remove 를 부른다.
//
// 정본은 루트 하나다. npm 은 패키지 폴더 밖의 파일도 심볼릭 링크도 싣지 않아 사본이 필요하지만, 남겨 두면 그 사본을
// 고치는 일이 생겨 묶고 나서 지운다. 묶다가 죽어 남은 사본은 .gitignore 가 커밋을 막고 다음 prepack 이 덮어쓴다.
// 루트에 파일이 없으면 copyFileSync 가 던져 묶기가 멈춘다.
//
// 성공하면 아무것도 찍지 않는다. `npm pack --json` 의 출력에 섞이지 않게 하려는 것이다.
import { copyFileSync, rmSync } from "node:fs";

const DOCS = ["DESIGN.md", "DESIGN.color-values.md"];
const mode = process.argv[2];

if (mode === "copy") for (const doc of DOCS) copyFileSync(`../../${doc}`, doc);
else if (mode === "remove")
  for (const doc of DOCS) rmSync(doc, { force: true });
else throw new Error("usage: node scripts/design-docs.mjs <copy|remove>");
