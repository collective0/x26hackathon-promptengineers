import type { RentalDraft } from "@/lib/calendar/drafts";

export function downloadDraftText(draft: RentalDraft) {
  const lines = [
    draft.title,
    "DRAFT FOR REVIEW",
    ...draft.sections.flatMap((section) => ["", section.heading, ...section.lines]),
    ...(draft.officialUrl ? ["", draft.officialUrl] : []),
  ];
  saveFile(new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" }), `${draft.filename}.txt`);
}

function saveFile(file: Blob, filename: string) {
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function downloadDraftPdf(draft: RentalDraft) {
  const { PDFDocument, StandardFonts, rgb } = await import("pdf-lib");
  const output = await PDFDocument.create();
  output.setTitle(draft.title);
  const font = await output.embedFont(StandardFonts.Helvetica);
  const bold = await output.embedFont(StandardFonts.HelveticaBold);
  const page = output.addPage([612, 792]);
  const ink = rgb(0.08, 0.13, 0.18);
  let y = 730;
  const printable = (text: string) => text.replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, "-").replace(/[^\x20-\x7e\xa0-\xff]/g, "?");

  function row(message: string, options: { size: number; bold: boolean }) {
    const face = options.bold ? bold : font;
    let line = "";
    const draw = () => {
      page.drawText(line, { x: 48, y, size: options.size, font: face, color: ink });
      y -= options.size + 7;
    };
    for (const word of printable(message).split(" ")) {
      const next = line ? `${line} ${word}` : word;
      if (face.widthOfTextAtSize(next, options.size) > 516) { draw(); line = word; }
      else line = next;
    }
    draw();
  }

  row(draft.title, { size: 20, bold: true });
  row("DRAFT FOR REVIEW", { size: 10, bold: true });
  for (const section of draft.sections) {
    y -= 14;
    row(section.heading, { size: 14, bold: true });
    for (const line of section.lines) row(line, { size: 11, bold: false });
  }
  if (draft.officialUrl) {
    y -= 14;
    row("Official Ontario form", { size: 12, bold: true });
    row(draft.officialUrl, { size: 9, bold: false });
  }
  const bytes = Uint8Array.from(await output.save());
  saveFile(new Blob([bytes.buffer], { type: "application/pdf" }), `${draft.filename}.pdf`);
}

export async function downloadOntarioLease(draft: RentalDraft) {
  const [template, { fillOntarioLease }] = await Promise.all([
    fetch("/api/documents/lease-template"), import("./ontario-lease-pdf"),
  ]);
  if (!template.ok) throw new Error("The Ontario lease template is temporarily unavailable.");
  const bytes = Uint8Array.from(await fillOntarioLease(await template.arrayBuffer(), draft.fields));
  saveFile(new Blob([bytes.buffer], { type: "application/pdf" }), "turnover-ontario-standard-lease-draft.pdf");
}
