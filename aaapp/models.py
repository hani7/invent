from django.db import models
from django.contrib.auth.models import User
from django.utils import timezone


class MEASURE_UNITS(models.TextChoices):
    EA  = 'EA',  'Each'
    BE  = 'BE',  'Bundle/Set'
    GM  = 'GM',  'Gram'
    FT  = 'FT',  'Foot'
    USQ = 'USQ', 'US Quart'
    KG  = 'KG',  'Kilogram'
    LT  = 'LT',  'Liter'
    MT  = 'MT',  'Meter'
    CM  = 'CM',  'Centimeter'
    MM  = 'MM',  'Millimeter'
    IN  = 'IN',  'Inch'
    YD  = 'YD',  'Yard'
    LB  = 'LB',  'Pound'
    OZ  = 'OZ',  'Ounce'
    GL  = 'GL',  'Gallon (US)'
    PT  = 'PT',  'Pint'
    ML  = 'ML',  'Milliliter'
    M2  = 'M2',  'Square Meter'
    FT2 = 'FT2', 'Square Foot'
    M3  = 'M3',  'Cubic Meter'
    FT3 = 'FT3', 'Cubic Foot'
    PR  = 'PR',  'Pair'
    BX  = 'BX',  'Box'
    RL  = 'RL',  'Roll'
    TU  = 'TU',  'Tube'
    KT  = 'KT',  'Kit'
    ST  = 'ST',  'Set'


class CONDITION(models.TextChoices):
    NEW       = 'NEW',       'New'
    INSPECTED = 'INSPECTED', 'Inspected'
    REPAIRED  = 'REPAIRED',  'Repaired'
    OVERHAUL  = 'OVERHAUL',  'Overhauled'
    SERVICEABLE = 'SV',      'Serviceable'
    UNSERVICEABLE = 'US',    'Unserviceable'
    SCRAP     = 'SCRAP',     'Scrap'


class STORE(models.TextChoices):
    BO1 = 'BO1', 'BO1 — Base Operations'
    CO1 = 'CO1', 'CO1 — Component Overhaul'
    EO1 = 'EO1', 'EO1 — Engine Overhaul'
    TO1 = 'TO1', 'TO1 — Technical Operations'


class StockItem(models.Model):
    # ── Identification ────────────────────────────────────────────────────────
    part_number   = models.CharField(max_length=100, db_index=True)
    serial_number = models.CharField(max_length=100, blank=True, null=True, db_index=True)
    batch_number  = models.CharField(max_length=100, blank=True, null=True, db_index=True)
    description   = models.TextField()

    # ── Location ──────────────────────────────────────────────────────────────
    store         = models.CharField(max_length=10, choices=STORE.choices, db_index=True)
    location      = models.CharField(max_length=50, db_index=True)
    location_desc = models.CharField(max_length=200, blank=True)

    # ── Quantity & Unit ───────────────────────────────────────────────────────
    measure_unit  = models.CharField(max_length=10, choices=MEASURE_UNITS.choices, default=MEASURE_UNITS.EA)
    quantity      = models.DecimalField(max_digits=12, decimal_places=4, default=0)

    # ── Financials (DZD) ──────────────────────────────────────────────────────
    unit_price    = models.DecimalField(max_digits=16, decimal_places=2, default=0)

    @property
    def total_amount(self):
        return self.quantity * self.unit_price

    # ── Condition & Repairability ─────────────────────────────────────────────
    condition     = models.CharField(max_length=20, choices=CONDITION.choices, default=CONDITION.NEW)
    repairable    = models.BooleanField(default=False)

    # ── Physical Count (Comptage) ──────────────────────────────────────────
    scan_count    = models.PositiveSmallIntegerField(default=0)  # 0=not counted, 1=C1, 2=C2, 3=C3
    c1_quantity   = models.IntegerField(null=True, blank=True)
    c2_quantity   = models.IntegerField(null=True, blank=True)
    c3_quantity   = models.IntegerField(null=True, blank=True)
    last_counted_by = models.ForeignKey(
        User, null=True, blank=True,
        on_delete=models.SET_NULL,
        related_name='counted_items'
    )
    last_counted_at = models.DateTimeField(null=True, blank=True)

    # ── Metadata ──────────────────────────────────────────────────────────────
    created_at    = models.DateTimeField(auto_now_add=True)
    updated_at    = models.DateTimeField(auto_now=True)
    updated_by    = models.ForeignKey(
        User, null=True, blank=True,
        on_delete=models.SET_NULL,
        related_name='stock_updates'
    )
    notes         = models.TextField(blank=True)

    class Meta:
        ordering = ['store', 'location', 'part_number']
        verbose_name = 'Stock Item'
        verbose_name_plural = 'Stock Items'
        indexes = [
            models.Index(fields=['store', 'location']),
            models.Index(fields=['part_number', 'batch_number']),
        ]

    def __str__(self):
        return f'[{self.store}] {self.part_number} — {self.location}'

class UserActionLog(models.Model):
    ACTION_CHOICES = [
        ('SCAN', 'Scan'),
        ('PRINT', 'Print'),
    ]
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='action_logs')
    action = models.CharField(max_length=10, choices=ACTION_CHOICES)
    timestamp = models.DateTimeField(auto_now_add=True)
    details = models.JSONField(null=True, blank=True)

    def __str__(self):
        return f"{self.user.username} - {self.action} at {self.timestamp}"
