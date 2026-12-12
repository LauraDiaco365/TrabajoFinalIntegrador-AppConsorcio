
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response

from .models import Usuario
from .permissions import EsAdministradorOPropietario
from .serializers import (
    UsuarioSerializer,
    PerfilUsuarioSerializer,
    RegistroUsuarioSerializer,
)


class UsuarioViewSet(viewsets.ModelViewSet):
    queryset = Usuario.objects.all()
    serializer_class = UsuarioSerializer
    permission_classes = [EsAdministradorOPropietario]

    def get_queryset(self):
        usuario = self.request.user

        if usuario.rol == Usuario.Roles.ADMINISTRADOR:
            return Usuario.objects.all()

        # El vecino solamente recibe su propio registro.
        return Usuario.objects.filter(pk=usuario.pk)

    def get_serializer_class(self):
        if self.action == 'registro':
            return RegistroUsuarioSerializer

        if self.request.user.rol == Usuario.Roles.ADMINISTRADOR:
            return UsuarioSerializer

        return PerfilUsuarioSerializer

    def perform_update(self, serializer):
        usuario = serializer.instance
        nuevos_datos = serializer.validated_data

        nuevo_rol = nuevos_datos.get('rol', usuario.rol)
        nuevo_estado = nuevos_datos.get('is_active', usuario.is_active)

        # El administrador no puede cambiar su propio rol.
        if (
            usuario.pk == self.request.user.pk
            and nuevo_rol != usuario.rol
        ):
            raise PermissionDenied(
                'No podés cambiar tu propio rol de administrador.'
            )

        # Evita dejar al sistema sin administradores activos.
        pierde_condicion_admin = (
            usuario.rol == Usuario.Roles.ADMINISTRADOR
            and usuario.is_active
            and (
                nuevo_rol != Usuario.Roles.ADMINISTRADOR
                or not nuevo_estado
            )
        )

        if pierde_condicion_admin:
            administradores_activos = Usuario.objects.filter(
                rol=Usuario.Roles.ADMINISTRADOR,
                is_active=True,
            ).count()

            if administradores_activos <= 1:
                raise ValidationError(
                    'No se puede quitar el rol de administrador o '
                    'desactivar la cuenta del último administrador activo.'
                )

        serializer.save()

    def perform_destroy(self, instance):
        # Un administrador no puede eliminar su propia cuenta.
        if instance.pk == self.request.user.pk:
            raise PermissionDenied(
                'No se puede eliminar la propia cuenta de administrador.'
            )

        # Tampoco se puede eliminar al último administrador activo.
        if (
            instance.rol == Usuario.Roles.ADMINISTRADOR
            and instance.is_active
        ):
            administradores_activos = Usuario.objects.filter(
                rol=Usuario.Roles.ADMINISTRADOR,
                is_active=True
            ).count()

            if administradores_activos <= 1:
                raise ValidationError(
                    'No se puede eliminar al último administrador activo.'
                )

        instance.delete()

    @action(
        detail=False,
        methods=['get'],
        permission_classes=[IsAuthenticated],
    )
    def perfil(self, request):
        serializer = self.get_serializer(request.user)
        return Response(serializer.data)

    @action(
        detail=False,
        methods=['post'],
        permission_classes=[AllowAny],
        serializer_class=RegistroUsuarioSerializer,
    )
    def registro(self, request):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        usuario = serializer.save()

        return Response(
            {
                'id': usuario.id,
                'username': usuario.username,
                'email': usuario.email,
                'rol': usuario.rol,
            },
            status=status.HTTP_201_CREATED,
        )
