import { createContext, useContext, useReducer, type ReactNode } from "react";
import type { ReviewField, ReviewValues } from "@/lib/review-fields";
import { isAcceptableDraft, type RenewalBackendResult } from "@/lib/renewal-api";
import { EMPTY_FINANCIAL_VALUES, type FinancialValues } from "@/lib/review-assessment";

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
  financialValues: FinancialValues;
  reviewed: boolean;
  confirmedValues: ReviewValues | null;
  confirmedFinancialValues: FinancialValues | null;
  backendResult: RenewalBackendResult | null;
  /** Tenant-edited draft text; null means the original AI draft is shown. */
  draftText: string | null;
  draftApproved: boolean;
};
type Action =
  | { type: "document"; key: "agreement" | "notice"; file: File | null }
  | { type: "extracted"; values: ReviewValues }
  | { type: "edit"; key: ReviewField; value: string }
  | { type: "editFinancial"; key: keyof FinancialValues; value: string }
  | { type: "reviewed"; reviewed: boolean }
  | { type: "clearConfirmation" }
  | { type: "backendResult"; result: RenewalBackendResult | null }
  | { type: "draftText"; text: string | null }
  | { type: "draftApproved"; approved: boolean }
  | { type: "confirm" };

function withoutConfirmation(state: RenewalState): RenewalState {
  return { ...state, confirmedValues: null, confirmedFinancialValues: null, backendResult: null, draftText: null, draftApproved: false };
}

function reducer(state: RenewalState, action: Action): RenewalState {
  switch (action.type) {
    case "document":
      if (state[action.key] === action.file) return state;
      return {
        ...withoutConfirmation(state),
        [action.key]: action.file,
        extractedValues: null,
        values: { ...EMPTY_REVIEW_VALUES },
        reviewed: false,
      };
    case "extracted":
      return {
        ...withoutConfirmation(state),
        extractedValues: { ...action.values },
        values: { ...action.values },
        reviewed: false,
      };
    case "edit":
      return { ...withoutConfirmation(state), values: { ...state.values, [action.key]: action.value } };
    case "editFinancial":
      return { ...withoutConfirmation(state), financialValues: { ...state.financialValues, [action.key]: action.value } };
    case "reviewed":
      return { ...withoutConfirmation(state), reviewed: action.reviewed };
    case "clearConfirmation":
      return withoutConfirmation(state);
    case "backendResult":
      return {
        ...state,
        backendResult: action.result && !isAcceptableDraft(action.result)
          ? { ...action.result, draft: null }
          : action.result,
        draftText: null,
        draftApproved: false,
      };
    case "draftText":
      // Any change to the displayed text, including restoring the original, withdraws approval.
      return isAcceptableDraft(state.backendResult)
        ? { ...state, draftText: action.text, draftApproved: false }
        : state;
    case "draftApproved":
      return isAcceptableDraft(state.backendResult) &&
        (!action.approved || (state.draftText ?? state.backendResult?.draft ?? "").trim() !== "")
        ? { ...state, draftApproved: action.approved }
        : state;
    case "confirm":
      return state.reviewed
        ? {
            ...state,
            confirmedValues: { ...state.values },
            confirmedFinancialValues: { ...state.financialValues },
          }
        : state;
  }
}

function useRenewalStore() {
  const [state, dispatch] = useReducer(reducer, {
    agreement: null, notice: null, extractedValues: null,
    values: { ...EMPTY_REVIEW_VALUES }, financialValues: { ...EMPTY_FINANCIAL_VALUES },
    reviewed: false, confirmedValues: null, confirmedFinancialValues: null,
    backendResult: null, draftText: null, draftApproved: false,
  });
  return {
    ...state,
    confirmed: state.confirmedValues !== null && state.confirmedFinancialValues !== null,
    setAgreement: (file: File | null) => dispatch({ type: "document", key: "agreement", file }),
    setNotice: (file: File | null) => dispatch({ type: "document", key: "notice", file }),
    setExtractedValues: (values: ReviewValues) => dispatch({ type: "extracted", values }),
    update: (key: ReviewField, value: string) => dispatch({ type: "edit", key, value }),
    updateFinancial: (key: keyof FinancialValues, value: string) => dispatch({ type: "editFinancial", key, value }),
    setReviewed: (reviewed: boolean) => dispatch({ type: "reviewed", reviewed }),
    clearConfirmation: () => dispatch({ type: "clearConfirmation" }),
    setBackendResult: (result: RenewalBackendResult | null) => dispatch({ type: "backendResult", result }),
    setDraftText: (text: string | null) => dispatch({ type: "draftText", text }),
    setDraftApproved: (approved: boolean) => dispatch({ type: "draftApproved", approved }),
    confirm: () => dispatch({ type: "confirm" }),
  };
}

const RenewalContext = createContext<ReturnType<typeof useRenewalStore> | null>(null);

/** In-memory, per React tree: survives navigation, not refresh; never stores files in browser storage. */
export function RenewalStateProvider({ children }: { children: ReactNode }) {
  const store = useRenewalStore();
  return <RenewalContext.Provider value={store}>{children}</RenewalContext.Provider>;
}

export function useRenewalState() {
  const store = useContext(RenewalContext);
  if (!store) throw new Error("useRenewalState requires RenewalStateProvider");
  return store;
}
