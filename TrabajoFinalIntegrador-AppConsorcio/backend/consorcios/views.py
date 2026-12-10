from rest_framework import viewsets

from usuarios.models import Usuario
from .models import Consorcio, Unidad
from .serializers import ConsorcioSerializer, UnidadSerializer
from .permissions import EsAdministradorOConsultaPropia


class ConsorcioViewSet(viewsets.ModelViewSet):
    serializer_class = ConsorcioSerializer
    permission_classes = [EsAdministradorOConsultaPropia]

    def get_queryset(self):
        usuario = self.request.user

        if usuario.rol == Usuario.Roles.ADMINISTRADOR:
            return Consorcio.objects.filter(
                administrador=usuario
            )

        if usuario.rol == Usuario.Roles.VECINO:
            return Consorcio.objects.filter(
                unidades__propietario=usuario
            ).distinct()

        return Consorcio.objects.none()

    def perform_create(self, serializer):
        serializer.save(administrador=self.request.user)


class UnidadViewSet(viewsets.ModelViewSet):
    serializer_class = UnidadSerializer
    permission_classes = [EsAdministradorOConsultaPropia]

    def get_queryset(self):
        usuario = self.request.user

        if usuario.rol == Usuario.Roles.ADMINISTRADOR:
            return Unidad.objects.filter(
                consorcio__administrador=usuario
            )

        if usuario.rol == Usuario.Roles.VECINO:
            return Unidad.objects.filter(
                propietario=usuario
            )

        return Unidad.objects.none()