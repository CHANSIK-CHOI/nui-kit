# Changesets — 변경 큐

컴포넌트 제작/수정 시 **문서 갱신·배포까지 원스텝으로 진행하지 않는다**는 원칙에 따라,
"무엇이 바뀌었는지"를 이 폴더에 쌓아두고 나중에 문서 반영·배포로 넘긴다.

```
컴포넌트 작업 → npx changeset  → .changeset/*.md 생성 (변경 큐 적재)
                                    ↓
                        (나중에) 문서 동기화 / 릴리스
```

- 변경 기록: `npm run changeset`
- 공개 CSS 변수를 없앨 때: minor changeset 본문에 `**BREAKING** 없앤 CSS 변수:` 로 시작하는 줄을 두고 없앤 이름을 하나씩 백틱으로 적는다. 길면 쉼표 뒤에서 줄을 바꾼다. 한 CSS 파일에서만 없애고 다른 파일에는 남기면 ``**BREAKING** 없앤 CSS 변수(`font-pretendard.css`):`` 처럼 파일 이름을 적고, 파일마다 한 줄씩 둔다. 적지 않은 이름이 사라지면 `verify:pkg` 가 막는다
- 버전 반영: `npm run version-packages`
- 배포:      정식 버전은 `v*` 태그를 push, 프리릴리즈는 GitHub Actions 의 Release 에서 Run workflow(`dist_tag` 는 `next`) → CI(`.github/workflows/release.yml`)
