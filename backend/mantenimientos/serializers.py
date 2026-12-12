
from rest_framework import serializers
from django.core.exceptions import ValidationError as DjangoValidationError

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

    def validar_modelo(self, mantenimiento):
        try:
            mantenimiento.full_clean()
        except DjangoValidationError as exc:
            if hasattr(exc, 'message_dict'):
                raise serializers.ValidationError(exc.message_dict)
            raise serializers.ValidationError({
                'non_field_errors': exc.messages
            })

    def create(self, validated_data):
        mantenimiento = Mantenimiento(**validated_data)
        self.validar_modelo(mantenimiento)
        mantenimiento.save()
        return mantenimiento

    def update(self, instance, validated_data):
        for atributo, valor in validated_data.items():
            setattr(instance, atributo, valor)

        self.validar_modelo(instance)
        instance.save()
        return instance
