from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated

from usuarios.models import Usuario
from .models import Reunion
from .serializers import ReunionSerializer
from .permissions import PermisoReunion


class ReunionViewSet(viewsets.ModelViewSet):
    queryset = Reunion.objects.all()
    serializer_class = ReunionSerializer
    permission_classes = [IsAuthenticated, PermisoReunion]

    def get_queryset(self):
        usuario = self.request.user

        queryset = Reunion.objects.select_related(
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