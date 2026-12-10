from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import serializers

from usuarios.models import Usuario
from .models import Gasto, Liquidacion, DetalleLiquidacion, Pago


class GastoSerializer(serializers.ModelSerializer):
    class Meta:
        model = Gasto
        fields = "__all__"

    def validate(self, attrs):
        gasto = self.instance or Gasto()

        for campo, valor in attrs.items():
            setattr(gasto, campo, valor)

        request = self.context.get("request")

        if (
            request
            and request.user.rol == Usuario.Roles.ADMINISTRADOR
            and gasto.consorcio
            and gasto.consorcio.administrador_id != request.user.pk
        ):
            raise serializers.ValidationError({
                "consorcio": (
                    "No podés gestionar gastos de un consorcio "
                    "que no administrás."
                )
            })

        try:
            gasto.full_clean()
        except DjangoValidationError as error:
            raise serializers.ValidationError(
                getattr(error, "message_dict", error.messages)
            )

        return attrs


class DetalleLiquidacionSerializer(serializers.ModelSerializer):
    total_adeudado = serializers.ReadOnlyField()
    total_a_pagar = serializers.ReadOnlyField()
    monto_pagado = serializers.ReadOnlyField()
    saldo_pendiente = serializers.ReadOnlyField()
    credito_restante = serializers.ReadOnlyField()
    saldo_anterior_pendiente = serializers.ReadOnlyField()
    cargo_periodo_pendiente = serializers.ReadOnlyField()

    class Meta:
        model = DetalleLiquidacion
        fields = [
            "id",
            "unidad",
            "saldo_anterior",
            "saldo_a_favor",
            "cargo_periodo",
            "total_adeudado",
            "total_a_pagar",
            "monto_pagado",
            "saldo_pendiente",
            "credito_restante",
            "saldo_anterior_pendiente",
            "cargo_periodo_pendiente",
        ]


class LiquidacionSerializer(serializers.ModelSerializer):
    monto_total = serializers.ReadOnlyField()
    estado = serializers.ReadOnlyField()
    fecha_generacion = serializers.ReadOnlyField()
    detalles = serializers.SerializerMethodField()

    class Meta:
        model = Liquidacion
        fields = "__all__"

    def get_detalles(self, obj):
        detalles = obj.detalles.all()
        request = self.context.get("request")

        if request and request.user.rol == Usuario.Roles.VECINO:
            detalles = detalles.filter(
                unidad__propietario=request.user
            )

        return DetalleLiquidacionSerializer(
            detalles,
            many=True,
            context=self.context
        ).data

    def validate(self, attrs):
        liquidacion = self.instance or Liquidacion()

        for campo, valor in attrs.items():
            setattr(liquidacion, campo, valor)

        request = self.context.get("request")

        if (
            request
            and liquidacion.consorcio
            and liquidacion.consorcio.administrador_id != request.user.pk
        ):
            raise serializers.ValidationError({
                "consorcio": (
                    "No podés gestionar liquidaciones de un consorcio "
                    "que no administrás."
                )
            })

        try:
            liquidacion.full_clean()
        except DjangoValidationError as error:
            raise serializers.ValidationError(
                getattr(error, "message_dict", error.messages)
            )

        return attrs


class PagoSerializer(serializers.ModelSerializer):
    estado = serializers.ReadOnlyField()

    registrado_por = serializers.IntegerField(
        source="registrado_por_id",
        read_only=True,
    )

    fecha = serializers.ReadOnlyField()

    class Meta:
        model = Pago
        fields = "__all__"

    def validate(self, attrs):
        pago = self.instance or Pago()

        for campo, valor in attrs.items():
            setattr(pago, campo, valor)

        request = self.context.get("request")

        if request and request.user.is_authenticated:
            pago.registrado_por = request.user

        if (
            request
            and request.user.rol == Usuario.Roles.VECINO
            and pago.unidad
            and pago.unidad.propietario_id != request.user.pk
        ):
            raise serializers.ValidationError({
                "unidad": "No podés registrar pagos de una unidad que no te pertenece."
            })

        try:
            pago.full_clean()
        except DjangoValidationError as error:
            raise serializers.ValidationError(
                getattr(error, "message_dict", error.messages)
            )

        return attrs