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
