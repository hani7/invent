from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import StockItemViewSet, SituationExcelView, UserViewSet

router = DefaultRouter()
router.register(r'inventory', StockItemViewSet, basename='stockitem')
router.register(r'users', UserViewSet, basename='user')

urlpatterns = [
    path('', include(router.urls)),
    path('excel/', SituationExcelView.as_view(), name='situation-excel'),
]
