// window 가 없는 Node 에서 시험 화면을 글자로 그린다. 화면은 stdout, React 의 경고와 오류는 stderr 로 나간다
import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { Fixture } from "./fixture";

console.log(
  renderToString(
    <StrictMode>
      <Fixture />
    </StrictMode>,
  ),
);
