---
"@nui-kit/react": minor
---

React 18 에서만 다르게 돌던 두 가지를 고쳤습니다. React 19 에서는 동작이 같습니다.

- 버튼(`Button`, `IconButton`), 링크(`ButtonLink`), 라디오와 체크박스 묶음(`RadioGroup`, `CheckboxGroup`), 아코디언의 항목과 제목과 버튼(`AccordionItem`, `AccordionHead`, `AccordionButton`), 아이콘(`Icon` 과 `SearchIcon` 같은 이름 붙은 아이콘)에 준 `ref` 가 비던 것을 고쳤습니다. `Button`, `IconButton`, `RadioGroup`, `CheckboxGroup`, `AccordionItem`, `AccordionHead`, `AccordionButton` 은 이제 타입도 `ref` 를 받습니다. `headingLevel` 을 준 아코디언에서도 `AccordionButton` 의 `ref` 는 제목 요소가 아니라 버튼을 가리킵니다.
- `shouldKeepMounted` 로 닫힌 아코디언 안에 Tab 이 들어가던 것을 고쳤습니다.
- **BREAKING** — 위 부품은 이제 함수가 아니라 `forwardRef` 컴포넌트입니다. JSX 로 쓰는 코드는 그대로입니다. `Button({ ... })` 처럼 함수로 직접 부르던 코드는 `<Button ... />` 으로 바꿔 주세요.
- **BREAKING** — React 18 타입(`@types/react@18`)에서 위 부품을 prop 타입을 더 좁게 적은 `ComponentType` 자리에 넣으면 타입 오류가 납니다. 자리에 적은 prop 타입을 부품의 타입과 같게 넓혀 주세요. 예를 들어 `SearchIcon` 을 받는 자리는 `ComponentType<{ size?: number }>` 가 아니라 `ComponentType<{ size?: number | string }>` 로 적습니다.
