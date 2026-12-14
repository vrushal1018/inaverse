import { COMPANY } from "./config";

export type DocType = "PROFORMA" | "TAX";

/** Indian financial year label for a date: 11 Dec 2026 -> "26-27". */
export function fyLabel(d = new Date()) {
  const y = d.getFullYear() % 100;
  const startYear = d.getMonth() >= 3 ? y : y - 1;
  return `${String(startYear).padStart(2, "0")}-${String((startYear + 1) % 100).padStart(2, "0")}`;
}

/** One series per document type per financial year, all under Ina TechFM. ITF/PI/26-27/0001 */
export function formatNumber(type: DocType, seq: number, d = new Date()) {
  return `ITF/${type === "PROFORMA" ? "PI" : "TI"}/${fyLabel(d)}/${String(seq).padStart(4, "0")}`;
}

export type TaxLine = { label: string; rate: number; amount: number };

/** Intra-state supply -> CGST + SGST; inter-state -> IGST. */
export function gst(taxable: number, placeOfSupply: string, ratePct = 18): { lines: TaxLine[]; total: number } {
  const intra = placeOfSupply === COMPANY.stateCode;
  const tax = Math.round(taxable * ratePct) / 100;
  const lines: TaxLine[] = intra
    ? [
        { label: `CGST ${ratePct / 2}%`, rate: ratePct / 2, amount: tax / 2 },
        { label: `SGST ${ratePct / 2}%`, rate: ratePct / 2, amount: tax / 2 }
      ]
    : [{ label: `IGST ${ratePct}%`, rate: ratePct, amount: tax }];
  return { lines, total: taxable + tax };
}

/** A B2B tax invoice needs an IRN + QR from the IRP if e-invoicing applies to Ina TechFM (AATO over ₹5 crore in any year since 2017-18). */
export function needsIrn(type: DocType, clientGstin?: string) {
  return type === "TAX" && !!clientGstin && clientGstin.trim().length === 15;
}

export const GSTIN_RE = /^[0-3][0-9][A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;
