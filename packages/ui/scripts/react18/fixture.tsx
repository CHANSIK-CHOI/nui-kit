// React 18 검사의 시험 화면 — run.mjs 가 임시 앱에 복사해 타입 검사, 서버 그리기, 브라우저에 함께 쓴다.
// 이 저장소의 tsconfig 로는 검사하지 않는다(여기 깔린 것은 React 19 타입이다).
//
// 새 공개 컴포넌트를 더하면 여기에도 그린다. ref 를 받으면 `ref={ref("이름")}` 을 주고, 받지 않으면 NO_REF 에
// 이유와 함께 적는다. 둘 다 빠지면 run.mjs 가 「안 본 컴포넌트」로 실패한다.
import { useEffect, version, type ComponentType, type ReactNode } from "react";
import { useForm } from "react-hook-form";
import { Star } from "lucide-react";
// biome-ignore lint/correctness/noUndeclaredDependencies: 이 저장소가 아니라 run.mjs 가 만드는 임시 앱에 깐다
import * as Popover from "@radix-ui/react-popover";
import * as Kit from "@nui-kit/react";
import * as KitNext from "@nui-kit/react/next";
import * as KitRhf from "@nui-kit/react/rhf";

type Probe = {
  react: string;
  refs: string[];
  components: string[];
  noRef: string[];
  splitIconRefs: string[];
};
declare global {
  interface Window {
    react18Probe?: Probe;
  }
}

const caught = new Set<string>();
/**
 * 컴포넌트에 줄 ref. 값이 오면 이름을 남긴다(Select 는 요소가 아니라 react-select 인스턴스가 온다).
 * 펼쳐서(`{...}`) 주지 않는다. 펼치면 타입이 ref 를 막는 컴포넌트에 줘도 타입 검사가 지나간다
 */
const ref = (name: string) => (value: unknown) => {
  if (value) caught.add(name);
};

type Slot = { current: SVGSVGElement | null };
const fill = (slot: Slot) => (element: SVGSVGElement | null) => {
  slot.current = element;
};
/** `icon` 엘리먼트가 들고 온 ref(own)와 `Icon` 에 준 ref(given). 둘 다 같은 SVG 를 받아야 한다 */
const iconRefs: Record<"lucide" | "svg", { own: Slot; given: Slot }> = {
  lucide: { own: { current: null }, given: { current: null } },
  svg: { own: { current: null }, given: { current: null } },
};
const splitIconRefs = () =>
  Object.entries(iconRefs)
    .filter(
      ([, { own, given }]) => !own.current || own.current !== given.current,
    )
    .map(
      ([name, { own, given }]) =>
        `${name} — icon 의 ref ${own.current ? "받음" : "빔"}, Icon 의 ref ${given.current ? "받음" : "빔"}`,
    );

const TAKES_NO_REF = "React 19 에서도 ref 를 받지 않는다";
const RHF_OWNS_REF = "안쪽 입력의 ref 를 react-hook-form 이 쓴다";
const NO_REF: Record<string, string> = {
  ButtonGroup: TAKES_NO_REF,
  ButtonGroupItem: TAKES_NO_REF,
  Message: TAKES_NO_REF,
  Accordion: TAKES_NO_REF,
  AccordionPanel: TAKES_NO_REF,
  Tooltip: TAKES_NO_REF,
  Toast: TAKES_NO_REF,
  LayerPopup: TAKES_NO_REF,
  BottomSheet: TAKES_NO_REF,
  FullPopup: TAKES_NO_REF,
  PopupHost: TAKES_NO_REF,
  ToastHost: TAKES_NO_REF,
  RHFTextfield: RHF_OWNS_REF,
  RHFSearch: RHF_OWNS_REF,
  RHFPassword: RHF_OWNS_REF,
  RHFTextarea: RHF_OWNS_REF,
  RHFCheckbox: RHF_OWNS_REF,
  RHFRadio: RHF_OWNS_REF,
  RHFSwitch: RHF_OWNS_REF,
  RHFSelect: RHF_OWNS_REF,
  RHFMultiSelect: RHF_OWNS_REF,
  RHFDatepicker: RHF_OWNS_REF,
  RHFDateRangePicker: RHF_OWNS_REF,
  RHFDateMultiplePicker: RHF_OWNS_REF,
};

const options = [
  { value: "a", label: "서울" },
  { value: "b", label: "부산" },
];

function Buttons() {
  return (
    <section>
      <Kit.Button ref={ref("Button")}>버튼</Kit.Button>
      <Kit.IconButton ref={ref("IconButton")} aria-label="아이콘 버튼">
        <Kit.CloseIcon ref={ref("CloseIcon")} />
      </Kit.IconButton>
      <KitNext.ButtonLink ref={ref("ButtonLink")} href="#link">
        링크
      </KitNext.ButtonLink>
      <Kit.ButtonGroup>
        <Kit.ButtonGroupItem>
          <Kit.Button>묶음</Kit.Button>
        </Kit.ButtonGroupItem>
      </Kit.ButtonGroup>
      <Kit.Icon ref={ref("Icon")} viewBox="0 0 24 24">
        <path d="M0 0h24v24z" />
      </Kit.Icon>
      {/* 콜백과 객체를 엇갈려 준다 */}
      <Kit.Icon
        ref={iconRefs.lucide.given}
        icon={<Star ref={fill(iconRefs.lucide.own)} />}
      />
      <Kit.Icon
        ref={fill(iconRefs.svg.given)}
        icon={<svg ref={iconRefs.svg.own} viewBox="0 0 24 24" />}
      />
      <Kit.DelIcon ref={ref("DelIcon")} />
      <Kit.AttentionIcon ref={ref("AttentionIcon")} />
      <Kit.SuccessIcon ref={ref("SuccessIcon")} />
      <Kit.InfoIcon ref={ref("InfoIcon")} />
      <Kit.WarningIcon ref={ref("WarningIcon")} />
      <Kit.SearchIcon ref={ref("SearchIcon")} />
      <Kit.ShowPwIcon ref={ref("ShowPwIcon")} />
      <Kit.HidePwIcon ref={ref("HidePwIcon")} />
      <Kit.CalendarIcon ref={ref("CalendarIcon")} />
      <Kit.SpinnerIcon ref={ref("SpinnerIcon")} />
    </section>
  );
}

function Fields() {
  return (
    <section>
      <Kit.Checkbox ref={ref("Checkbox")} aria-label="체크" />
      <Kit.CheckboxGroup ref={ref("CheckboxGroup")} aria-label="체크 묶음">
        <Kit.Checkbox aria-label="묶음 체크" value="1" />
      </Kit.CheckboxGroup>
      <Kit.RadioGroup ref={ref("RadioGroup")} name="radio" aria-label="라디오">
        <Kit.Radio ref={ref("Radio")} value="1" aria-label="하나" />
      </Kit.RadioGroup>
      <Kit.Switch ref={ref("Switch")} aria-label="스위치" />
      <Kit.Textfield ref={ref("Textfield")} aria-label="글" />
      <Kit.Search ref={ref("Search")} aria-label="찾기" />
      <Kit.Password ref={ref("Password")} aria-label="비밀번호" />
      <Kit.Textarea ref={ref("Textarea")} aria-label="긴 글" />
      <Kit.Message infoMessage="안내" />
      <Kit.Field ref={ref("Field")}>
        <Kit.FieldHeader ref={ref("FieldHeader")}>
          <Kit.FieldLabel ref={ref("FieldLabel")}>이름표</Kit.FieldLabel>
        </Kit.FieldHeader>
        <Kit.FieldGrid ref={ref("FieldGrid")}>
          <Kit.FieldItem ref={ref("FieldItem")}>
            <Kit.Textfield />
          </Kit.FieldItem>
        </Kit.FieldGrid>
        <Kit.FieldMessage ref={ref("FieldMessage")}>안내 글</Kit.FieldMessage>
      </Kit.Field>
      <Kit.Select ref={ref("Select")} aria-label="고르기" options={options} />
      <Kit.MultiSelect
        ref={ref("MultiSelect")}
        aria-label="여럿 고르기"
        options={options}
      />
      <Kit.Datepicker ref={ref("Datepicker")} aria-label="날짜" />
      <Kit.DateRangePicker ref={ref("DateRangePicker")} aria-label="기간" />
      <Kit.DateMultiplePicker
        ref={ref("DateMultiplePicker")}
        aria-label="여러 날짜"
      />
    </section>
  );
}

function Disclosure() {
  return (
    <section>
      <Kit.Accordion>
        <Kit.AccordionItem ref={ref("AccordionItem")} index={0}>
          <Kit.AccordionHead ref={ref("AccordionHead")}>
            <Kit.AccordionButton ref={ref("AccordionButton")}>
              질문
            </Kit.AccordionButton>
          </Kit.AccordionHead>
          <Kit.AccordionPanel>답</Kit.AccordionPanel>
        </Kit.AccordionItem>
      </Kit.Accordion>
      <Kit.Accordion shouldKeepMounted>
        <Kit.AccordionItem index={0}>
          <Kit.AccordionButton>남기는 질문</Kit.AccordionButton>
          <Kit.AccordionPanel>
            <button type="button">패널 안 버튼</button>
          </Kit.AccordionPanel>
        </Kit.AccordionItem>
      </Kit.Accordion>
      <Kit.Tooltip content="풍선 글">
        <button type="button">풍선 대상</button>
      </Kit.Tooltip>
      <Kit.Toast open={false} message="닫힌 토스트" />
    </section>
  );
}

function Rhf() {
  const { control } = useForm();
  const bind = (name: string) => ({ control, name, "aria-label": name });
  return (
    <form>
      <KitRhf.RHFTextfield {...bind("text")} />
      <KitRhf.RHFSearch {...bind("search")} />
      <KitRhf.RHFPassword {...bind("password")} />
      <KitRhf.RHFTextarea {...bind("area")} />
      <KitRhf.RHFCheckbox {...bind("check")} />
      <KitRhf.RHFRadio {...bind("radio")} value="x" />
      <KitRhf.RHFSwitch {...bind("switch")} />
      <KitRhf.RHFSelect {...bind("select")} options={options} />
      <KitRhf.RHFMultiSelect {...bind("multi")} options={options} />
      <KitRhf.RHFDatepicker {...bind("date")} />
      <KitRhf.RHFDateRangePicker {...bind("range")} />
      <KitRhf.RHFDateMultiplePicker {...bind("dates")} />
    </form>
  );
}

const Layer = (props: Kit.LayerPopupComponentProps) => (
  <Kit.LayerPopup {...props} title="레이어 제목">
    <button type="button" onClick={() => props.onRequestClose()}>
      레이어 닫기
    </button>
  </Kit.LayerPopup>
);
const Sheet = (props: Kit.BottomSheetComponentProps) => (
  <Kit.BottomSheet {...props} title="시트 제목">
    <button type="button" onClick={() => props.onRequestClose()}>
      시트 닫기
    </button>
  </Kit.BottomSheet>
);
const Full = (props: Kit.FullPopupComponentProps) => (
  <Kit.FullPopup {...props} title="전체 제목">
    <button type="button" onClick={() => props.onRequestClose()}>
      전체 닫기
    </button>
  </Kit.FullPopup>
);

/** 열어야 그려지는 것. 버튼 이름은 browser.mjs 의 POPUPS 와 짝이다 */
function Popups() {
  const alert = Kit.useAlert();
  const confirm = Kit.useConfirm();
  const layer = Kit.useLayerPopup();
  const sheet = Kit.useBottomSheet();
  const full = Kit.useFullPopup();
  const toast = Kit.useToast();
  const openers: Record<string, () => void> = {
    "알림 열기": () => alert.open({ title: "알림", confirmLabel: "알림 닫기" }),
    "물음 열기": () =>
      confirm.open({ title: "물음", confirmLabel: "물음 닫기" }),
    "레이어 열기": () => layer.open({ component: Layer }),
    "시트 열기": () => sheet.open({ component: Sheet }),
    "전체 열기": () => full.open({ component: Full }),
    "토스트 열기": () => toast.open({ message: "토스트 글" }),
  };
  return (
    <section>
      {Object.entries(openers).map(([name, open]) => (
        <button key={name} type="button" onClick={open}>
          {name}
        </button>
      ))}
    </section>
  );
}

/** 남의 라이브러리는 트리거의 ref 로 자리를 잡는다. ref 가 비면 팝오버가 화면 왼쪽 위로 간다 */
const OtherLibrary = () => (
  <div style={{ margin: "40px 0 0 300px" }}>
    <Popover.Root>
      <Popover.Trigger asChild>
        <Kit.Button>팝오버 열기</Kit.Button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content data-popover="">팝오버 글</Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  </div>
);

const Hosts = ({ children }: { children: ReactNode }) => (
  <Kit.PopupHost>
    <Kit.ToastHost>{children}</Kit.ToastHost>
  </Kit.PopupHost>
);

const isComponent = (value: unknown): value is ComponentType =>
  typeof value === "function" ||
  (typeof value === "object" && value !== null && "$$typeof" in value);
const componentNames = (entry: object) =>
  Object.entries(entry)
    .filter(([name, value]) => /^[A-Z]/.test(name) && isComponent(value))
    .map(([name]) => name);

export function Fixture() {
  useEffect(() => {
    window.react18Probe = {
      react: version,
      refs: [...caught],
      components: componentNames({ ...Kit, ...KitNext, ...KitRhf }),
      noRef: Object.keys(NO_REF),
      splitIconRefs: splitIconRefs(),
    };
  }, []);
  return (
    <Hosts>
      <main>
        <Buttons />
        <Fields />
        <Disclosure />
        <Rhf />
        <Popups />
        <OtherLibrary />
      </main>
    </Hosts>
  );
}
