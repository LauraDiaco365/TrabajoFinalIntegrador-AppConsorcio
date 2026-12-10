from rest_framework.permissions import BasePermission, SAFE_METHODS
from usuarios.models import Usuario


class EsAdministradorOConsultaVecino(BasePermission):
    """
    El administrador gestiona los recursos.
    El vecino solamente puede consultarlos.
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


class PermisoPagos(BasePermission):
    """
    Los vecinos pueden consultar y registrar pagos.
    Los administradores pueden consultar, confirmar o rechazar pagos.
    """

    def has_permission(self, request, view):
        usuario = request.user

        if not usuario or not usuario.is_authenticated:
            return False

        accion = getattr(view, "action", None)

        if usuario.rol == Usuario.Roles.ADMINISTRADOR:
            return (
                request.method in SAFE_METHODS
                or accion in ["confirmar", "rechazar"]
            )

        if usuario.rol == Usuario.Roles.VECINO:
            return request.method in SAFE_METHODS or accion == "create"

        return False

    def has_object_permission(self, request, view, obj):
        usuario = request.user

        if usuario.rol == Usuario.Roles.ADMINISTRADOR:
            return True

        if usuario.rol == Usuario.Roles.VECINO:
            return (
                request.method in SAFE_METHODS
                and obj.unidad.propietario_id == usuario.pk
            )

        return False