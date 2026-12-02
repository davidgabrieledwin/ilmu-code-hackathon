"""Generate PolicyPulse project documentation as DOCX and PDF from doc-content.yaml."""
import sys, os
import yaml
from docx import Document
from docx.shared import Pt, Inches, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import cm
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import (SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle,
                                Image, PageBreak, KeepTogether, ListFlowable, ListItem)

BASE = os.path.dirname(os.path.abspath(__file__))
os.chdir(os.path.dirname(BASE))  # policypulse root, so docs/architecture.png resolves

with open(os.path.join(BASE, "doc-content.yaml"), encoding="utf-8") as f:
    content = yaml.safe_load(f)

meta = content["meta"]
sections = content["sections"]

ACCENT = colors.HexColor("#2563eb")
DARK = colors.HexColor("#0f172a")
GRAY = colors.HexColor("#64748b")
LIGHT = colors.HexColor("#f1f5f9")

# ============================ DOCX ============================
doc = Document()

# page setup
for section in doc.sections:
    section.top_margin = Inches(1); section.bottom_margin = Inches(1)
    section.left_margin = Inches(1); section.right_margin = Inches(1)

style = doc.styles["Normal"]
style.font.name = "Calibri"; style.font.size = Pt(11)
style.paragraph_format.space_after = Pt(6)

# Cover
for _ in range(6): doc.add_paragraph()
t = doc.add_paragraph(); t.alignment = WD_ALIGN_PARAGRAPH.CENTER
r = t.add_run(meta["title"]); r.font.size = Pt(26); r.font.bold = True; r.font.color.rgb = RGBColor(0x0F, 0x17, 0x2A)
st = doc.add_paragraph(); st.alignment = WD_ALIGN_PARAGRAPH.CENTER
r = st.add_run(meta["subtitle"]); r.font.size = Pt(14); r.font.color.rgb = RGBColor(0x25, 0x63, 0xEB)
for _ in range(8): doc.add_paragraph()
for line in [f"Author: {meta['author']}", f"Date: {meta['date']}", f"Repository: {meta['repo']}"]:
    p = doc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = p.add_run(line); r.font.size = Pt(11); r.font.color.rgb = RGBColor(0x64, 0x74, 0x8B)
doc.add_page_break()

def add_heading(text, level):
    doc.add_heading(text, level=level)

def add_bullets(items):
    for it in items:
        doc.add_paragraph(it, style="List Bullet")

def add_numbered(items):
    for it in items:
        doc.add_paragraph(it, style="List Number")

def add_table(header, rows):
    table = doc.add_table(rows=1 + len(rows), cols=len(header))
    table.style = "Light Grid Accent 1"
    for j, h in enumerate(header):
        cell = table.rows[0].cells[j]
        cell.text = h
        for p in cell.paragraphs:
            for r in p.runs: r.font.bold = True
    for i, row in enumerate(rows):
        for j, v in enumerate(row):
            table.rows[i + 1].cells[j].text = str(v)
    doc.add_paragraph()

def add_image(path, caption):
    doc.add_picture(path, width=Inches(6.0))
    doc.paragraphs[-1].alignment = WD_ALIGN_PARAGRAPH.CENTER
    cap = doc.add_paragraph(); cap.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = cap.add_run(caption); r.font.size = Pt(9); r.italic = True
    r.font.color.rgb = RGBColor(0x64, 0x74, 0x8B)

for sec in sections:
    add_heading(sec["heading"], 1)
    for block in sec["blocks"]:
        if "p" in block:
            doc.add_paragraph(block["p"])
        elif "bullets" in block:
            add_bullets(block["bullets"])
        elif "numbered" in block:
            add_numbered(block["numbered"])
        elif "h3" in block:
            add_heading(block["h3"], 2)
        elif "table" in block:
            add_table(block["table"]["header"], block["table"]["rows"])
        elif "image" in block:
            add_image(block["image"], block.get("caption", ""))

doc_path = os.path.join(BASE, "PolicyPulse-Documentation.docx")
doc.save(doc_path)
print("DOCX written:", doc_path)

# ============================ PDF ============================
pdf_path = os.path.join(BASE, "PolicyPulse-Documentation.pdf")
doc_pdf = SimpleDocTemplate(pdf_path, pagesize=A4,
                            leftMargin=2 * cm, rightMargin=2 * cm,
                            topMargin=2 * cm, bottomMargin=2 * cm,
                            title=meta["title"], author="ILMUcode",
                            subject=meta["subtitle"], creator="PolicyPulse")

ss = getSampleStyleSheet()
h1 = ParagraphStyle("H1", parent=ss["Heading1"], fontSize=16, textColor=DARK, spaceBefore=18, spaceAfter=8)
h2 = ParagraphStyle("H2", parent=ss["Heading2"], fontSize=13, textColor=ACCENT, spaceBefore=12, spaceAfter=6)
body = ParagraphStyle("Body", parent=ss["Normal"], fontSize=10, leading=15, textColor=DARK)
cap = ParagraphStyle("Cap", parent=ss["Normal"], fontSize=8.5, textColor=GRAY, alignment=1)
cell = ParagraphStyle("Cell", parent=ss["Normal"], fontSize=9, leading=12)
cellh = ParagraphStyle("CellH", parent=cell, fontName="Helvetica-Bold", textColor=colors.white)

def make_table(header, rows):
    data = [[Paragraph(h, cellh) for h in header]]
    for row in rows:
        data.append([Paragraph(str(v), cell) for v in row])
    avail = A4[0] - 4 * cm
    weights = [1] * len(header)
    t = Table(data, colWidths=[avail * w / sum(weights) for w in weights], hAlign="CENTER", repeatRows=1)
    t.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), ACCENT),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, LIGHT]),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#cbd5e1")),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LEFTPADDING", (0, 0), (-1, -1), 6), ("RIGHTPADDING", (0, 0), (-1, -1), 6),
        ("TOPPADDING", (0, 0), (-1, -1), 5), ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
    ]))
    return t

story = []
# Cover page
story.append(Spacer(1, 6 * cm))
story.append(Paragraph(meta["title"], ParagraphStyle("Cov", parent=ss["Title"], fontSize=24, textColor=DARK, alignment=1)))
story.append(Spacer(1, 0.5 * cm))
story.append(Paragraph(meta["subtitle"], ParagraphStyle("CovS", parent=ss["Normal"], fontSize=13, textColor=ACCENT, alignment=1)))
story.append(Spacer(1, 5 * cm))
for line in [f"Author: {meta['author']}", f"Date: {meta['date']}", f"Repository: {meta['repo']}"]:
    story.append(Paragraph(line, ParagraphStyle("CovM", parent=ss["Normal"], fontSize=10, textColor=GRAY, alignment=1, leading=18)))
story.append(PageBreak())

def fmt(text):
    return text.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")

for sec in sections:
    story.append(Paragraph(fmt(sec["heading"]), h1))
    for block in sec["blocks"]:
        if "p" in block:
            story.append(Paragraph(fmt(block["p"]), body))
            story.append(Spacer(1, 6))
        elif "bullets" in block:
            for i in block["bullets"]:
                story.append(Paragraph("•  " + fmt(i), ParagraphStyle("B", parent=body, leftIndent=14, spaceAfter=3)))
            story.append(Spacer(1, 6))
        elif "numbered" in block:
            for n, i in enumerate(block["numbered"], 1):
                story.append(Paragraph(f"{n}.  " + fmt(i), ParagraphStyle("N", parent=body, leftIndent=14, spaceAfter=3)))
            story.append(Spacer(1, 6))
        elif "h3" in block:
            story.append(Paragraph(fmt(block["h3"]), h2))
        elif "table" in block:
            story.append(make_table(block["table"]["header"], block["table"]["rows"]))
            story.append(Spacer(1, 10))
        elif "image" in block:
            img_path = block["image"]
            from PIL import Image as PILImage
            with PILImage.open(img_path) as im:
                w, h = im.size
            disp_w = min(16.5 * cm, avail := (A4[0] - 4 * cm))
            disp_h = disp_w * h / w
            if disp_h > 20 * cm:
                disp_h = 20 * cm; disp_w = disp_h * w / h
            img = Image(img_path, width=disp_w, height=disp_h)
            img.hAlign = "CENTER"
            # NOTE: KeepTogether directly after PageBreak hits a reportlab 5.1.3 bug,
            # so image and caption are added as standalone flowables.
            story.append(img)
            story.append(Spacer(1, 4))
            story.append(Paragraph(fmt(block.get("caption", "")), cap))
            story.append(Spacer(1, 10))

doc_pdf.build(story)
print("PDF written:", pdf_path)
