from rest_framework import serializers
from .models import ParkingSpace, VehicleSession, AccessWhitelist, AccessLog, Invoice


class ParkingSpaceSerializer(serializers.ModelSerializer):
    class Meta:
        model = ParkingSpace
        fields = '__all__'


class VehicleSessionSerializer(serializers.ModelSerializer):
    space_number = serializers.SerializerMethodField()

    class Meta:
        model = VehicleSession
        fields = '__all__'

    def get_space_number(self, obj):
        if obj.parking_space:
            return obj.parking_space.number
        return None


class AccessWhitelistSerializer(serializers.ModelSerializer):
    class Meta:
        model = AccessWhitelist
        fields = '__all__'


class AccessLogSerializer(serializers.ModelSerializer):
    owner_name = serializers.SerializerMethodField()

    class Meta:
        model = AccessLog
        fields = '__all__'

    def get_owner_name(self, obj):
        if obj.whitelist_entry:
            return obj.whitelist_entry.owner_name
        return None


class InvoiceSerializer(serializers.ModelSerializer):
    plate_number = serializers.SerializerMethodField()

    class Meta:
        model = Invoice
        fields = '__all__'

    def get_plate_number(self, obj):
        return obj.session.plate_number
