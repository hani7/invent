from rest_framework import serializers
from django.contrib.auth.models import User
from .models import StockItem


class StockItemSerializer(serializers.ModelSerializer):
    total_amount = serializers.ReadOnlyField()
    store_display     = serializers.CharField(source='get_store_display', read_only=True)
    condition_display = serializers.CharField(source='get_condition_display', read_only=True)
    unit_display      = serializers.CharField(source='get_measure_unit_display', read_only=True)
    updated_by_name   = serializers.SerializerMethodField()

    class Meta:
        model  = StockItem
        fields = [
            'id', 'part_number', 'serial_number', 'batch_number', 'description',
            'store', 'store_display', 'location', 'location_desc',
            'measure_unit', 'unit_display', 'quantity',
            'unit_price', 'total_amount',
            'condition', 'condition_display', 'repairable',
            'notes', 'updated_by_name', 'created_at', 'updated_at',
        ]
        read_only_fields = ['created_at', 'updated_at', 'updated_by_name']

    def get_updated_by_name(self, obj):
        if obj.updated_by:
            return obj.updated_by.get_full_name() or obj.updated_by.username
        return None


class DashboardSerializer(serializers.Serializer):
    total_items       = serializers.IntegerField()
    total_value       = serializers.DecimalField(max_digits=20, decimal_places=2)
    store_breakdown   = serializers.DictField()
    unit_breakdown    = serializers.DictField()
    condition_breakdown = serializers.DictField()
    low_stock_count   = serializers.IntegerField()

class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'password', 'is_staff', 'is_superuser', 'is_active', 'last_login', 'date_joined']
        extra_kwargs = {'password': {'write_only': True}}
        
    def create(self, validated_data):
        password = validated_data.pop('password', None)
        user = super().create(validated_data)
        if password:
            user.set_password(password)
            user.save()
        return user

