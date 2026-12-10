from rest_framework.permissions import BasePermission, SAFE_METHODS
from usuarios.models import Usuario


class EsAdministradorOConsultaPropia(BasePermission):
    """
    Los administradores pueden gestionar sus recursos.
    Los vecinos solamente pueden realizar consultas.
    """

    def has_permission(self, request, view):
        usuario = request.user

        if not usuario or not usuario.is_authenticated:
            return False

        if usuario.rol == Usuario.Roles.ADMINISTRADOR:
            return True

        if usuario.rol == Usuario.Roles.VECINO:
            return request.method in SAFE_METHODS

        return False