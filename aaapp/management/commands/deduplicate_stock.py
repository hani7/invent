"""
Management command: deduplicate_stock
--------------------------------------
Finds and removes duplicate StockItem records that share the same
(store, part_number, serial_number) combination across all 4 stores.

Strategy:
  - For each duplicate group, KEEP the record with the earliest created_at
    (the original entry). Delete all others.
  - serial_number=NULL / blank items are treated as a SEPARATE group per
    store+part_number — blank serials are common for consumables and are
    NOT considered duplicates of each other unless EVERY other field matches.

Usage:
  python manage.py deduplicate_stock            # dry-run (audit only)
  python manage.py deduplicate_stock --delete   # actually delete duplicates
"""

from django.core.management.base import BaseCommand
from django.db.models import Count, Min
from aaapp.models import StockItem

STORES = ['BO1', 'CO1', 'EO1', 'TO1']


class Command(BaseCommand):
    help = 'Audit and remove duplicate StockItems (same store+part_number+serial_number)'

    def add_arguments(self, parser):
        parser.add_argument(
            '--delete',
            action='store_true',
            default=False,
            help='Actually delete the duplicates (default: dry-run only)',
        )

    def handle(self, *args, **options):
        do_delete = options['delete']
        mode = 'DELETE MODE' if do_delete else 'DRY-RUN MODE (pass --delete to apply)'
        self.stdout.write(self.style.WARNING(f'\n{"="*60}'))
        self.stdout.write(self.style.WARNING(f'  STOCK DEDUPLICATION -- {mode}'))
        self.stdout.write(self.style.WARNING(f'{"="*60}\n'))

        grand_total_duplicates = 0
        grand_total_deleted    = 0

        for store in STORES:
            self.stdout.write(self.style.HTTP_INFO(f'\n-- Store: {store} --'))

            qs = StockItem.objects.filter(store=store)
            total_in_store = qs.count()
            self.stdout.write(f'   Total records: {total_in_store}')

            # -- Case 1: duplicates WHERE serial_number is NOT blank/null ------
            serial_dupes = (
                qs.exclude(serial_number__isnull=True)
                  .exclude(serial_number='')
                  .values('part_number', 'serial_number')
                  .annotate(cnt=Count('id'), keep_id=Min('id'))
                  .filter(cnt__gt=1)
                  .order_by('part_number')
            )

            store_dupe_count = 0
            store_del_count  = 0

            for group in serial_dupes:
                pn  = group['part_number']
                sn  = group['serial_number']
                cnt = group['cnt']
                keep_id = group['keep_id']
                extras = cnt - 1

                store_dupe_count += extras
                self.stdout.write(
                    f'   [DUPE] PN={pn!r:30s}  SN={sn!r:20s}  '
                    f'-> {cnt} records, keeping ID={keep_id}, deleting {extras}'
                )

                if do_delete:
                    deleted, _ = (
                        StockItem.objects
                        .filter(store=store, part_number=pn, serial_number=sn)
                        .exclude(id=keep_id)
                        .delete()
                    )
                    store_del_count += deleted

            # -- Case 2: duplicates WHERE serial_number IS blank/null ----------
            blank_sn_qs = qs.filter(serial_number__isnull=True) | qs.filter(serial_number='')
            blank_dupes = (
                blank_sn_qs
                .values('part_number', 'description', 'location', 'quantity', 'unit_price', 'condition')
                .annotate(cnt=Count('id'), keep_id=Min('id'))
                .filter(cnt__gt=1)
                .order_by('part_number')
            )

            for group in blank_dupes:
                pn      = group['part_number']
                cnt     = group['cnt']
                keep_id = group['keep_id']
                extras  = cnt - 1

                store_dupe_count += extras
                self.stdout.write(
                    f'   [DUPE-BLANK-SN] PN={pn!r:30s}  loc={group["location"]!r:12s}  '
                    f'-> {cnt} records, keeping ID={keep_id}, deleting {extras}'
                )

                if do_delete:
                    deleted, _ = (
                        StockItem.objects
                        .filter(
                            store=store,
                            part_number=group['part_number'],
                            description=group['description'],
                            location=group['location'],
                            quantity=group['quantity'],
                            unit_price=group['unit_price'],
                            condition=group['condition'],
                        )
                        .exclude(id=keep_id)
                        .delete()
                    )
                    store_del_count += deleted

            grand_total_duplicates += store_dupe_count
            grand_total_deleted    += store_del_count

            if store_dupe_count == 0:
                self.stdout.write(self.style.SUCCESS(f'   [OK] No duplicates found in {store}.'))
            else:
                action = f'deleted {store_del_count}' if do_delete else f'would delete {store_dupe_count}'
                colour = self.style.SUCCESS if do_delete else self.style.WARNING
                self.stdout.write(colour(
                    f'   [!] {store_dupe_count} duplicate record(s) found -- {action}.'
                ))

        # -- Summary -----------------------------------------------------------
        self.stdout.write(self.style.WARNING(f'\n{"="*60}'))
        if do_delete:
            self.stdout.write(self.style.SUCCESS(
                f'  [DONE] {grand_total_deleted} duplicate record(s) deleted across all stores.'
            ))
        else:
            self.stdout.write(self.style.WARNING(
                f'  [DRY-RUN] {grand_total_duplicates} duplicate record(s) found.'
            ))
            if grand_total_duplicates > 0:
                self.stdout.write(self.style.NOTICE(
                    '  Run with --delete to permanently remove them.'
                ))
        self.stdout.write(self.style.WARNING(f'{"="*60}\n'))
