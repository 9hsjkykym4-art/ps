import os
from django.utils import timezone
from django.conf import settings
from django.core.mail import send_mail, EmailMessage
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser

from .models import ParkingSpace, VehicleSession, AccessWhitelist, AccessLog, Invoice
from .serializers import (
    ParkingSpaceSerializer, VehicleSessionSerializer,
    AccessWhitelistSerializer, AccessLogSerializer, InvoiceSerializer
)
from .video_processor import process_video
from .pdf_generator import generate_invoice_pdf


def get_or_create_spaces():
    total = getattr(settings, 'PARKING_TOTAL_SPACES', 20)
    for i in range(1, total + 1):
        ParkingSpace.objects.get_or_create(number=i)


class ParkingSpacesView(APIView):
    def get(self, request):
        get_or_create_spaces()
        spaces = ParkingSpace.objects.all()
        serializer = ParkingSpaceSerializer(spaces, many=True)
        total = spaces.count()
        free = spaces.filter(status=ParkingSpace.STATUS_FREE).count()
        occupied = total - free
        return Response({
            'spaces': serializer.data,
            'total': total,
            'free': free,
            'occupied': occupied,
        })


class UploadVideoView(APIView):
    parser_classes = [MultiPartParser, FormParser]

    def post(self, request):
        video_file = request.FILES.get('video')
        demo_only = request.data.get('demo_only', 'false').lower() == 'true'

        if not video_file:
            return Response({'error': 'Видеофайл не передан'}, status=status.HTTP_400_BAD_REQUEST)

        media_dir = os.path.join(settings.MEDIA_ROOT, 'videos')
        os.makedirs(media_dir, exist_ok=True)

        import time as _time
        safe_name = f"{int(_time.time())}_{video_file.name.replace(' ', '_')}"
        video_path = os.path.join(media_dir, safe_name)

        with open(video_path, 'wb') as f:
            for chunk in video_file.chunks():
                f.write(chunk)

        video_url = request.build_absolute_uri(f'{settings.MEDIA_URL}videos/{safe_name}')

        if not demo_only:
            get_or_create_spaces()
        detected = process_video(video_path)

        sessions_created = []
        for detection in detected:
            plate = detection['plate_number']

            if demo_only:
                sessions_created.append({
                    'plate_number': plate,
                    'status': 'demo',
                    'session_id': None,
                    'space': None,
                    'timestamp': detection.get('timestamp'),
                    'timestamp_seconds': detection.get('timestamp_seconds', 0),
                    'confidence': detection.get('confidence'),
                    'demo': detection.get('demo', False),
                })
                continue

            existing = VehicleSession.objects.filter(
                plate_number=plate,
                status=VehicleSession.STATUS_ACTIVE
            ).first()

            if existing:
                sessions_created.append({
                    'plate_number': plate,
                    'status': 'already_active',
                    'session_id': existing.id,
                    'space': existing.parking_space.number if existing.parking_space else None,
                    'confidence': detection.get('confidence'),
                    'timestamp': detection.get('timestamp'),
                    'timestamp_seconds': detection.get('timestamp_seconds', 0),
                    'demo': detection.get('demo', False),
                })
                continue

            free_space = ParkingSpace.objects.filter(status=ParkingSpace.STATUS_FREE).first()

            session = VehicleSession.objects.create(
                plate_number=plate,
                parking_space=free_space,
                entry_time=timezone.now(),
                status=VehicleSession.STATUS_ACTIVE,
            )

            if free_space:
                free_space.status = ParkingSpace.STATUS_OCCUPIED
                free_space.current_vehicle = plate
                free_space.save()

            sessions_created.append({
                'plate_number': plate,
                'status': 'created',
                'session_id': session.id,
                'space': free_space.number if free_space else None,
                'timestamp': detection.get('timestamp'),
                'timestamp_seconds': detection.get('timestamp_seconds', 0),
                'confidence': detection.get('confidence'),
                'demo': detection.get('demo', False),
            })

        return Response({
            'detected': len(detected),
            'sessions': sessions_created,
            'video_url': video_url,
            'message': f'Обнаружено {len(detected)} автомобилей',
        })


class ExitVehicleView(APIView):
    def post(self, request):
        session_id = request.data.get('session_id')
        plate_number = request.data.get('plate_number')

        if session_id:
            session = VehicleSession.objects.filter(
                id=session_id,
                status=VehicleSession.STATUS_ACTIVE
            ).first()
        elif plate_number:
            session = VehicleSession.objects.filter(
                plate_number=plate_number,
                status=VehicleSession.STATUS_ACTIVE
            ).first()
        else:
            return Response({'error': 'Укажите session_id или plate_number'}, status=status.HTTP_400_BAD_REQUEST)

        if not session:
            return Response({'error': 'Активная сессия не найдена'}, status=status.HTTP_404_NOT_FOUND)

        exit_time = timezone.now()
        session.exit_time = exit_time

        delta = exit_time - session.entry_time
        session.duration_minutes = int(delta.total_seconds() / 60)
        session.cost = session.calculate_cost()
        session.status = VehicleSession.STATUS_COMPLETED

        if session.parking_space:
            space = session.parking_space
            space.status = ParkingSpace.STATUS_FREE
            space.current_vehicle = None
            space.save()

        session.save()

        serializer = VehicleSessionSerializer(session)
        return Response({
            'message': 'Выезд зафиксирован',
            'session': serializer.data,
        })


class GenerateInvoiceView(APIView):
    def post(self, request):
        session_id = request.data.get('session_id')
        email = request.data.get('email')

        if not session_id:
            return Response({'error': 'session_id обязателен'}, status=status.HTTP_400_BAD_REQUEST)
        if not email:
            return Response({'error': 'email обязателен'}, status=status.HTTP_400_BAD_REQUEST)

        session = VehicleSession.objects.filter(id=session_id).first()
        if not session:
            return Response({'error': 'Сессия не найдена'}, status=status.HTTP_404_NOT_FOUND)

        if session.status == VehicleSession.STATUS_ACTIVE:
            exit_time = timezone.now()
            session.exit_time = exit_time
            delta = exit_time - session.entry_time
            session.duration_minutes = int(delta.total_seconds() / 60)
            session.cost = session.calculate_cost()
            session.status = VehicleSession.STATUS_COMPLETED
            session.owner_email = email

            if session.parking_space:
                space = session.parking_space
                space.status = ParkingSpace.STATUS_FREE
                space.current_vehicle = None
                space.save()

            session.save()

        invoice, created = Invoice.objects.get_or_create(
            session=session,
            defaults={
                'amount': session.cost or 0,
                'email': email,
                'status': Invoice.STATUS_PENDING,
            }
        )

        if not created:
            invoice.email = email
            invoice.save()

        pdf_path = generate_invoice_pdf(invoice)
        if pdf_path:
            invoice.pdf_path = pdf_path
            invoice.save()

        try:
            _send_invoice_email(invoice, pdf_path)
            invoice.status = Invoice.STATUS_SENT
            invoice.sent_at = timezone.now()
            invoice.save()
            email_sent = True
        except Exception as e:
            email_sent = False

        serializer = InvoiceSerializer(invoice)
        return Response({
            'invoice': serializer.data,
            'email_sent': email_sent,
            'message': 'Счёт сформирован' + (' и отправлен на email' if email_sent else ' (ошибка отправки email)'),
        })


def _send_invoice_email(invoice, pdf_path):
    subject = f'Счёт на оплату парковки — {invoice.session.plate_number}'
    body = (
        f'Уважаемый клиент!\n\n'
        f'Вы запарковали автомобиль {invoice.session.plate_number}.\n'
        f'Время въезда: {invoice.session.entry_time.strftime("%d.%m.%Y %H:%M")}\n'
        f'Время выезда: {invoice.session.exit_time.strftime("%d.%m.%Y %H:%M") if invoice.session.exit_time else "—"}\n'
        f'Длительность: {invoice.session.duration_minutes} мин.\n'
        f'Сумма к оплате: {invoice.amount} руб.\n\n'
        f'С уважением,\nСистема управления парковкой'
    )

    msg = EmailMessage(
        subject=subject,
        body=body,
        from_email=settings.DEFAULT_FROM_EMAIL,
        to=[invoice.email],
    )

    if pdf_path:
        full_path = os.path.join(settings.MEDIA_ROOT, pdf_path)
        if os.path.exists(full_path):
            with open(full_path, 'rb') as f:
                msg.attach(f'invoice_{invoice.id}.pdf', f.read(), 'application/pdf')

    msg.send()


class CheckAccessView(APIView):
    def post(self, request):
        plate_number = request.data.get('plate_number', '').strip().upper()

        if not plate_number:
            return Response({'error': 'Номер автомобиля обязателен'}, status=status.HTTP_400_BAD_REQUEST)

        whitelist_entry = AccessWhitelist.objects.filter(
            plate_number=plate_number,
            is_active=True
        ).first()

        result = AccessLog.RESULT_GRANTED if whitelist_entry else AccessLog.RESULT_DENIED

        log = AccessLog.objects.create(
            plate_number=plate_number,
            result=result,
            whitelist_entry=whitelist_entry,
        )

        response_data = {
            'plate_number': plate_number,
            'access': result == AccessLog.RESULT_GRANTED,
            'result': result,
            'message': 'Доступ разрешён' if result == AccessLog.RESULT_GRANTED else 'Доступ запрещён',
            'owner_name': whitelist_entry.owner_name if whitelist_entry else None,
            'log_id': log.id,
            'timestamp': log.timestamp.isoformat(),
        }

        return Response(response_data)


class AccessLogsView(APIView):
    def get(self, request):
        limit = int(request.query_params.get('limit', 20))
        logs = AccessLog.objects.all()[:limit]
        serializer = AccessLogSerializer(logs, many=True)
        return Response(serializer.data)


class WhitelistView(APIView):
    def get(self, request):
        entries = AccessWhitelist.objects.all()
        serializer = AccessWhitelistSerializer(entries, many=True)
        return Response(serializer.data)

    def post(self, request):
        serializer = AccessWhitelistSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class WhitelistDetailView(APIView):
    def delete(self, request, pk):
        entry = AccessWhitelist.objects.filter(pk=pk).first()
        if not entry:
            return Response({'error': 'Запись не найдена'}, status=status.HTTP_404_NOT_FOUND)
        entry.delete()
        return Response({'message': 'Удалено'})

    def patch(self, request, pk):
        entry = AccessWhitelist.objects.filter(pk=pk).first()
        if not entry:
            return Response({'error': 'Запись не найдена'}, status=status.HTTP_404_NOT_FOUND)
        serializer = AccessWhitelistSerializer(entry, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class ActiveSessionsView(APIView):
    def get(self, request):
        sessions = VehicleSession.objects.filter(status=VehicleSession.STATUS_ACTIVE)
        serializer = VehicleSessionSerializer(sessions, many=True)
        return Response(serializer.data)


class SessionHistoryView(APIView):
    def get(self, request):
        limit = int(request.query_params.get('limit', 50))
        sessions = VehicleSession.objects.filter(status=VehicleSession.STATUS_COMPLETED)[:limit]
        serializer = VehicleSessionSerializer(sessions, many=True)
        return Response(serializer.data)
