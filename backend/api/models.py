from django.db import models
from django.utils import timezone


class ParkingSpace(models.Model):
    STATUS_FREE = 'free'
    STATUS_OCCUPIED = 'occupied'
    STATUS_CHOICES = [
        (STATUS_FREE, 'Свободно'),
        (STATUS_OCCUPIED, 'Занято'),
    ]

    number = models.IntegerField(unique=True, verbose_name='Номер места')
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default=STATUS_FREE)
    current_vehicle = models.CharField(max_length=20, blank=True, null=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['number']
        verbose_name = 'Парковочное место'
        verbose_name_plural = 'Парковочные места'

    def __str__(self):
        return f'Место #{self.number} — {self.get_status_display()}'


class VehicleSession(models.Model):
    STATUS_ACTIVE = 'active'
    STATUS_COMPLETED = 'completed'
    STATUS_CHOICES = [
        (STATUS_ACTIVE, 'Активна'),
        (STATUS_COMPLETED, 'Завершена'),
    ]

    plate_number = models.CharField(max_length=20, verbose_name='Номер автомобиля')
    parking_space = models.ForeignKey(
        ParkingSpace,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='sessions',
        verbose_name='Парковочное место',
    )
    entry_time = models.DateTimeField(default=timezone.now, verbose_name='Время въезда')
    exit_time = models.DateTimeField(null=True, blank=True, verbose_name='Время выезда')
    duration_minutes = models.IntegerField(null=True, blank=True, verbose_name='Длительность (мин)')
    cost = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True, verbose_name='Стоимость')
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default=STATUS_ACTIVE)
    owner_email = models.EmailField(blank=True, null=True, verbose_name='Email владельца')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-entry_time']
        verbose_name = 'Сессия автомобиля'
        verbose_name_plural = 'Сессии автомобилей'

    def __str__(self):
        return f'{self.plate_number} — {self.entry_time.strftime("%d.%m.%Y %H:%M")}'

    def calculate_cost(self):
        from django.conf import settings
        if self.exit_time and self.entry_time:
            delta = self.exit_time - self.entry_time
            minutes = delta.total_seconds() / 60
            hours = minutes / 60
            rate = getattr(settings, 'PARKING_RATE_PER_HOUR', 150)
            return round(max(hours, 0.25) * rate, 2)
        return 0


class AccessWhitelist(models.Model):
    plate_number = models.CharField(max_length=20, unique=True, verbose_name='Номер автомобиля')
    owner_name = models.CharField(max_length=100, verbose_name='Владелец')
    owner_email = models.EmailField(blank=True, null=True, verbose_name='Email')
    is_active = models.BooleanField(default=True, verbose_name='Активен')
    created_at = models.DateTimeField(auto_now_add=True)
    notes = models.TextField(blank=True, verbose_name='Примечания')

    class Meta:
        ordering = ['plate_number']
        verbose_name = 'Белый список'
        verbose_name_plural = 'Белый список'

    def __str__(self):
        return f'{self.plate_number} ({self.owner_name})'


class AccessLog(models.Model):
    RESULT_GRANTED = 'granted'
    RESULT_DENIED = 'denied'
    RESULT_CHOICES = [
        (RESULT_GRANTED, 'Разрешён'),
        (RESULT_DENIED, 'Отказано'),
    ]

    plate_number = models.CharField(max_length=20, verbose_name='Номер автомобиля')
    result = models.CharField(max_length=20, choices=RESULT_CHOICES)
    timestamp = models.DateTimeField(default=timezone.now)
    whitelist_entry = models.ForeignKey(
        AccessWhitelist,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )

    class Meta:
        ordering = ['-timestamp']
        verbose_name = 'Лог доступа'
        verbose_name_plural = 'Логи доступа'

    def __str__(self):
        return f'{self.plate_number} — {self.get_result_display()} — {self.timestamp.strftime("%d.%m.%Y %H:%M:%S")}'


class Invoice(models.Model):
    STATUS_PENDING = 'pending'
    STATUS_SENT = 'sent'
    STATUS_PAID = 'paid'
    STATUS_CHOICES = [
        (STATUS_PENDING, 'Ожидает'),
        (STATUS_SENT, 'Отправлен'),
        (STATUS_PAID, 'Оплачен'),
    ]

    session = models.OneToOneField(
        VehicleSession,
        on_delete=models.CASCADE,
        related_name='invoice',
        verbose_name='Сессия',
    )
    amount = models.DecimalField(max_digits=10, decimal_places=2, verbose_name='Сумма')
    email = models.EmailField(verbose_name='Email для отправки')
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default=STATUS_PENDING)
    pdf_path = models.CharField(max_length=255, blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    sent_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ['-created_at']
        verbose_name = 'Счёт'
        verbose_name_plural = 'Счета'

    def __str__(self):
        return f'Счёт #{self.id} — {self.session.plate_number} — {self.amount} руб.'
