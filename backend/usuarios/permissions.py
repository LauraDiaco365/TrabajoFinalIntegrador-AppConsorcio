from rest_framework.permissions import BasePermission

from .models import Usuario


class EsAdministradorOPropietario(BasePermission):
    """
    Permite la administración de usuarios al administrador
    y el acceso al propio perfil al vecino.
    """

    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False

        # La creación de cuentas se realiza mediante el registro público.
        if view.action == 'create':
            return False

        # Solamente el administrador puede eliminar usuarios.
        if view.action == 'destroy':
            return request.user.rol == Usuario.Roles.ADMINISTRADOR

        return True

    def has_object_permission(self, request, view, obj):
        if request.user.rol == Usuario.Roles.ADMINISTRADOR:
            return True

        # El vecino solamente puede consultar o modificar su propio perfil.
        return (
            obj.pk == request.user.pk
            and view.action in ['retrieve', 'update', 'partial_update']
        )
