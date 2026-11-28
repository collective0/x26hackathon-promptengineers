import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import type { DraftInput } from "@/lib/calendar/drafts";

// Positions in the Ontario flat 2229E (2020/12) PDF. The 14 source pages
// remain in place and the draft values are editable AcroForm widgets.
export async function fillOntarioLease(source: ArrayBuffer, draft: DraftInput) {
  const pdf = await PDFDocument.load(source);
  const [parties, term] = pdf.getPages();
  if (pdf.getPageCount() !== 14 || parties.getWidth() !== 612 || parties.getHeight() !== 792 ||
      term.getWidth() !== 612 || term.getHeight() !== 792) throw new Error("Ontario lease version changed.");
  const form = pdf.getForm();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const ink = rgb(0.02, 0.17, 0.45);
  const pt = (pixels: number) => pixels / 1.4;

  function setField(page: typeof parties, name: string, value: string, x: number, baseline: number, width: number, fontSize = 9) {
    const field = form.createTextField(name);
    field.addToPage(page, { x: pt(x), y: page.getHeight() - pt(baseline), width: pt(width), height: pt(16),
      borderWidth: 0, textColor: ink });
    field.setFontSize(fontSize);
    if (value) field.setText(value);
  }

  function check(name: string, x: number, y: number, checked: boolean) {
    const field = form.createCheckBox(name);
    field.addToPage(term, { x: pt(x), y: term.getHeight() - pt(y), width: pt(14), height: pt(14), borderWidth: 0, textColor: ink });
    if (checked) field.check();
  }

  parties.drawText("DRAFT FOR REVIEW", { x: 21, y: 715, size: 10, font, color: ink });
  setField(parties, "Landlord legal name", draft.landlord, 54, 479, 763);
  draft.tenant.split(";").map((name) => name.trim()).filter(Boolean).slice(0, 4).forEach((name, index) => {
    const [last, first] = name.includes(",") ? [name.split(",")[0].trim(), name.slice(name.indexOf(",") + 1).trim()]
      : [name.split(/\s+/).at(-1) ?? "", name.split(/\s+/).slice(0, -1).join(" ")];
    setField(parties, `Tenant ${index + 1} last name`, last, 54, 626 + index * 38, 440);
    setField(parties, `Tenant ${index + 1} first name`, first, 508, 626 + index * 38, 317);
  });
  const street = /^(\d+[a-z]?)\s+(.+?)(?:\s+(?:#|unit\s+|apt\.?\s*)\s*(\S+))?$/i.exec(draft.address);
  setField(parties, "Rental unit number", street?.[3] ?? "", 29, 871, 267);
  setField(parties, "Rental street number", street?.[1] ?? "", 306, 871, 113);
  setField(parties, "Rental street name", street?.[2] ?? draft.address, 432, 871, 393);
  setField(parties, "Rental city", draft.city, 29, 909, 390);
  setField(parties, "Rental postal code", draft.postal.toUpperCase(), 710, 909, 115);

  setField(term, "Tenancy start date", draft.eventDate.replaceAll("-", "/"), 180, 493, 120);
  check("Fixed term tenancy", 29, 556, Boolean(draft.termEnd));
  check("Monthly tenancy", 29, 594, !draft.termEnd);
  setField(term, "Fixed term end date", draft.termEnd.replaceAll("-", "/"), 256, 559, 121);
  setField(term, "Monthly due day", String(draft.rentDay), 213, 749, 140);
  check("Monthly rent payment", 55, 777, true);
  const rent = (draft.rentCents / 100).toFixed(2);
  setField(term, "Base monthly rent", rent, 504, 869, 201);
  setField(term, "Total monthly rent", rent, 504, 1036, 201);
  pdf.setTitle("Ontario standard lease - unsigned draft");
  form.updateFieldAppearances(font);
  return pdf.save();
}
