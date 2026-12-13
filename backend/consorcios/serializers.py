
from rest_framework import serializers

from usuarios.models import Usuario
from .models import Consorcio, Unidad


class UnidadSerializer(serializers.ModelSerializer):
    class Meta:
        model = Unidad
        fields = "__all__"

    def validate_consorcio(self, consorcio):
        request = self.context.get("request")

        if (
            request
            and request.user.rol == Usuario.Roles.ADMINISTRADOR
            and consorcio.administrador_id != request.user.pk
        ):
            raise serializers.ValidationError(
                "No podés asignar una unidad a un consorcio que no administrás."
            )

        return consorcio

    def validate_propietario(self, propietario):
        if propietario and propietario.rol != Usuario.Roles.VECINO:
            raise serializers.ValidationError(
                "El propietario de una unidad debe tener el rol de vecino."
            )

        return propietario


class ConsorcioSerializer(serializers.ModelSerializer):
    unidades = serializers.SerializerMethodField()

    class Meta:
        model = Consorcio
        fields = "__all__"
        read_only_fields = ["administrador"]

    def get_unidades(self, obj):
        unidades = obj.unidades.all()
        request = self.context.get("request")

        if request and request.user.is_authenticated:
            if request.user.rol == Usuario.Roles.VECINO:
                unidades = unidades.filter(propietario=request.user)

        return UnidadSerializer(
            unidades,
            many=True,
            context=self.context,
        ).data

    def validate_cuit(self, value):
        import re

        value = value.strip()

        if not re.fullmatch(r"\d{2}-?\d{8}-?\d", value):
            raise serializers.ValidationError(
                "El CUIT debe contener 11 números. "
                "Podés ingresarlo con o sin guiones."
            )

        digitos = value.replace("-", "")

        pesos = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2]
        suma = sum(
            int(digito) * peso
            for digito, peso in zip(digitos[:10], pesos)
        )

        resto = 11 - (suma % 11)

        if resto == 11:
            verificador = 0
        elif resto == 10:
            verificador = 9
        else:
            verificador = resto

        if verificador != int(digitos[-1]):
            raise serializers.ValidationError(
                "El CUIT ingresado no es válido. Revisá sus números."
            )

        return digitos

    def validate_direccion(self, value):
        value = value.strip()

        if not value:
            raise serializers.ValidationError(
                "La dirección es obligatoria."
            )

        if not any(caracter.isalpha() for caracter in value):
            raise serializers.ValidationError(
                "La dirección debe incluir el nombre de una calle o lugar."
            )

        return value
