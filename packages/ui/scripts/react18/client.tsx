// 서버가 그린 화면(server.tsx)에 React 를 붙인다. 어긋나면 React 가 콘솔에 hydration 오류를 낸다
import { StrictMode } from "react";
import { hydrateRoot } from "react-dom/client";
import { Fixture } from "./fixture";

const root = document.getElementById("root");
if (!root) throw new Error("root 가 없다");
hydrateRoot(
  root,
  <StrictMode>
    <Fixture />
  </StrictMode>,
);
