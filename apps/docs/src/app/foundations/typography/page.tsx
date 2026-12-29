import { TokenTable } from "@/components/TokenTable";

export const metadata = { title: "타이포그래피" };

/** 크기·행간·자간이 같은 번호로 묶인다. 값은 tokens.md §3-3 과 같은 출처다. */
const SCALE: { n: number; px: number; lh: string; ls: string }[] = [
  { n: 1, px: 13, lh: "1.5", ls: "0" },
  { n: 2, px: 14, lh: "1.5", ls: "0" },
  { n: 3, px: 16, lh: "1.5", ls: "0" },
  { n: 4, px: 18, lh: "1.5", ls: "0" },
  { n: 5, px: 20, lh: "1.5", ls: "0" },
];

/** 열 조합이 전부다 — design-system.md §5 와 같은 출처다. */
const ROLES: [string, string, string, string][] = [
  [
    "입력값 · 본문",
    "3",
    "regular",
    "Textfield · Textarea · Select 값 · 옵션 · placeholder",
  ],
  ["액션 라벨", "3", "bold", "Button(text 버튼 포함) · Datepicker 년월"],
  [
    "항목 제목",
    "3",
    "regular · 펼침은 bold",
    "Accordion 제목 — 굵기가 열림을 말한다",
  ],
  [
    "액션 라벨 (large)",
    "4",
    "bold",
    'Button · IconButton · ButtonLink 의 size="large"',
  ],
  [
    "보조 텍스트",
    "2",
    "regular",
    "Popup 본문 · Accordion 본문 · Tooltip · Select 안내",
  ],
  [
    "라벨 · 값 강조",
    "2",
    "regular",
    "Field 라벨 · Datepicker 날짜 · Select 태그 · Toast 메시지",
  ],
  [
    "액션 라벨 (small)",
    "2",
    "bold",
    "Button small · Datepicker 월 드롭다운 · Toast 액션",
  ],
  ["캡션 · 설명 · 메시지", "1", "regular", "Field 설명 · Message · 에러 문구"],
  ["그룹 라벨", "1", "regular", "Select 그룹 헤딩"],
  ["요일 · 소제목", "1", "bold", "Datepicker 요일"],
  ["제목", "5", "bold", "Popup 제목"],
];

export default function TypographyPage() {
  return (
    <>
      <h1>타이포그래피</h1>
      <p className="doc-lead">
        크기와 행간, 자간에 <strong>같은 번호</strong>를 붙였다.{" "}
        <code>font-size-3</code> 를 쓰면 <code>line-height-3</code> 와{" "}
        <code>letter-spacing-3</code> 가 짝이다. 셋을 따로 고르지 않아도 된다.
      </p>

      <h2>글꼴</h2>
      <p>
        라이브러리는 글꼴을 싣지 않는다. <code>--nui-font-family-base</code> 가{" "}
        <code>inherit</code> 라 컴포넌트는 소비자 페이지의 글꼴을 그대로 따른다.
        Pretendard 를 고르는 CSS 한 장은 킷이 준다. 이 문서 사이트도 그 파일로{" "}
        <strong>Pretendard</strong>(가변 글꼴, 유니코드 범위별 동적 서브셋)를
        쓴다. 고딕 계열이고 가변 글꼴 하나로 400~700 을 전부 낸다.
      </p>
      <pre className="doc-code">
        <code>{`npm i pretendard
// app/layout.tsx
import "@nui-kit/react/styles/index.css";
import "@nui-kit/react/styles/font-pretendard.css";
// 전역 CSS. 라벨, 에러 문구, 툴팁은 body 글꼴을 따른다
body { font-family: var(--nui-font-family-base); }`}</code>
      </pre>

      <h2>스케일</h2>
      <div className="doc-example">
        <div className="doc-example__preview">
          {SCALE.map((s) => (
            <div key={s.n} className="doc-typescale">
              <span className="doc-typescale__meta">
                <span className="doc-token-name">{s.n}</span>
                {s.px}px · 행간 {s.lh}
              </span>
              <span
                style={{
                  fontSize: `var(--nui-font-size-${s.n})`,
                  lineHeight: `var(--nui-line-height-${s.n})`,
                  letterSpacing: `var(--nui-letter-spacing-${s.n}, normal)`,
                }}
              >
                다람쥐 헌 쳇바퀴에 타고파 Handgloves 0123
              </span>
            </div>
          ))}
        </div>
        <p className="doc-example__caption">
          번호는 1부터 5까지 순서대로다. 컴포넌트는 다섯을 다 쓴다. 4번(18px)은
          large 버튼의 라벨이다. 새 크기가 필요하면 끝 번호로 더한다.
        </p>
      </div>

      <h2>행간과 자간</h2>
      <p>
        행간은 전 스케일 1.5 배수이고 자간은 0 이다. 같은 번호의 크기 · 행간 ·
        자간이 한 벌이라 <code>typo(2)</code> 처럼 번호 하나로 셋이 함께 붙는다.
        글자 크기를 덮어도 비율이 유지되도록 행간은 배수(unitless)다.
      </p>

      <div className="doc-table-wrap">
        <table className="doc-table">
          <thead>
            <tr>
              <th>번호</th>
              <th>크기</th>
              <th>행간(배수)</th>
              <th>자간</th>
            </tr>
          </thead>
          <tbody>
            {SCALE.map((s) => (
              <tr key={s.n}>
                <th scope="row">
                  <span className="doc-token-name">{s.n}</span>
                </th>
                <td>{s.px}px</td>
                <td>
                  {s.lh} → {Math.round(s.px * Number(s.lh))}px
                </td>
                <td>{s.ls}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="doc-note">
        행간은 배수라 단위가 없다. <code>font-size</code> 를 덮어써도 비율이
        유지된다. 절대값(rem)이면 크기만 바뀌었을 때 행간이 깨진다.
      </div>

      <h2>역할이 정해지면 스케일이 결정된다</h2>
      <p>&quot;이건 라벨인가 캡션인가&quot;만 물으면 크기와 굵기가 따라온다.</p>
      <div className="doc-table-wrap">
        <table className="doc-table">
          <thead>
            <tr>
              <th>역할</th>
              <th>크기</th>
              <th>굵기</th>
              <th>쓰는 곳</th>
            </tr>
          </thead>
          <tbody>
            {ROLES.map(([role, size, weight, where]) => (
              <tr key={role}>
                <th scope="row" className="doc-wrap">
                  {role}
                </th>
                <td>
                  <span className="doc-token-name">font-size-{size}</span>
                </td>
                <td>{weight}</td>
                <td className="doc-wrap">{where}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2>굵기는 두 단계다</h2>
      <p>
        regular(400)와 bold(700)만 쓴다. 정부 가이드라인(KRDS)의 표준형 서체
        규격이 두 굵기이고, 굵기가 셋 이상이면 위계가 흐려진다. 라벨 · 날짜 ·
        태그는 regular, 버튼 · 제목 · 요일은 bold 다.
      </p>
      <div className="doc-example">
        <div
          className="doc-example__preview doc-example__row"
          style={{ gap: 24 }}
        >
          {[
            ["regular", 400],
            ["bold", 700],
          ].map(([name, w]) => (
            <div key={name as string} style={{ textAlign: "center" }}>
              <div
                style={{
                  fontSize: "var(--nui-font-size-5)",
                  fontWeight: `var(--nui-font-weight-${name})`,
                }}
              >
                Aa 가나
              </div>
              <span className="doc-token-name">
                {name} · {w}
              </span>
            </div>
          ))}
        </div>
        <p className="doc-example__caption">
          500 · 600 · 800 은 없다. 강조가 필요하면 bold 다.
        </p>
      </div>

      <h2 id="typography">전체 토큰</h2>
      <TokenTable group="typography" />
    </>
  );
}
