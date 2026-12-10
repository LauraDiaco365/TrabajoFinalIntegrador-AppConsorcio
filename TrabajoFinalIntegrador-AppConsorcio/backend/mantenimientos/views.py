
from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated

from usuarios.models import Usuario
from .models import Mantenimiento
from .serializers import MantenimientoSerializer
from .permissions import PermisoMantenimiento


class MantenimientoViewSet(viewsets.ModelViewSet):
    queryset = Mantenimiento.objects.all()
    serializer_class = MantenimientoSerializer
    permission_classes = [IsAuthenticated, PermisoMantenimiento]

    def get_queryset(self):
        usuario = self.request.user

        queryset = Mantenimiento.objects.select_related(
            'consorcio',
            'consorcio__administrador',
        )

        if usuario.rol == Usuario.Roles.ADMINISTRADOR:
            return queryset.filter(
                consorcio__administrador=usuario
            )

        if usuario.rol == Usuario.Roles.VECINO:
            return queryset.filter(
                consorcio__unidades__propietario=usuario
            ).distinct()

        return queryset.none()
