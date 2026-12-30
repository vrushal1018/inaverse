import fs from "fs";
import path from "path";
import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  Header,
  HeadingLevel,
  HorizontalPositionRelativeFrom,
  ImageRun,
  Packer,
  Paragraph,
  Table,
  TableCell,
  TableLayoutType,
  TableRow,
  TextRun,
  VerticalAlign,
  VerticalPositionRelativeFrom,
  WidthType
} from "docx";
import { COMPANY } from "./config";

const LETTERHEAD = {
  phone: "+91 9156 802 555",
  email: "evolve@inaspaceworks.com",
  web: "inaspaceworks.com",
  address: "1st Floor, C-Wing, MBC Park, G.B. Road, Kasarvadavli, Thane West 400 615",
  subline: "An interior vertical of Ina TechFM"
};

const FONT = "Poppins";
const COLOR_DARK = "1A1A1A";
const COLOR_BODY = "4D4D4D";
const COLOR_MUTED = "6B6B6B";
const COLOR_RULE = "D5D5D5";
const COLOR_BLUE = "2494D4";

// A4 in twips (1 inch = 1440 twips, 210mm x 297mm)
const A4_WIDTH = 11906;
const A4_HEIGHT = 16838;
const MARGIN_X = 960; // ~64px
const CONTENT_WIDTH = A4_WIDTH - MARGIN_X * 2; // 9986 twips

const NO_BORDER = { style: BorderStyle.NONE, size: 0, color: "FFFFFF" };
const NO_BORDERS = { top: NO_BORDER, bottom: NO_BORDER, left: NO_BORDER, right: NO_BORDER };

function readPublicAsset(fileName: string): Buffer | null {
  try {
    return fs.readFileSync(path.join(process.cwd(), "public", fileName));
  } catch {
    return null;
  }
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)));
}

function parseInlineRuns(html: string, baseSize = 20): TextRun[] {
  const runs: TextRun[] = [];
  const tokenRe = /(<\/?(?:strong|b|em|i|u|br)\s*\/?>)/gi;
  let bold = false;
  let italics = false;
  let underline = false;
  let last = 0;
  let match: RegExpExecArray | null;

  const pushText = (raw: string) => {
    const cleaned = decodeHtmlEntities(raw.replace(/<[^>]+>/g, ""));
    if (!cleaned) return;
    runs.push(
      new TextRun({
        text: cleaned,
        font: FONT,
        size: baseSize,
        color: COLOR_DARK,
        bold,
        italics,
        ...(underline ? { underline: {} } : {})
      })
    );
  };

  while ((match = tokenRe.exec(html)) !== null) {
    if (match.index > last) pushText(html.slice(last, match.index));
    const tag = match[1].toLowerCase();
    if (tag.startsWith("<br")) {
      runs.push(new TextRun({ break: 1 }));
    } else if (tag === "<strong>" || tag === "<b>") {
      bold = true;
    } else if (tag === "</strong>" || tag === "</b>") {
      bold = false;
    } else if (tag === "<em>" || tag === "<i>") {
      italics = true;
    } else if (tag === "</em>" || tag === "</i>") {
      italics = false;
    } else if (tag === "<u>") {
      underline = true;
    } else if (tag === "</u>") {
      underline = false;
    }
    last = tokenRe.lastIndex;
  }

  if (last < html.length) pushText(html.slice(last));
  return runs.length > 0 ? runs : [new TextRun({ text: "", font: FONT, size: baseSize })];
}

function htmlToDocxChildren(html: string): Array<Paragraph | Table> {
  const children: Array<Paragraph | Table> = [];
  const sanitized = html
    .replace(/<\s*(script|style)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, "")
    .replace(/\r?\n/g, " ");

  const blockRe = /<(h[1-6]|p|li|table)[^>]*>([\s\S]*?)<\/\1>/gi;
  let match: RegExpExecArray | null;
  let matchedAny = false;

  while ((match = blockRe.exec(sanitized)) !== null) {
    matchedAny = true;
    const tag = match[1].toLowerCase();
    const inner = match[2];

    if (tag === "table") {
      const rows: TableRow[] = [];
      const trRe = /<tr[^>]*>([\s\S]*?)<\/tr>/gi;
      let trMatch: RegExpExecArray | null;
      let rowIdx = 0;

      while ((trMatch = trRe.exec(inner)) !== null) {
        const cellMatches: Array<{ isHeader: boolean; content: string }> = [];
        const cellRe = /<(th|td)[^>]*>([\s\S]*?)<\/\1>/gi;
        let cMatch: RegExpExecArray | null;
        while ((cMatch = cellRe.exec(trMatch[1])) !== null) {
          cellMatches.push({ isHeader: cMatch[1].toLowerCase() === "th", content: cMatch[2] });
        }
        if (cellMatches.length === 0) continue;

        const colWidth = Math.floor(CONTENT_WIDTH / cellMatches.length);
        rows.push(
          new TableRow({
            tableHeader: rowIdx === 0 && cellMatches.some((c) => c.isHeader),
            children: cellMatches.map(
              (c) =>
                new TableCell({
                  width: { size: colWidth, type: WidthType.DXA },
                  shading: c.isHeader ? { fill: "F3F6F9" } : undefined,
                  margins: { top: 80, bottom: 80, left: 100, right: 100 },
                  borders: {
                    top: { style: BorderStyle.SINGLE, size: 4, color: COLOR_RULE },
                    bottom: { style: BorderStyle.SINGLE, size: 4, color: COLOR_RULE },
                    left: { style: BorderStyle.SINGLE, size: 4, color: COLOR_RULE },
                    right: { style: BorderStyle.SINGLE, size: 4, color: COLOR_RULE }
                  },
                  children: [
                    new Paragraph({
                      spacing: { after: 0 },
                      children: parseInlineRuns(
                        c.isHeader ? `<b>${c.content}</b>` : c.content,
                        19
                      )
                    })
                  ]
                })
            )
          })
        );
        rowIdx++;
      }

      if (rows.length > 0) {
        children.push(
          new Table({
            width: { size: CONTENT_WIDTH, type: WidthType.DXA },
            layout: TableLayoutType.FIXED,
            rows
          })
        );
        children.push(new Paragraph({ spacing: { after: 140 }, children: [] }));
      }
    } else if (tag === "li") {
      children.push(
        new Paragraph({
          bullet: { level: 0 },
          spacing: { after: 80, line: 300 },
          children: parseInlineRuns(inner, 20)
        })
      );
    } else if (tag.startsWith("h")) {
      const levelNum = Number(tag[1]);
      const heading =
        levelNum === 1
          ? HeadingLevel.HEADING_1
          : levelNum === 2
            ? HeadingLevel.HEADING_2
            : HeadingLevel.HEADING_3;
      const size = levelNum === 1 ? 30 : levelNum === 2 ? 25 : 22;
      children.push(
        new Paragraph({
          heading,
          spacing: { before: 220, after: 100, line: 280 },
          children: parseInlineRuns(`<b>${inner}</b>`, size)
        })
      );
    } else {
      const runs = parseInlineRuns(inner, 20);
      children.push(
        new Paragraph({
          spacing: { after: 120, line: 320 },
          children: runs
        })
      );
    }
  }

  if (!matchedAny) {
    const plain = decodeHtmlEntities(sanitized.replace(/<[^>]+>/g, " ")).trim();
    if (plain) {
      for (const line of plain.split(/\n+/)) {
        children.push(
          new Paragraph({
            spacing: { after: 120, line: 320 },
            children: [new TextRun({ text: line.trim(), font: FONT, size: 20, color: COLOR_DARK })]
          })
        );
      }
    } else {
      children.push(new Paragraph({ children: [] }));
    }
  }

  return children;
}

/**
 * Generates a real Microsoft Word (.docx) file matching Ina_SpaceWorks_letterhead.html
 * with embedded PNG logo, right-aligned contact block, #2494d4 accent bar + #d5d5d5 rule,
 * floating bottom-right `i` watermark, and repeating footer on every A4 page.
 */
export async function buildLetterheadDocxBuffer(opts: {
  title: string;
  brand: "ITF" | "ISW";
  bodyHtml: string;
  authorEmail?: string;
}): Promise<Buffer> {
  const isIsw = opts.brand === "ISW";
  const logoFile = isIsw ? "ina-spaceworks-logo.png" : "ina-techfm-logo.png";
  const logoBuf = readPublicAsset(logoFile);
  const watermarkBuf = readPublicAsset("ina-i-watermark.png");

  const contactEmail = isIsw ? LETTERHEAD.email : opts.authorEmail || LETTERHEAD.email;
  const contactWeb = isIsw ? LETTERHEAD.web : COMPANY.web;
  const subline = isIsw ? LETTERHEAD.subline : COMPANY.legalName;

  // Dimensions preserving exact PNG aspect ratios
  const logoTransform = isIsw
    ? { width: 184, height: 57 } // 1110 x 341
    : { width: 100, height: 59 }; // 652 x 383

  const headerLogoChildren: Paragraph[] = [
    new Paragraph({
      spacing: { after: 0 },
      children: logoBuf
        ? [
            new ImageRun({
              type: "png",
              data: logoBuf,
              transformation: logoTransform
            })
          ]
        : [
            new TextRun({
              text: isIsw ? "ina space works" : "ina TECH FM",
              font: FONT,
              bold: true,
              size: 28,
              color: COLOR_BLUE
            })
          ]
    })
  ];

  const headerTable = new Table({
    width: { size: CONTENT_WIDTH, type: WidthType.DXA },
    layout: TableLayoutType.FIXED,
    borders: NO_BORDERS,
    rows: [
      new TableRow({
        children: [
          new TableCell({
            width: { size: Math.round(CONTENT_WIDTH * 0.58), type: WidthType.DXA },
            verticalAlign: VerticalAlign.CENTER,
            borders: NO_BORDERS,
            margins: { top: 0, bottom: 160, left: 0, right: 0 },
            children: headerLogoChildren
          }),
          new TableCell({
            width: { size: Math.round(CONTENT_WIDTH * 0.42), type: WidthType.DXA },
            verticalAlign: VerticalAlign.CENTER,
            borders: NO_BORDERS,
            margins: { top: 0, bottom: 160, left: 0, right: 0 },
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                spacing: { after: 20, line: 220 },
                children: [
                  new TextRun({
                    text: LETTERHEAD.phone,
                    font: FONT,
                    bold: true,
                    size: 17,
                    color: COLOR_DARK
                  })
                ]
              }),
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                spacing: { after: 20, line: 220 },
                children: [
                  new TextRun({
                    text: contactEmail,
                    font: FONT,
                    size: 17,
                    color: COLOR_BODY
                  })
                ]
              }),
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                spacing: { after: 0, line: 220 },
                children: [
                  new TextRun({
                    text: contactWeb,
                    font: FONT,
                    size: 17,
                    color: COLOR_BODY
                  })
                ]
              })
            ]
          })
        ]
      })
    ]
  });

  // Exact short blue accent bar (#2494d4, 56px ≈ 840 twips, 3px) + thin #d5d5d5 full-width line
  const dividerTable = new Table({
    width: { size: CONTENT_WIDTH, type: WidthType.DXA },
    layout: TableLayoutType.FIXED,
    borders: NO_BORDERS,
    rows: [
      new TableRow({
        children: [
          new TableCell({
            width: { size: 840, type: WidthType.DXA },
            borders: {
              top: { style: BorderStyle.SINGLE, size: 24, color: COLOR_BLUE },
              bottom: NO_BORDER,
              left: NO_BORDER,
              right: NO_BORDER
            },
            margins: { top: 0, bottom: 0, left: 0, right: 0 },
            children: [new Paragraph({ spacing: { after: 0 }, children: [new TextRun({ text: "", size: 2 })] })]
          }),
          new TableCell({
            width: { size: CONTENT_WIDTH - 840, type: WidthType.DXA },
            borders: {
              top: { style: BorderStyle.SINGLE, size: 6, color: COLOR_RULE },
              bottom: NO_BORDER,
              left: NO_BORDER,
              right: NO_BORDER
            },
            margins: { top: 0, bottom: 0, left: 0, right: 0 },
            children: [new Paragraph({ spacing: { after: 0 }, children: [new TextRun({ text: "", size: 2 })] })]
          })
        ]
      })
    ]
  });

  const pillarRuns = (label: string, suffix = "     "): TextRun[] => [
    new TextRun({
      text: label,
      font: FONT,
      size: 19,
      color: COLOR_MUTED,
      characterSpacing: 36
    }),
    new TextRun({
      text: "works",
      font: FONT,
      bold: true,
      size: 19,
      color: COLOR_DARK
    }),
    new TextRun({
      text: suffix,
      font: FONT,
      size: 19
    })
  ];

  // Narrow right margin to clear the bottom-right `i` watermark (right: 150px)
  const footerWidth = CONTENT_WIDTH - 1290;

  const footerChildren: Array<Paragraph | Table> = [];
  if (watermarkBuf) {
    footerChildren.push(
      new Paragraph({
        spacing: { after: 0 },
        children: [
          new ImageRun({
            type: "png",
            data: watermarkBuf,
            transformation: { width: 88, height: 128 },
            floating: {
              behindDocument: true,
              allowOverlap: true,
              horizontalPosition: {
                relative: HorizontalPositionRelativeFrom.PAGE,
                offset: Math.round((A4_WIDTH - 1320) * 635) // twips -> EMU (right edge)
              },
              verticalPosition: {
                relative: VerticalPositionRelativeFrom.PAGE,
                offset: Math.round((A4_HEIGHT - 1920) * 635) // bottom edge
              }
            }
          })
        ]
      })
    );
  }

  footerChildren.push(
    new Table({
      width: { size: footerWidth, type: WidthType.DXA },
      layout: TableLayoutType.FIXED,
      borders: NO_BORDERS,
      rows: [
        new TableRow({
          children: [
            new TableCell({
              width: { size: footerWidth, type: WidthType.DXA },
              borders: {
                top: NO_BORDER,
                left: NO_BORDER,
                right: NO_BORDER,
                bottom: { style: BorderStyle.SINGLE, size: 6, color: COLOR_RULE }
              },
              margins: { top: 0, bottom: 120, left: 0, right: 0 },
              children: [
                new Paragraph({
                  spacing: { after: 0 },
                  children: [
                    ...pillarRuns("design"),
                    ...pillarRuns("build"),
                    ...pillarRuns("manage"),
                    ...pillarRuns("care", "")
                  ]
                })
              ]
            })
          ]
        }),
        new TableRow({
          children: [
            new TableCell({
              width: { size: footerWidth, type: WidthType.DXA },
              borders: NO_BORDERS,
              margins: { top: 100, bottom: 0, left: 0, right: 0 },
              children: [
                new Paragraph({
                  spacing: { after: 20, line: 220 },
                  children: [
                    new TextRun({
                      text: LETTERHEAD.address,
                      font: FONT,
                      size: 16,
                      color: COLOR_BODY
                    })
                  ]
                }),
                new Paragraph({
                  spacing: { after: 0, line: 220 },
                  children: [
                    new TextRun({
                      text: subline,
                      font: FONT,
                      bold: true,
                      size: 16,
                      color: COLOR_DARK
                    })
                  ]
                })
              ]
            })
          ]
        })
      ]
    })
  );

  const doc = new Document({
    title: opts.title,
    creator: "Ina TechFM Portal",
    background: {
      color: "FFFFFF"
    },
    sections: [
      {
        properties: {
          page: {
            size: { width: A4_WIDTH, height: A4_HEIGHT },
            margin: {
              top: 2100,
              bottom: 1620,
              left: MARGIN_X,
              right: MARGIN_X,
              header: 720,
              footer: 540
            }
          }
        },
        headers: {
          default: new Header({
            children: [headerTable, dividerTable]
          })
        },
        footers: {
          default: new Footer({
            children: footerChildren
          })
        },
        children: htmlToDocxChildren(opts.bodyHtml)
      }
    ]
  });

  return Buffer.from(await Packer.toBuffer(doc));
}
