from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import transaction
from django.db.models import Q

from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response

from usuarios.models import Usuario
from .models import Gasto, Liquidacion, DetalleLiquidacion, Pago
from .serializers import GastoSerializer, LiquidacionSerializer, PagoSerializer
from .permissions import (
    EsAdministradorOConsultaVecino,
    PermisoPagos,
)


def liquidacion_tiene_detalle_posterior(liquidacion, unidad):
    """
    Comprueba si la deuda de una unidad ya fue trasladada
    a una liquidación posterior.
    """
    return DetalleLiquidacion.objects.filter(
        unidad=unidad,
        liquidacion__consorcio=liquidacion.consorcio,
    ).filter(
        Q(liquidacion__anio__gt=liquidacion.anio)
        | Q(
            liquidacion__anio=liquidacion.anio,
            liquidacion__mes__gt=liquidacion.mes,
        )
    ).exists()


class GastoViewSet(viewsets.ModelViewSet):
    serializer_class = GastoSerializer
    permission_classes = [EsAdministradorOConsultaVecino]

    def get_queryset(self):
        usuario = self.request.user

        if usuario.rol == Usuario.Roles.ADMINISTRADOR:
            return Gasto.objects.filter(
                consorcio__administrador=usuario
            )

        if usuario.rol == Usuario.Roles.VECINO:
            return Gasto.objects.filter(
                consorcio__unidades__propietario=usuario
            ).distinct()

        return Gasto.objects.none()


class LiquidacionViewSet(viewsets.ModelViewSet):
    serializer_class = LiquidacionSerializer
    permission_classes = [EsAdministradorOConsultaVecino]

    def get_queryset(self):
        usuario = self.request.user

        if usuario.rol == Usuario.Roles.ADMINISTRADOR:
            return Liquidacion.objects.filter(
                consorcio__administrador=usuario
            )

        if usuario.rol == Usuario.Roles.VECINO:
            return Liquidacion.objects.filter(
                consorcio__unidades__propietario=usuario
            ).distinct()

        return Liquidacion.objects.none()

    @action(detail=True, methods=["post"])
    def cerrar(self, request, pk=None):
        liquidacion = self.get_object()

        try:
            liquidacion.cerrar()
        except DjangoValidationError as error:
            raise ValidationError(
                getattr(error, "message_dict", error.messages)
            )

        return Response(self.get_serializer(liquidacion).data)


class PagoViewSet(viewsets.ModelViewSet):
    serializer_class = PagoSerializer
    permission_classes = [PermisoPagos]

    def get_queryset(self):
        usuario = self.request.user

        if usuario.rol == Usuario.Roles.ADMINISTRADOR:
            return Pago.objects.filter(
                liquidacion__consorcio__administrador=usuario
            )

        if usuario.rol == Usuario.Roles.VECINO:
            return Pago.objects.filter(
                unidad__propietario=usuario
            )

        return Pago.objects.none()

    def perform_create(self, serializer):
        liquidacion = serializer.validated_data["liquidacion"]
        unidad = serializer.validated_data["unidad"]

        if liquidacion.estado != Liquidacion.Estados.CERRADA:
            raise ValidationError(
                "Solo se pueden registrar pagos de liquidaciones cerradas."
            )

        if not liquidacion.detalles.filter(unidad=unidad).exists():
            raise ValidationError(
                "La unidad no tiene un detalle en esta liquidación."
            )

        if liquidacion_tiene_detalle_posterior(liquidacion, unidad):
            raise ValidationError(
                "La deuda de esta liquidación ya fue trasladada "
                "a una liquidación posterior."
            )

        serializer.save(
            registrado_por=self.request.user,
            estado=Pago.Estados.PENDIENTE
        )

    @action(detail=True, methods=["post"])
    def confirmar(self, request, pk=None):
        pago = self.get_object()

        with transaction.atomic():
            liquidacion = Liquidacion.objects.select_for_update().get(
                pk=pago.liquidacion_id
            )

            pago = Pago.objects.select_for_update().get(pk=pago.pk)

            if pago.estado != Pago.Estados.PENDIENTE:
                raise ValidationError(
                    "Solamente se pueden confirmar pagos pendientes."
                )

            if liquidacion.estado != Liquidacion.Estados.CERRADA:
                raise ValidationError(
                    "No se pueden confirmar pagos de liquidaciones abiertas."
                )

            if not liquidacion.detalles.filter(
                unidad=pago.unidad
            ).exists():
                raise ValidationError(
                    "La unidad no tiene un detalle en esta liquidación."
                )

            if liquidacion_tiene_detalle_posterior(
                liquidacion,
                pago.unidad
            ):
                raise ValidationError(
                    "La deuda de esta liquidación ya fue trasladada "
                    "a una liquidación posterior."
                )

            # Se permite confirmar pagos superiores al importe adeudado.
            # El excedente se calcula como saldo a favor en DetalleLiquidacion.
            pago.estado = Pago.Estados.CONFIRMADO
            pago.save(update_fields=["estado"])

        return Response(self.get_serializer(pago).data)

    @action(detail=True, methods=["post"])
    def rechazar(self, request, pk=None):
        pago = self.get_object()

        if pago.estado != Pago.Estados.PENDIENTE:
            raise ValidationError(
                "Solamente se pueden rechazar pagos pendientes."
            )

        pago.estado = Pago.Estados.RECHAZADO
        pago.save(update_fields=["estado"])

        return Response(self.get_serializer(pago).data)