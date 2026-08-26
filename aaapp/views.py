from decimal import Decimal
from django.db.models import Sum, Count, F, ExpressionWrapper, DecimalField, Q
from django.utils import timezone
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, IsAdminUser
from rest_framework.views import APIView
from rest_framework.parsers import MultiPartParser
from channels.layers import get_channel_layer
from asgiref.sync import async_to_sync
import logging
import os
from django.conf import settings
from django.core.files.storage import FileSystemStorage

from django.contrib.auth.models import User
from .models import StockItem, STORE, CONDITION, MEASURE_UNITS, UserActionLog, AmortissableItem, Bureau, UserProfile
from .serializers import StockItemSerializer, UserSerializer, AmortissableItemSerializer, BureauSerializer
from .filters import StockItemFilter

logger = logging.getLogger(__name__)


def broadcast_inventory_update(item, event_type='update'):
    """Push a live WebSocket event to all connected clients (fails silently)."""
    try:
        channel_layer = get_channel_layer()
        if channel_layer is None:
            return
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
    except Exception as exc:
        logger.warning('WebSocket broadcast failed: %s', exc)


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

    @action(detail=True, methods=['post'], url_path='count')
    def record_count(self, request, pk=None):
        """Increment scan_count for an item (max 3). Returns new count level."""
        item = self.get_object()
        if item.scan_count < 3:
            item.scan_count += 1
            item.last_counted_by = request.user
            item.last_counted_at = timezone.now()
            item.save(update_fields=['scan_count', 'last_counted_by', 'last_counted_at'])
        return Response({
            'id': item.id,
            'scan_count': item.scan_count,
            'label': f'Comptage {item.scan_count}',
            'counted_by': request.user.username,
        })

    @action(detail=False, methods=['post'], url_path='count_by_pn')
    def count_by_pn(self, request):
        """Find item by part_number and increment its scan_count. For mobile scanning."""
        pn = request.data.get('part_number', '').strip()
        qty = request.data.get('quantity')
        position = request.data.get('position', '')
        condition = request.data.get('condition', '')

        if not pn:
            return Response({'error': 'part_number is required'}, status=status.HTTP_400_BAD_REQUEST)

        # Find matching item (case-insensitive)
        item = StockItem.objects.filter(part_number__iexact=pn).first()
        if not item:
            # Also try serial/batch number
            item = StockItem.objects.filter(
                Q(serial_number__iexact=pn) | Q(batch_number__iexact=pn)
            ).first()

        if not item:
            # Create it on the fly so we can track its scan count
            item = StockItem.objects.create(
                part_number=pn,
                serial_number=request.data.get('serial_number', '').strip(),
                description=request.data.get('designation', ''),
                store=request.data.get('store', ''),
                scan_count=0
            )

        is_edit = str(request.data.get('is_edit', 'false')).lower() == 'true'

        if is_edit:
            # Update existing scan count without incrementing
            qty = request.data.get('quantity')
            if qty is not None and str(qty).strip() != '':
                try:
                    qty_int = int(qty)
                    # Update whichever was the latest count
                    if item.scan_count == 1:
                        item.c1_quantity = qty_int
                    elif item.scan_count == 2:
                        item.c2_quantity = qty_int
                    elif item.scan_count == 3:
                        item.c3_quantity = qty_int
                    elif item.scan_count == 0:
                        item.scan_count = 1
                        item.c1_quantity = qty_int
                except ValueError:
                    pass

            item.last_counted_by = request.user
            item.last_counted_at = timezone.now()
            if position:
                item.location = position
            if condition:
                item.condition = condition
            
            measure_unit = request.data.get('measure_unit', '').strip()
            if measure_unit:
                item.measure_unit = measure_unit
            
            sn = request.data.get('serial_number', '').strip()
            if sn:
                item.serial_number = sn
                
            item.save()
            broadcast_inventory_update(item, event_type='update')
            
        elif item.scan_count < 3:
            item.scan_count += 1
            item.last_counted_by = request.user
            item.last_counted_at = timezone.now()
            # Optionally update location/condition/sn from mobile input
            if position:
                item.location = position
            if condition:
                item.condition = condition
                
            measure_unit = request.data.get('measure_unit', '').strip()
            if measure_unit:
                item.measure_unit = measure_unit
            
            sn = request.data.get('serial_number', '').strip()
            if sn:
                item.serial_number = sn

            # Save the scanned quantity based on the comptage
            qty = request.data.get('quantity')
            if qty is not None and str(qty).strip() != '':
                try:
                    qty_int = int(qty)
                    if item.scan_count == 1:
                        item.c1_quantity = qty_int
                    elif item.scan_count == 2:
                        item.c2_quantity = qty_int
                    elif item.scan_count == 3:
                        item.c3_quantity = qty_int
                except ValueError:
                    pass
                
            item.save()
            broadcast_inventory_update(item, event_type='update')

        return Response({
            'id': item.id,
            'part_number': item.part_number,
            'description': item.description,
            'scan_count': item.scan_count,
            'c1_quantity': item.c1_quantity,
            'c2_quantity': item.c2_quantity,
            'c3_quantity': item.c3_quantity,
            'label': f'Comptage {item.scan_count}',
            'counted_by': request.user.username,
            'store': item.store,
            'location': item.location,
        })

    @action(detail=False, methods=['get'])
    def choices(self, request):
        """Return available choices for various fields (e.g., units of measure)"""
        units = [{'value': k, 'label': v} for k, v in StockItem.MEASURE_UNITS.choices]
        return Response({'units': units})

    @action(detail=False, methods=['get'], url_path='dashboard')
    def dashboard(self, request):
        qs = StockItem.objects.all()

        # Single annotation for row totals
        qs_valued = qs.annotate(
            row_total=ExpressionWrapper(
                F('quantity') * F('unit_price'),
                output_field=DecimalField(max_digits=20, decimal_places=2)
            )
        )

        # Per-store breakdown — derive total_items & total_value in one pass (no extra queries)
        store_labels = dict(STORE.choices)
        store_breakdown = {}
        total_items = 0
        total_value = Decimal('0')
        for r in (
            qs_valued.values('store')
            .annotate(count=Count('id'), value=Sum('row_total'))
            .order_by('store')
        ):
            val = r['value'] or Decimal('0')
            total_items += r['count']
            total_value += val
            store_breakdown[r['store']] = {
                'count': r['count'],
                'value': str(val),
                'label': store_labels.get(r['store'], r['store']),
            }

        # Per-unit breakdown
        unit_labels = dict(MEASURE_UNITS.choices)
        unit_breakdown = {
            r['measure_unit']: {
                'count': r['count'],
                'label': unit_labels.get(r['measure_unit'], r['measure_unit']),
            }
            for r in qs.values('measure_unit').annotate(count=Count('id')).order_by('-count')
        }

        # Condition breakdown
        cond_labels = dict(CONDITION.choices)
        condition_breakdown = {
            r['condition']: {
                'count': r['count'],
                'label': cond_labels.get(r['condition'], r['condition']),
            }
            for r in qs.values('condition').annotate(count=Count('id')).order_by('condition')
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

# ─── DRY base class for single-file Excel upload/download/delete ──────────────
class BaseExcelFileView(APIView):
    """
    Generic handler for a single managed Excel file.
    Subclasses only need to declare `filename`.
    """
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser]
    filename = ''  # override in subclass

    def _path(self):
        return os.path.join(settings.MEDIA_ROOT, self.filename)

    def _url(self):
        return settings.MEDIA_URL + self.filename

    def get(self, request):
        return Response({'url': self._url() if os.path.exists(self._path()) else None})

    def post(self, request):
        if 'file' not in request.FILES:
            return Response({'error': 'No file uploaded'}, status=status.HTTP_400_BAD_REQUEST)
        path = self._path()
        if os.path.exists(path):
            os.remove(path)
        FileSystemStorage().save(self.filename, request.FILES['file'])
        return Response({'url': self._url()})

    def delete(self, request):
        path = self._path()
        if os.path.exists(path):
            os.remove(path)
        return Response({'status': 'deleted'})


import openpyxl
from django.db import transaction

class SituationExcelView(BaseExcelFileView):
    filename = 'situation_magasins.xlsx'

    def post(self, request):
        res = super().post(request)
        if res.status_code != 200:
            return res
        
        path = self._path()
        try:
            wb = openpyxl.load_workbook(path, data_only=True)
            items_to_create = []
            
            with transaction.atomic():
                StockItem.objects.all().delete() # Clear old data
                
                for sheet_name in wb.sheetnames:
                    sheet = wb[sheet_name]
                    # Get headers for THIS sheet specifically, just in case they differ slightly
                    headers = [str(cell.value).strip() if cell.value else '' for cell in sheet[1]]
                    
                    # Map column names to indices
                    def get_idx(possible_names):
                        for name in possible_names:
                            for i, h in enumerate(headers):
                                if h.upper() == name.upper():
                                    return i
                        return -1
                        
                    idx_pn = get_idx(['PART NUMBER', 'REFERENCE', 'PN'])
                    idx_sn = get_idx(['SERIAL-/BATCH NUMBER', 'SERIAL/BATCH NUMBER', 'SERIAL NUMBER', 'SN', 'BATCH NUMBER'])
                    idx_desc = get_idx(['DESCRIPTION', 'DESIGNATION', 'DESCR'])
                    idx_store = get_idx(['STORE', 'MAGASIN', 'MAG'])
                    idx_loc = get_idx(['LOCATION', 'POS'])
                    idx_qty = get_idx(['QTY', 'QTE', 'QUANTITY'])
                    idx_price = get_idx(['PRICE (DZD)', 'PRICE', 'UNIT_PRICE'])
                    idx_unit = get_idx(['MEASURE UNIT', 'UNIT', 'UM'])
                    idx_cond = get_idx(['CONDITION', 'ETAT'])
                    idx_rep = get_idx(['REPAIRABLE', 'REP'])

                    for row in sheet.iter_rows(min_row=2, values_only=True):
                        if not row or not any(row): continue
                        
                        pn = str(row[idx_pn]).strip() if idx_pn >= 0 and row[idx_pn] is not None else ''
                        if not pn: continue
                        
                        sn = str(row[idx_sn]).strip() if idx_sn >= 0 and row[idx_sn] is not None else ''
                        desc = str(row[idx_desc]).strip() if idx_desc >= 0 and row[idx_desc] is not None else ''
                        store = str(row[idx_store]).strip() if idx_store >= 0 and row[idx_store] is not None else ''
                        if not store:
                            store = sheet_name
                        loc = str(row[idx_loc]).strip() if idx_loc >= 0 and row[idx_loc] is not None else ''
                        unit = str(row[idx_unit]).strip() if idx_unit >= 0 and row[idx_unit] is not None else 'EA'
                        cond = str(row[idx_cond]).strip() if idx_cond >= 0 and row[idx_cond] is not None else 'NEW'
                        rep = bool(row[idx_rep]) if idx_rep >= 0 else False
                        
                        try: qty = float(row[idx_qty])
                        except: qty = 0
                        
                        try: price = float(row[idx_price])
                        except: price = 0
                        
                        items_to_create.append(StockItem(
                            part_number=pn,
                            serial_number=sn,
                            description=desc,
                            store=store,
                            location=loc,
                            measure_unit=unit[:10],
                            condition=cond[:20],
                            repairable=rep,
                            quantity=qty,
                            unit_price=price,
                            scan_count=0
                        ))
                    
                # Bulk create for extreme speed
                StockItem.objects.bulk_create(items_to_create, batch_size=1000)
                
        except Exception as e:
            print("Error parsing Excel:", e)
            
        return res


class AmortissableExcelView(BaseExcelFileView):
    filename = 'amortissable.xlsx'

# ─── User management ──────────────────────────────────────────────────────────
class UserViewSet(viewsets.ModelViewSet):
    queryset = User.objects.all().order_by('-date_joined')
    serializer_class = UserSerializer
    search_fields = ['username', 'email']

    def get_permissions(self):
        """
        Safe read actions → any authenticated user.
        Write actions (create/update/destroy) → admin only.
        """
        if self.action in ('list', 'retrieve', 'me', 'log_action'):
            return [IsAuthenticated()]
        return [IsAuthenticated(), IsAdminUser()]

    @action(detail=False, methods=['get'], url_path='me')
    def me(self, request):
        today = timezone.now().date()

        # Single aggregated query — replaces 4 separate count() calls
        logs = UserActionLog.objects.filter(
            user=request.user, action__in=['SCAN', 'PRINT']
        ).aggregate(
            scans_total=Count('id', filter=Q(action='SCAN')),
            prints_total=Count('id', filter=Q(action='PRINT')),
            scans_day=Count('id', filter=Q(action='SCAN',  timestamp__date=today)),
            prints_day=Count('id', filter=Q(action='PRINT', timestamp__date=today)),
        )

        # Get team type
        try:
            team_type = request.user.profile.team_type
        except UserProfile.DoesNotExist:
            team_type = 'stock'

        return Response({
            'id':          request.user.id,
            'username':    request.user.username,
            'first_name':  request.user.first_name,
            'last_name':   request.user.last_name,
            'is_staff':    request.user.is_staff,
            'team_type':   team_type,
            'scansDay':    logs['scans_day'],
            'printsDay':   logs['prints_day'],
            'scansTotal':  logs['scans_total'],
            'printsTotal': logs['prints_total'],
        })

    @action(detail=False, methods=['post'], url_path='log_action')
    def log_action(self, request):
        action = request.data.get('action')
        if action not in ['SCAN', 'PRINT']:
            return Response({'error': 'Invalid action'}, status=status.HTTP_400_BAD_REQUEST)
        UserActionLog.objects.create(
            user=request.user,
            action=action,
            details=request.data.get('details', {}),
        )
        # If printing, update the printed_by field on the specific item
        if action == 'PRINT':
            item_id = request.data.get('item_id')
            if item_id:
                try:
                    from .models import StockItem
                    item = StockItem.objects.get(pk=item_id)
                    item.printed_by = request.user
                    item.save(update_fields=['printed_by'])
                except StockItem.DoesNotExist:
                    pass
        return Response({'status': 'logged'})

    @action(detail=True, methods=['post'], url_path='set_team_type')
    def set_team_type(self, request, pk=None):
        """POST /api/users/{id}/set_team_type/  body: {team_type: 'stock'|'amortissable'}"""
        user = self.get_object()
        team_type = request.data.get('team_type', 'stock')
        if team_type not in ('stock', 'amortissable'):
            return Response({'error': 'team_type must be stock or amortissable'}, status=400)
        profile, _ = UserProfile.objects.get_or_create(user=user)
        profile.team_type = team_type
        profile.save()
        return Response({'status': 'ok', 'team_type': team_type})


# ─── Amortissable ─────────────────────────────────────────────────────────────
class AmortissableItemViewSet(viewsets.ModelViewSet):
    serializer_class = AmortissableItemSerializer
    search_fields    = ['nomenclature', 'designation']

    def get_queryset(self):
        qs = AmortissableItem.objects.select_related('scanned_by').all()
        unite = self.request.query_params.get('unite')
        if unite:
            qs = qs.filter(unite=unite)
        located = self.request.query_params.get('located')
        if located == '1':
            qs = qs.exclude(location='')
        elif located == '0':
            qs = qs.filter(location='')
        search = self.request.query_params.get('search')
        if search:
            qs = qs.filter(
                Q(nomenclature__icontains=search) | Q(designation__icontains=search) | Q(location__icontains=search)
            )
        return qs

    def get_permissions(self):
        if self.action in ('list', 'retrieve', 'scan', 'mark_printed', 'stats'):
            return [IsAuthenticated()]
        return [IsAuthenticated(), IsAdminUser()]

    @action(detail=True, methods=['post'])
    def scan(self, request, pk=None):
        """POST /api/amortissable-items/{id}/scan/  body: {location: '...'}"""
        item = self.get_object()
        location = request.data.get('location', '').strip()
        if not location:
            return Response({'error': 'location is required'}, status=status.HTTP_400_BAD_REQUEST)
        item.location   = location
        item.scanned_at = timezone.now()
        item.scanned_by = request.user
        item.save(update_fields=['location', 'scanned_at', 'scanned_by'])
        return Response(AmortissableItemSerializer(item).data)

    @action(detail=True, methods=['post'])
    def mark_printed(self, request, pk=None):
        """POST /api/amortissable-items/{id}/mark_printed/"""
        item = self.get_object()
        item.printed_at = timezone.now()
        item.printed_by = request.user
        item.save(update_fields=['printed_at', 'printed_by'])
        return Response(AmortissableItemSerializer(item).data)

    @action(detail=False, methods=['get'])
    def stats(self, request):
        """GET /api/amortissable-items/stats/ → per-unite counts"""
        from django.db.models import Count, Case, When, IntegerField
        qs = AmortissableItem.objects.values('unite').annotate(
            total=Count('id'),
            located=Count(Case(When(~Q(location=''), then=1), output_field=IntegerField()))
        ).order_by('unite')
        return Response(list(qs))

    @action(detail=False, methods=['post'], parser_classes=[MultiPartParser])
    def import_excel(self, request):
        """POST /api/amortissable-items/import_excel/  field: file"""
        import openpyxl
        from datetime import datetime
        file_obj = request.FILES.get('file')
        if not file_obj:
            return Response({'error': 'No file'}, status=400)
        try:
            wb = openpyxl.load_workbook(file_obj, read_only=True, data_only=True)
            created = updated = 0
            for sheet_name in wb.sheetnames:
                ws = wb[sheet_name]
                rows = list(ws.iter_rows(min_row=2, values_only=True))
                to_create = []
                for row in rows:
                    if not row or not row[0]: continue
                    nomenclature = str(row[0]).strip()
                    designation  = str(row[1]).strip() if row[1] else ''
                    date_acq     = None
                    if row[2]:
                        if isinstance(row[2], datetime):
                            date_acq = row[2].date()
                        else:
                            try: date_acq = datetime.strptime(str(row[2]), '%Y-%m-%d').date()
                            except: pass
                    # Upsert
                    obj, was_created = AmortissableItem.objects.update_or_create(
                        nomenclature=nomenclature,
                        defaults=dict(designation=designation, date_acquisition=date_acq, unite=sheet_name)
                    )
                    if was_created: created += 1
                    else: updated += 1
            return Response({'created': created, 'updated': updated, 'total': created + updated})
        except Exception as e:
            return Response({'error': str(e)}, status=500)


# ─── Bureau ViewSet ────────────────────────────────────────────────────────────
class BureauViewSet(viewsets.ModelViewSet):
    queryset         = Bureau.objects.all()
    serializer_class = BureauSerializer
    permission_classes = [IsAuthenticated]

    def get_permissions(self):
        if self.action in ('list', 'retrieve'):
            return [IsAuthenticated()]
        return [IsAuthenticated(), IsAdminUser()]
