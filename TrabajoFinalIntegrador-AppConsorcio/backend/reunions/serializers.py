from rest_framework import serializers

from usuarios.models import Usuario
from .models import Reunion


class ReunionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Reunion
        fields = '__all__'

    def validate(self, attrs):
        attrs = super().validate(attrs)

        request = self.context.get('request')

        if request and request.user.is_authenticated:
            usuario = request.user

            if usuario.rol == Usuario.Roles.ADMINISTRADOR:
                consorcio = attrs.get(
                    'consorcio',
                    getattr(self.instance, 'consorcio', None)
                )

                if consorcio and consorcio.administrador_id != usuario.pk:
                    raise serializers.ValidationError({
                        'consorcio': 'No podés gestionar reuniones de un consorcio que no administrás.'
                    })

        estado = attrs.get(
            'estado',
            getattr(self.instance, 'estado', Reunion.Estados.PENDIENTE)
        )
        resumen = attrs.get(
            'resumen',
            getattr(self.instance, 'resumen', '')
        )

        if estado == Reunion.Estados.FINALIZADA and not resumen.strip():
            raise serializers.ValidationError({
                'resumen': 'Debés completar el resumen o acta para finalizar la reunión.'
            })

        return attrs