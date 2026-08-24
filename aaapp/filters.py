import django_filters
from .models import StockItem


class StockItemFilter(django_filters.FilterSet):
    part_number   = django_filters.CharFilter(lookup_expr='icontains')
    serial_number = django_filters.CharFilter(lookup_expr='icontains')
    batch_number  = django_filters.CharFilter(lookup_expr='icontains')
    location      = django_filters.CharFilter(lookup_expr='icontains')
    description   = django_filters.CharFilter(lookup_expr='icontains')
    quantity_min  = django_filters.NumberFilter(field_name='quantity', lookup_expr='gte')
    quantity_max  = django_filters.NumberFilter(field_name='quantity', lookup_expr='lte')
    date_from     = django_filters.DateTimeFilter(field_name='updated_at', lookup_expr='gte')
    date_to       = django_filters.DateTimeFilter(field_name='updated_at', lookup_expr='lte')

    class Meta:
        model  = StockItem
        fields = ['store', 'condition', 'repairable', 'measure_unit',
                  'part_number', 'serial_number', 'batch_number',
                  'location', 'description']
