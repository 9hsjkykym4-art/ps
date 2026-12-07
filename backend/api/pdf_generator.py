import os
from datetime import datetime
from django.conf import settings


def generate_invoice_pdf(invoice):
    try:
        from reportlab.lib.pagesizes import A4
        from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
        from reportlab.lib.units import cm
        from reportlab.lib import colors
        from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
        from reportlab.lib.enums import TA_CENTER, TA_LEFT

        media_dir = os.path.join(settings.MEDIA_ROOT, 'invoices')
        os.makedirs(media_dir, exist_ok=True)

        filename = f'invoice_{invoice.id}_{invoice.session.plate_number}.pdf'
        filepath = os.path.join(media_dir, filename)

        doc = SimpleDocTemplate(filepath, pagesize=A4)
        styles = getSampleStyleSheet()
        story = []

        title_style = ParagraphStyle(
            'Title',
            parent=styles['Heading1'],
            fontSize=20,
            alignment=TA_CENTER,
            spaceAfter=20,
        )
        story.append(Paragraph('СЧЁТ НА ОПЛАТУ ПАРКОВКИ', title_style))
        story.append(Spacer(1, 0.5 * cm))

        session = invoice.session
        entry = session.entry_time.strftime('%d.%m.%Y %H:%M')
        exit_t = session.exit_time.strftime('%d.%m.%Y %H:%M') if session.exit_time else '—'
        duration = f'{session.duration_minutes} мин.' if session.duration_minutes else '—'
        space = f'#{session.parking_space.number}' if session.parking_space else '—'

        data = [
            ['Параметр', 'Значение'],
            ['Номер счёта', f'#{invoice.id}'],
            ['Гос. номер автомобиля', session.plate_number],
            ['Парковочное место', space],
            ['Время въезда', entry],
            ['Время выезда', exit_t],
            ['Длительность', duration],
            ['Стоимость', f'{invoice.amount} руб.'],
            ['Дата выставления', invoice.created_at.strftime('%d.%m.%Y %H:%M')],
        ]

        table = Table(data, colWidths=[8 * cm, 9 * cm])
        table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#1a1a2e')),
            ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
            ('FONTSIZE', (0, 0), (-1, 0), 12),
            ('FONTNAME', (0, 0), (-1, -1), 'Helvetica'),
            ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, colors.HexColor('#f5f5f5')]),
            ('GRID', (0, 0), (-1, -1), 0.5, colors.grey),
            ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
            ('PADDING', (0, 0), (-1, -1), 8),
        ]))

        story.append(table)
        story.append(Spacer(1, 1 * cm))
        story.append(Paragraph(
            f'<b>ИТОГО К ОПЛАТЕ: {invoice.amount} руб.</b>',
            ParagraphStyle('Total', parent=styles['Normal'], fontSize=16, alignment=TA_CENTER)
        ))

        doc.build(story)
        return os.path.join('invoices', filename)

    except ImportError:
        return None
