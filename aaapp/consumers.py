import json
from channels.generic.websocket import AsyncWebsocketConsumer


class InventoryConsumer(AsyncWebsocketConsumer):
    GROUP_NAME = 'inventory_all'

    async def connect(self):
        user = self.scope.get('user')
        if not user or not user.is_authenticated:
            await self.close()
            return

        await self.channel_layer.group_add(self.GROUP_NAME, self.channel_name)
        await self.accept()

        await self.send(json.dumps({
            'type': 'connected',
            'message': f'Welcome {user.username}! Real-time inventory feed active.',
        }))

    async def disconnect(self, code):
        await self.channel_layer.group_discard(self.GROUP_NAME, self.channel_name)

    async def receive(self, text_data):
        """Handle ping/pong keep-alive from client."""
        try:
            data = json.loads(text_data)
            if data.get('type') == 'ping':
                await self.send(json.dumps({'type': 'pong'}))
        except Exception:
            pass

    # ── Event handler called by broadcast_inventory_update() ─────────────────
    async def inventory_event(self, event):
        await self.send(json.dumps({
            'type':        'inventory_update',
            'event':       event['event'],       # create | update | delete
            'item_id':     event['item_id'],
            'part_number': event['part_number'],
            'store':       event['store'],
            'location':    event['location'],
            'quantity':    event['quantity'],
            'condition':   event['condition'],
        }))
