import { createContext, useContext, useReducer, type ReactNode } from "react";
import type { ReviewField, ReviewValues } from "@/lib/review-fields";

export const EMPTY_REVIEW_VALUES: ReviewValues = {
  tenantNameAgreement: null, tenantNameNotice: null, landlordName: null,
  propertyAddressAgreement: null, propertyAddressNotice: null, propertyType: null,
  contractStartDate: null, contractEndDate: null, currentAnnualRent: null,
  securityDeposit: null, currency: null, proposedAnnualRent: null, noticeReceivedDate: null,
};

type RenewalState = {
  agreement: File | null;
  notice: File | null;
  extractedValues: ReviewValues | null;
  values: ReviewValues;
  reviewed: boolean;
  confirmedValues: ReviewValues | null;
};
type Action =
  | { type: "document"; key: "agreement" | "notice"; file: File | null }
  | { type: "extracted"; values: ReviewValues }
  | { type: "edit"; key: ReviewField; value: string }
  | { type: "reviewed"; reviewed: boolean }
  | { type: "confirm" };

function reducer(state: RenewalState, action: Action): RenewalState {
  switch (action.type) {
    case "document":
      if (state[action.key] === action.file) return state;
      return { ...state, [action.key]: action.file, extractedValues: null, values: { ...EMPTY_REVIEW_VALUES }, reviewed: false, confirmedValues: null };
    case "extracted":
      return { ...state, extractedValues: { ...action.values }, values: { ...action.values }, reviewed: false, confirmedValues: null };
    case "edit":
      return { ...state, values: { ...state.values, [action.key]: action.value }, confirmedValues: null };
    case "reviewed":
      return { ...state, reviewed: action.reviewed, confirmedValues: null };
    case "confirm":
      return state.reviewed ? { ...state, confirmedValues: { ...state.values } } : state;
  }
}

function useRenewalStore() {
  const [state, dispatch] = useReducer(reducer, {
    agreement: null, notice: null, extractedValues: null,
    values: { ...EMPTY_REVIEW_VALUES }, reviewed: false, confirmedValues: null,
  });
  return {
    ...state,
    confirmed: state.confirmedValues !== null,
    setAgreement: (file: File | null) => dispatch({ type: "document", key: "agreement", file }),
    setNotice: (file: File | null) => dispatch({ type: "document", key: "notice", file }),
    setExtractedValues: (values: ReviewValues) => dispatch({ type: "extracted", values }),
    update: (key: ReviewField, value: string) => dispatch({ type: "edit", key, value }),
    setReviewed: (reviewed: boolean) => dispatch({ type: "reviewed", reviewed }),
    confirm: () => dispatch({ type: "confirm" }),
  };
}

const RenewalContext = createContext<ReturnType<typeof useRenewalStore> | null>(null);

/** In-memory, per React tree: survives navigation, not refresh; never stores files server-side. */
export function RenewalStateProvider({ children }: { children: ReactNode }) {
  const store = useRenewalStore();
  return <RenewalContext.Provider value={store}>{children}</RenewalContext.Provider>;
}

export function useRenewalState() {
  const store = useContext(RenewalContext);
  if (!store) throw new Error("useRenewalState requires RenewalStateProvider");
  return store;
}