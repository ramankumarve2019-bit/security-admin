/**
 * Minimal, dependency-free PDF writer.
 *
 * Produces valid PDF 1.4 documents with Helvetica text, lines and filled
 * rectangles — enough for tax invoices and payslips.
 */

export type PdfTextOptions = {
  size?: number;
  bold?: boolean;
  color?: [number, number, number];
  align?: "left" | "center" | "right";
  maxWidth?: number;
};

export type PdfLine = {
  x: number;
  y: number;
  width: number;
  height?: number;
  color?: [number, number, number];
};

export type PdfTableColumn = {
  label: string;
  x: number;
  width: number;
  align?: "left" | "right";
};

const A4_WIDTH = 595.28;
const A4_HEIGHT = 841.89;
const MARGIN = 40;

function escapePdfText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)")
    // WinAnsi cannot encode these; drop them instead of emitting broken bytes.
    .replace(/[^\x20-\x7E\u00A0-\u00FF]/g, "?");
}

function estimateTextWidth(text: string, size: number): number {
  // Helvetica average glyph width is roughly 0.5em; bold slightly wider.
  return text.length * size * 0.5;
}

export class PdfDocument {
  private readonly pages: string[] = [];
  private current: string[] = [];
  private readonly pageHeight = A4_HEIGHT;

  constructor(private readonly title = "Document") {}

  addPage() {
    if (this.current.length > 0) this.pages.push(this.current.join("\n"));
    this.current = [];
    return this;
  }

  private ensurePage() {
    if (this.current.length === 0) this.addPage();
  }

  text(
    x: number,
    y: number,
    value: string,
    options: PdfTextOptions = {},
  ): this {
    this.ensurePage();
    const size = options.size ?? 10;
    const font = options.bold ? "/F2" : "/F1";
    const [r, g, b] = options.color ?? [0.1, 0.12, 0.16];
    let cursorX = x;

    if (options.align && options.align !== "left") {
      const width = estimateTextWidth(value, size);
      const boxWidth = options.maxWidth ?? A4_WIDTH - MARGIN * 2;
      if (options.align === "center") cursorX = x + (boxWidth - width) / 2;
      if (options.align === "right") cursorX = x + boxWidth - width;
    }

    this.current.push(
      `BT ${font} ${size} Tf ${r} ${g} ${b} rg 1 0 0 1 ${cursorX.toFixed(2)} ${(
        this.pageHeight - y
      ).toFixed(2)} Tm (${escapePdfText(value)}) Tj ET`,
    );
    return this;
  }

  line(x: number, y: number, width: number, color: [number, number, number] = [0.8, 0.83, 0.88]): this {
    this.ensurePage();
    const [r, g, b] = color;
    this.current.push(
      `${r} ${g} ${b} RG 0.7 w ${x.toFixed(2)} ${(this.pageHeight - y).toFixed(2)} m ${(
        x + width
      ).toFixed(2)} ${(this.pageHeight - y).toFixed(2)} l S`,
    );
    return this;
  }

  rect(
    x: number,
    y: number,
    width: number,
    height: number,
    color: [number, number, number] = [0.95, 0.96, 0.98],
  ): this {
    this.ensurePage();
    const [r, g, b] = color;
    this.current.push(
      `${r} ${g} ${b} rg ${x.toFixed(2)} ${(this.pageHeight - y - height).toFixed(
        2,
      )} ${width.toFixed(2)} ${height.toFixed(2)} re f`,
    );
    return this;
  }

  /** Renders a simple table with a header row. */
  table(
    columns: PdfTableColumn[],
    rows: string[][],
    options: { startY?: number; rowHeight?: number } = {},
  ): number {
    const rowHeight = options.rowHeight ?? 18;
    let y = options.startY ?? 120;

    this.rect(MARGIN, y, A4_WIDTH - MARGIN * 2, rowHeight, [0.93, 0.95, 0.98]);
    for (const column of columns) {
      this.text(column.x, y + 12, column.label, {
        size: 9,
        bold: true,
        align: column.align ?? "left",
        maxWidth: column.width,
      });
    }
    y += rowHeight;

    for (const row of rows) {
      if (y > this.pageHeight - 60) {
        this.addPage();
        y = 80;
      }
      for (let i = 0; i < columns.length; i += 1) {
        const column = columns[i]!;
        const value = row[i] ?? "";
        this.text(column.x, y + 12, value, {
          size: 9,
          align: column.align ?? "left",
          maxWidth: column.width,
        });
      }
      this.line(MARGIN, y + rowHeight, A4_WIDTH - MARGIN * 2, [0.9, 0.92, 0.95]);
      y += rowHeight;
    }

    return y;
  }

  build(): Buffer {
    if (this.current.length > 0) this.pages.push(this.current.join("\n"));
    if (this.pages.length === 0) this.pages.push("");

    const objects: string[] = [];
    const push = (body: string) => {
      objects.push(body);
      return objects.length;
    };

    const fontRegular = push(
      "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>",
    );
    const fontBold = push(
      "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>",
    );

    const pagesObjIndex = objects.length + 1 + this.pages.length + 1;
    const contentIndexes = this.pages.map((content) => push(
      `<< /Length ${Buffer.byteLength(content, "latin1")} >>\nstream\n${content}\nendstream`,
    ));

    const pageIndexes = this.pages.map((_, index) =>
      push(
        `<< /Type /Page /Parent ${pagesObjIndex} 0 R /MediaBox [0 0 ${A4_WIDTH} ${A4_HEIGHT}] /Resources << /Font << /F1 ${fontRegular} 0 R /F2 ${fontBold} 0 R >> >> /Contents ${contentIndexes[index]} 0 R >>`,
      ),
    );

    const pagesIndex = push(
      `<< /Type /Pages /Kids [${pageIndexes.map((i) => `${i} 0 R`).join(" ")}] /Count ${pageIndexes.length} >>`,
    );
    const infoIndex = push(
      `<< /Title (${escapePdfText(this.title)}) /Producer (Sentinel Workforce) >>`,
    );
    const catalogIndex = push(
      `<< /Type /Catalog /Pages ${pagesIndex} 0 R >>`,
    );

    let output = "%PDF-1.4\n";
    const offsets: number[] = [];

    objects.forEach((body, index) => {
      offsets.push(output.length);
      output += `${index + 1} 0 obj\n${body}\nendobj\n`;
    });

    const xrefOffset = output.length;
    output += `xref\n0 ${objects.length + 1}\n`;
    output += "0000000000 65535 f \n";
    for (const offset of offsets) {
      output += `${String(offset).padStart(10, "0")} 00000 n \n`;
    }
    output += `trailer\n<< /Size ${objects.length + 1} /Root ${catalogIndex} 0 R /Info ${infoIndex} 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

    return Buffer.from(output, "latin1");
  }
}

export const PDF_PAGE_WIDTH = A4_WIDTH;
export const PDF_PAGE_HEIGHT = A4_HEIGHT;
export const PDF_MARGIN = MARGIN;
