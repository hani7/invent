from rest_framework import serializers
from django.contrib.auth.models import User
from .models import StockItem, AmortissableItem, Bureau, UserProfile


class StockItemSerializer(serializers.ModelSerializer):
    total_amount = serializers.ReadOnlyField()
    store_display     = serializers.CharField(source='get_store_display', read_only=True)
    condition_display = serializers.CharField(source='get_condition_display', read_only=True)
    unit_display      = serializers.CharField(source='get_measure_unit_display', read_only=True)
    updated_by_name   = serializers.SerializerMethodField()
    last_counted_by_name = serializers.SerializerMethodField()
    printed_by_name   = serializers.SerializerMethodField()

    class Meta:
        model  = StockItem
        fields = [
            'id', 'part_number', 'serial_number', 'batch_number', 'description',
            'store', 'store_display', 'location', 'location_desc',
            'measure_unit', 'unit_display', 'quantity',
            'unit_price', 'total_amount',
            'condition', 'condition_display', 'repairable',
            'scan_count', 'c1_quantity', 'c2_quantity', 'c3_quantity',
            'last_counted_by_name', 'last_counted_at',
            'notes', 'updated_by_name', 'printed_by_name', 'created_at', 'updated_at',
        ]
        read_only_fields = ['created_at', 'updated_at', 'updated_by_name',
                            'scan_count', 'last_counted_by_name', 'last_counted_at']

    def get_updated_by_name(self, obj):
        if obj.updated_by:
            return obj.updated_by.get_full_name() or obj.updated_by.username
        return None

    def get_last_counted_by_name(self, obj):
        if obj.last_counted_by:
            return obj.last_counted_by.get_full_name() or obj.last_counted_by.username
        return None

    def get_printed_by_name(self, obj):
        if obj.printed_by:
            return obj.printed_by.get_full_name() or obj.printed_by.username
        return None


class DashboardSerializer(serializers.Serializer):
    total_items       = serializers.IntegerField()
    total_value       = serializers.DecimalField(max_digits=20, decimal_places=2)
    store_breakdown   = serializers.DictField()
    unit_breakdown    = serializers.DictField()
    condition_breakdown = serializers.DictField()
    low_stock_count   = serializers.IntegerField()

class UserSerializer(serializers.ModelSerializer):
    team_type = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ['id', 'username', 'first_name', 'last_name', 'email', 'password',
                  'is_staff', 'is_superuser', 'is_active', 'last_login', 'date_joined', 'team_type']
        extra_kwargs = {'password': {'write_only': True}}

    def get_team_type(self, obj):
        try:
            return obj.profile.team_type
        except UserProfile.DoesNotExist:
            return 'stock'

    def create(self, validated_data):
        password = validated_data.pop('password', None)
        user = super().create(validated_data)
        if password:
            user.set_password(password)
            user.save()
        UserProfile.objects.get_or_create(user=user)
        return user

    def update(self, instance, validated_data):
        password = validated_data.pop('password', None)
        user = super().update(instance, validated_data)
        if password:
            user.set_password(password)
            user.save()
        UserProfile.objects.get_or_create(user=user)
        return user


class AmortissableItemSerializer(serializers.ModelSerializer):
    scanned_by_name = serializers.SerializerMethodField()
    printed_by_name = serializers.SerializerMethodField()
    is_located      = serializers.SerializerMethodField()

    class Meta:
        model  = AmortissableItem
        fields = [
            'id', 'nomenclature', 'designation', 'date_acquisition',
            'unite', 'location',
            'scanned_at', 'scanned_by', 'scanned_by_name',
            'printed_at', 'printed_by', 'printed_by_name',
            'is_located', 'created_at',
        ]
        read_only_fields = ['created_at', 'scanned_at', 'scanned_by', 'scanned_by_name',
                            'printed_at', 'printed_by', 'printed_by_name']

    def get_scanned_by_name(self, obj):
        if obj.scanned_by:
            return obj.scanned_by.get_full_name() or obj.scanned_by.username
        return None

    def get_printed_by_name(self, obj):
        if obj.printed_by:
            return obj.printed_by.get_full_name() or obj.printed_by.username
        return None

    def get_is_located(self, obj):
        return bool(obj.location)


class BureauSerializer(serializers.ModelSerializer):
    class Meta:
        model  = Bureau
        fields = ['id', 'designation', 'fonction', 'created_at']
        read_only_fields = ['created_at']
