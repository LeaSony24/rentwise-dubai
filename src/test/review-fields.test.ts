import { describe, expect, it } from "vitest";
import { SYNTHETIC_EXTRACTION, documentMismatches, missingImportantFields } from "@/lib/review-fields";

describe("review fields", () => {
  it("flags a tenant-name mismatch between documents", () => {
    const m = documentMismatches({ ...SYNTHETIC_EXTRACTION, tenantNameNotice: "Someone Else" });
    expect(m.tenantName).toBe(true);
  });
  it("flags a property-address mismatch, ignoring case and spacing", () => {
    expect(documentMismatches(SYNTHETIC_EXTRACTION).propertyAddress).toBe(true);
    const same = { ...SYNTHETIC_EXTRACTION, propertyAddressNotice: " unit 000, example tower,  sample district " };
    expect(documentMismatches(same).propertyAddress).toBe(false);
  });
  it("does not call a missing value a mismatch", () => {
    expect(documentMismatches({ ...SYNTHETIC_EXTRACTION, tenantNameNotice: null }).tenantName).toBe(false);
  });
  it("lists missing important fields but not optional property type", () => {
    const missing = missingImportantFields({ ...SYNTHETIC_EXTRACTION, proposedAnnualRent: "" });
    expect(missing).toEqual(["proposedAnnualRent"]);
  });
});
