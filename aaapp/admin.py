from django.contrib import admin
from .models import StockItem

admin.site.site_header = 'AIR ALGERIE INVENTORY Administration'
admin.site.site_title  = 'AIR ALGERIE INVENTORY'
admin.site.index_title = 'Inventory Management Dashboard'
@admin.register(StockItem)
class StockItemAdmin(admin.ModelAdmin):
    list_display  = ['part_number', 'store', 'location', 'measure_unit',
                     'quantity', 'unit_price', 'total_amount', 'condition', 'repairable', 'updated_at']
    list_filter   = ['store', 'condition', 'repairable', 'measure_unit']
    search_fields = ['part_number', 'serial_number', 'batch_number', 'description', 'location']
    readonly_fields = ['total_amount', 'created_at', 'updated_at', 'updated_by']
    ordering      = ['store', 'location', 'part_number']
    list_per_page = 100

    fieldsets = (
        ('Identification', {
            'fields': ('part_number', 'serial_number', 'batch_number', 'description')
        }),
        ('Location', {
            'fields': ('store', 'location', 'location_desc')
        }),
        ('Stock', {
            'fields': ('measure_unit', 'quantity', 'unit_price', 'total_amount')
        }),
        ('Condition', {
            'fields': ('condition', 'repairable')
        }),
        ('Notes & Audit', {
            'fields': ('notes', 'updated_by', 'created_at', 'updated_at')
        }),
    )
