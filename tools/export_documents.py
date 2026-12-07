"""Generate editable Word files and printable PDFs from the project materials."""
import html
import json
from pathlib import Path
import re

from docx import Document
from docx.shared import Inches, Pt, RGBColor
from reportlab.lib import colors
from reportlab.lib.enums import TA_LEFT
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import inch
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, KeepTogether

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'deliverables'
FONT_DIR = Path('C:/Windows/Fonts')


def word_export(data, path):
    doc = Document()
    sec = doc.sections[0]
    sec.top_margin = sec.bottom_margin = Inches(.8)
    sec.left_margin = sec.right_margin = Inches(.85)
    style = doc.styles['Normal']
    style.font.name = 'Calibri'
    style.font.size = Pt(11)
    style.paragraph_format.line_spacing = 1.17
    style.paragraph_format.space_after = Pt(8)
    for name in ['Title', 'Heading 1', 'Heading 2']:
        doc.styles[name].font.color.rgb = RGBColor.from_string('203D34')
    doc.add_heading(data['title'], 0)
    doc.add_paragraph(data['subtitle'], 'Subtitle')
    doc.add_paragraph(data['author'])
    if data.get('intro'):
        doc.add_paragraph(data['intro'])
    for section in data['sections']:
        doc.add_heading(section['heading'], 1)
        if section.get('cue'):
            p = doc.add_paragraph()
            run = p.add_run('On screen: ' + section['cue'])
            run.italic = True
            run.font.color.rgb = RGBColor.from_string('586158')
        for para in section['paragraphs']:
            doc.add_paragraph(para)
    doc.add_heading('References and source notes' if 'narrative' in path.name else 'Recording notes', 1)
    for ref in data['references']:
        doc.add_paragraph(ref)
    footer = sec.footer.paragraphs[0]
    footer.text = 'The Rigged Menu · Quan Do · PHIL120 / GNSX184'
    footer.style = doc.styles['Caption']
    doc.core_properties.title = data['title'] + ' — ' + data['subtitle']
    doc.core_properties.author = 'Quan Do'
    doc.core_properties.subject = 'Feminism, ethics, bodily discipline, and responsibility'
    doc.save(path)


def pdf_export(data, path):
    pdfmetrics.registerFont(TTFont('ProjectSerif', str(FONT_DIR / 'georgia.ttf')))
    pdfmetrics.registerFont(TTFont('ProjectSans', str(FONT_DIR / 'calibri.ttf')))
    pdfmetrics.registerFont(TTFont('ProjectSansBold', str(FONT_DIR / 'calibrib.ttf')))
    pine = colors.HexColor('#203d34')
    styles = {
        'title': ParagraphStyle('Title', fontName='ProjectSerif', fontSize=34, leading=39, textColor=pine, spaceAfter=12),
        'subtitle': ParagraphStyle('Sub', fontName='ProjectSans', fontSize=13, leading=18, textColor=colors.HexColor('#a63d25'), spaceAfter=8),
        'body': ParagraphStyle('Body', fontName='ProjectSans', fontSize=11, leading=15.5, spaceAfter=10, textColor=colors.HexColor('#24392f'), splitLongWords=True),
        'heading': ParagraphStyle('Head', fontName='ProjectSansBold', fontSize=14, leading=18, textColor=pine, spaceBefore=16, spaceAfter=9, keepWithNext=True),
        'note': ParagraphStyle('Note', fontName='ProjectSans', fontSize=10, leading=14, spaceAfter=10, textColor=colors.HexColor('#586158'), splitLongWords=True)
    }
    story = [Paragraph(html.escape(data['title']), styles['title']),
             Paragraph(html.escape(data['subtitle']), styles['subtitle']),
             Paragraph(html.escape(data['author']), styles['note']), Spacer(1, 9)]
    if data.get('intro'):
        story.append(Paragraph(html.escape(data['intro']), styles['note']))
    for section in data['sections']:
        story.append(Paragraph(html.escape(section['heading']), styles['heading']))
        if section.get('cue'):
            story.append(Paragraph('On screen: ' + html.escape(section['cue']), styles['note']))
        for text in section['paragraphs']:
            story.append(Paragraph(html.escape(text), styles['body']))
    story.append(Paragraph('References and source notes' if 'narrative' in path.name else 'Recording notes', styles['heading']))
    for ref in data['references']:
        story.append(Paragraph(html.escape(ref), styles['note']))

    def footer(canvas, doc):
        canvas.saveState()
        canvas.setStrokeColor(colors.HexColor('#c3c7b8'))
        canvas.line(.8 * inch, .55 * inch, 7.7 * inch, .55 * inch)
        canvas.setFont('ProjectSans', 8)
        canvas.setFillColor(colors.HexColor('#586158'))
        canvas.drawString(.8 * inch, .36 * inch, 'The Rigged Menu · Quan Do · PHIL120 / GNSX184')
        canvas.drawRightString(7.7 * inch, .36 * inch, str(doc.page))
        canvas.restoreState()

    SimpleDocTemplate(str(path), pagesize=(8.5 * inch, 11 * inch),
        rightMargin=.8 * inch, leftMargin=.8 * inch, topMargin=.72 * inch, bottomMargin=.77 * inch,
        title=data['title'] + ' — ' + data['subtitle'], author='Quan Do').build(story, onFirstPage=footer, onLaterPages=footer)


def main():
    OUT.mkdir(exist_ok=True)
    materials = json.loads((ROOT / 'tools/documents.json').read_text(encoding='utf-8'))
    for key, title in [('narrative', 'project-narrative'), ('presentation', 'presentation-script')]:
        word_export(materials[key], OUT / (title + '.docx'))
        pdf_export(materials[key], OUT / (title + '.pdf'))
        words = sum(len(re.findall(r"\b[\w’'-]+\b", para)) for section in materials[key]['sections'] for para in section['paragraphs'])
        print(title + ': ' + str(words) + ' words (excluding headings, cues, and references); DOCX and PDF exported.')


if __name__ == '__main__':
    main()
