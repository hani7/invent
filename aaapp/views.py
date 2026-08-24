from decimal import Decimal
from django.db.models import Sum, Count, F, ExpressionWrapper, DecimalField
from django.utils import timezone
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework.views import APIView
from rest_framework.parsers import MultiPartParser
from channels.layers import get_channel_layer
from asgiref.sync import async_to_sync
import os
from django.conf import settings
from django.core.files.storage import FileSystemStorage

from django.contrib.auth.models import User
from .models import StockItem, STORE, CONDITION, MEASURE_UNITS, UserActionLog
from .serializers import StockItemSerializer, UserSerializer
from .filters import StockItemFilter


def broadcast_inventory_update(item, event_type='update'):
    """Push a live WebSocket event to all connected clients."""
    channel_layer = get_channel_layer()
    async_to_sync(channel_layer.group_send)(
        'inventory_all',
        {
            'type': 'inventory_event',
            'event': event_type,
            'item_id': item.id,
            'part_number': item.part_number,
            'store': item.store,
            'location': item.location,
            'quantity': str(item.quantity),
            'condition': item.condition,
        }
    )


class StockItemViewSet(viewsets.ModelViewSet):
    queryset = StockItem.objects.select_related('updated_by').all()
    serializer_class = StockItemSerializer
    permission_classes = [IsAuthenticated]
    filterset_class = StockItemFilter
    search_fields = ['part_number', 'serial_number', 'batch_number',
                     'description', 'location', 'location_desc']
    ordering_fields = ['part_number', 'store', 'location', 'quantity',
                       'unit_price', 'condition', 'updated_at']
    ordering = ['store', 'location', 'part_number']

    def perform_create(self, serializer):
        item = serializer.save(updated_by=self.request.user)
        broadcast_inventory_update(item, event_type='create')

    def perform_update(self, serializer):
        item = serializer.save(updated_by=self.request.user)
        broadcast_inventory_update(item, event_type='update')

    def perform_destroy(self, instance):
        broadcast_inventory_update(instance, event_type='delete')
        instance.delete()

    @action(detail=False, methods=['get'], url_path='dashboard')
    def dashboard(self, request):
        qs = StockItem.objects.all()

        # Annotate computed total per row
        qs_valued = qs.annotate(
            row_total=ExpressionWrapper(
                F('quantity') * F('unit_price'),
                output_field=DecimalField(max_digits=20, decimal_places=2)
            )
        )

        total_value = qs_valued.aggregate(tv=Sum('row_total'))['tv'] or Decimal('0')
        total_items = qs.count()

        # Per-store breakdown
        store_qs = (
            qs_valued
            .values('store')
            .annotate(count=Count('id'), value=Sum('row_total'))
            .order_by('store')
        )
        store_breakdown = {
            r['store']: {
                'count': r['count'],
                'value': str(r['value'] or 0),
                'label': dict(STORE.choices).get(r['store'], r['store'])
            }
            for r in store_qs
        }

        # Per-unit breakdown
        unit_qs = (
            qs.values('measure_unit')
            .annotate(count=Count('id'))
            .order_by('-count')
        )
        unit_breakdown = {
            r['measure_unit']: {
                'count': r['count'],
                'label': dict(MEASURE_UNITS.choices).get(r['measure_unit'], r['measure_unit'])
            }
            for r in unit_qs
        }

        # Condition breakdown
        cond_qs = (
            qs.values('condition')
            .annotate(count=Count('id'))
            .order_by('condition')
        )
        condition_breakdown = {
            r['condition']: {
                'count': r['count'],
                'label': dict(CONDITION.choices).get(r['condition'], r['condition'])
            }
            for r in cond_qs
        }

        low_stock_count = qs.filter(quantity__lte=1).count()

        return Response({
            'total_items': total_items,
            'total_value': str(total_value),
            'store_breakdown': store_breakdown,
            'unit_breakdown': unit_breakdown,
            'condition_breakdown': condition_breakdown,
            'low_stock_count': low_stock_count,
        })

    @action(detail=False, methods=['get'], url_path='choices')
    def choices(self, request):
        """Return all enum choices for front-end dropdowns."""
        return Response({
            'stores':     [{'value': v, 'label': l} for v, l in STORE.choices],
            'conditions': [{'value': v, 'label': l} for v, l in CONDITION.choices],
            'units':      [{'value': v, 'label': l} for v, l in MEASURE_UNITS.choices],
        })

class SituationExcelView(APIView):
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser]
    
    def get(self, request):
        path = os.path.join(settings.MEDIA_ROOT, 'situation_magasins.xlsx')
        if os.path.exists(path):
            return Response({'url': request.build_absolute_uri(settings.MEDIA_URL + 'situation_magasins.xlsx')})
        return Response({'url': None})
        
    def post(self, request):
        if 'file' not in request.FILES:
            return Response({'error': 'No file uploaded'}, status=status.HTTP_400_BAD_REQUEST)
            
        file = request.FILES['file']
        fs = FileSystemStorage()
        path = os.path.join(settings.MEDIA_ROOT, 'situation_magasins.xlsx')
        if os.path.exists(path):
            os.remove(path)
        fs.save('situation_magasins.xlsx', file)
        
        return Response({'url': request.build_absolute_uri(settings.MEDIA_URL + 'situation_magasins.xlsx')})
    
    def delete(self, request):
        path = os.path.join(settings.MEDIA_ROOT, 'situation_magasins.xlsx')
        if os.path.exists(path):
            os.remove(path)
        return Response({'status': 'deleted'})


class AmortissableExcelView(APIView):
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser]

    def get(self, request):
        path = os.path.join(settings.MEDIA_ROOT, 'amortissable.xlsx')
        if os.path.exists(path):
            return Response({'url': request.build_absolute_uri(settings.MEDIA_URL + 'amortissable.xlsx')})
        return Response({'url': None})

    def post(self, request):
        if 'file' not in request.FILES:
            return Response({'error': 'No file uploaded'}, status=status.HTTP_400_BAD_REQUEST)
        file = request.FILES['file']
        fs = FileSystemStorage()
        path = os.path.join(settings.MEDIA_ROOT, 'amortissable.xlsx')
        if os.path.exists(path):
            os.remove(path)
        fs.save('amortissable.xlsx', file)
        return Response({'url': request.build_absolute_uri(settings.MEDIA_URL + 'amortissable.xlsx')})

    def delete(self, request):
        path = os.path.join(settings.MEDIA_ROOT, 'amortissable.xlsx')
        if os.path.exists(path):
            os.remove(path)
        return Response({'status': 'deleted'})

class UserViewSet(viewsets.ModelViewSet):
    queryset = User.objects.all().order_by('-date_joined')
    serializer_class = UserSerializer
    permission_classes = [IsAuthenticated]
    search_fields = ['username', 'email']

    @action(detail=False, methods=['get'], url_path='me')
    def me(self, request):
        today = timezone.now().date()
        scans_day = UserActionLog.objects.filter(user=request.user, action='SCAN', timestamp__date=today).count()
        prints_day = UserActionLog.objects.filter(user=request.user, action='PRINT', timestamp__date=today).count()
        scans_total = UserActionLog.objects.filter(user=request.user, action='SCAN').count()
        prints_total = UserActionLog.objects.filter(user=request.user, action='PRINT').count()
        
        return Response({
            'scansDay': scans_day,
            'printsDay': prints_day,
            'scansTotal': scans_total,
            'printsTotal': prints_total,
        })
        
    @action(detail=False, methods=['post'], url_path='log_action')
    def log_action(self, request):
        action = request.data.get('action')
        if action not in ['SCAN', 'PRINT']:
            return Response({'error': 'Invalid action'}, status=status.HTTP_400_BAD_REQUEST)
        UserActionLog.objects.create(user=request.user, action=action, details=request.data.get('details', {}))
        return Response({'status': 'logged'})
