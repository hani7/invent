from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import StockItemViewSet, SituationExcelView, AmortissableExcelView, UserViewSet, AmortissableItemViewSet, BureauViewSet

router = DefaultRouter()
router.register(r'inventory',          StockItemViewSet,       basename='stockitem')
router.register(r'users',              UserViewSet,            basename='user')
router.register(r'amortissable-items', AmortissableItemViewSet, basename='amortissable-item')
router.register(r'bureaux',            BureauViewSet,          basename='bureau')

urlpatterns = [
    path('', include(router.urls)),
    path('excel/', SituationExcelView.as_view(), name='situation-excel'),
    path('amortissable/', AmortissableExcelView.as_view(), name='amortissable-excel'),
]
