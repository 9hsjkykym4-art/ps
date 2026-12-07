from django.contrib import admin
from .models import ParkingSpace, VehicleSession, AccessWhitelist, AccessLog, Invoice


@admin.register(ParkingSpace)
class ParkingSpaceAdmin(admin.ModelAdmin):
    list_display = ['number', 'status', 'current_vehicle', 'updated_at']
    list_filter = ['status']


@admin.register(VehicleSession)
class VehicleSessionAdmin(admin.ModelAdmin):
    list_display = ['plate_number', 'parking_space', 'entry_time', 'exit_time', 'duration_minutes', 'cost', 'status']
    list_filter = ['status']
    search_fields = ['plate_number']


@admin.register(AccessWhitelist)
class AccessWhitelistAdmin(admin.ModelAdmin):
    list_display = ['plate_number', 'owner_name', 'owner_email', 'is_active', 'created_at']
    list_filter = ['is_active']
    search_fields = ['plate_number', 'owner_name']


@admin.register(AccessLog)
class AccessLogAdmin(admin.ModelAdmin):
    list_display = ['plate_number', 'result', 'timestamp']
    list_filter = ['result']
    search_fields = ['plate_number']


@admin.register(Invoice)
class InvoiceAdmin(admin.ModelAdmin):
    list_display = ['id', 'session', 'amount', 'email', 'status', 'created_at']
    list_filter = ['status']
