from django.contrib import admin
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenRefreshView

from consorcios.views import ConsorcioViewSet, UnidadViewSet
from economia.views import GastoViewSet, LiquidacionViewSet, PagoViewSet
from usuarios.views import UsuarioViewSet
from usuarios.token_serializers import EmailTokenObtainPairView
from mantenimientos.views import MantenimientoViewSet
from reunions.views import ReunionViewSet


router = DefaultRouter()

router.register(r'consorcios', ConsorcioViewSet, basename='consorcio')
router.register(r'unidades', UnidadViewSet, basename='unidad')
router.register(r'gastos', GastoViewSet, basename='gasto')
router.register(r'liquidaciones', LiquidacionViewSet, basename='liquidacion')
router.register(r'pagos', PagoViewSet, basename='pago')
router.register(r'usuarios', UsuarioViewSet)
router.register(r'mantenimientos', MantenimientoViewSet)
router.register(r'reuniones', ReunionViewSet)


urlpatterns = [
    path('admin/', admin.site.urls),

    # Autenticación JWT mediante email y contraseña.
    path('api/token/', EmailTokenObtainPairView.as_view(), name='token_obtain_pair'),
    path('api/token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),

    # API
    path('api/', include(router.urls)),
]
