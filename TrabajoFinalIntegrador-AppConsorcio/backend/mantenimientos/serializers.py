from rest_framework import serializers

from .models import Mantenimiento
from usuarios.models import Usuario


class MantenimientoSerializer(serializers.ModelSerializer):
    fecha_solicitud = serializers.DateField(read_only=True)

    class Meta:
        model = Mantenimiento
        fields = '__all__'

    def validate(self, attrs):
        attrs = super().validate(attrs)

        request = self.context.get('request')

        if request and request.user.is_authenticated:
            usuario = request.user

            if usuario.rol == Usuario.Roles.ADMINISTRADOR:
                consorcio = attrs.get(
                    'consorcio',
                    getattr(self.instance, 'consorcio', None),
                )

                if (
                    consorcio
                    and consorcio.administrador_id != usuario.pk
                ):
                    raise serializers.ValidationError({
                        'consorcio': (
                            'No podés gestionar mantenimientos '
                            'de un consorcio que no administrás.'
                        )
                    })

        return attrs

    def create(self, validated_data):
        mantenimiento = Mantenimiento(**validated_data)
        mantenimiento.full_clean()
        mantenimiento.save()
        return mantenimiento

    def update(self, instance, validated_data):
        for atributo, valor in validated_data.items():
            setattr(instance, atributo, valor)

        instance.full_clean()
        instance.save()
        return instance