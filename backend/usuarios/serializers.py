from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import serializers

from .models import Usuario


class NombresObligatoriosMixin:
    """Valida que nombre y apellido contengan texto real."""

    def validate_first_name(self, value):
        value = value.strip()

        if not value:
            raise serializers.ValidationError(
                'El nombre es obligatorio.'
            )

        return value

    def validate_last_name(self, value):
        value = value.strip()

        if not value:
            raise serializers.ValidationError(
                'El apellido es obligatorio.'
            )

        return value


class UsuarioSerializer(
    NombresObligatoriosMixin,
    serializers.ModelSerializer,
):
    """Serializador utilizado por el administrador."""

    class Meta:
        model = Usuario
        fields = [
            'id',
            'username',
            'email',
            'first_name',
            'last_name',
            'rol',
            'is_active',
            'telefono',
        ]


class PerfilUsuarioSerializer(
    NombresObligatoriosMixin,
    serializers.ModelSerializer,
):
    """Serializador utilizado por los vecinos para su propio perfil."""

    class Meta:
        model = Usuario
        fields = [
            'id',
            'username',
            'email',
            'first_name',
            'last_name',
            'rol',
            'is_active',
            'telefono',
        ]
        read_only_fields = [
            'id',
            'username',
            'rol',
            'is_active',
        ]


class RegistroUsuarioSerializer(
    NombresObligatoriosMixin,
    serializers.ModelSerializer,
):
    password = serializers.CharField(
        write_only=True,
        trim_whitespace=False,
    )

    class Meta:
        model = Usuario
        fields = [
            'id',
            'username',
            'email',
            'first_name',
            'last_name',
            'telefono',
            'password',
        ]

    def validate_password(self, value):
        try:
            validate_password(value)
        except DjangoValidationError as error:
            raise serializers.ValidationError(error.messages)

        return value

    def create(self, validated_data):
        password = validated_data.pop('password')

        usuario = Usuario(
            **validated_data,
            rol=Usuario.Roles.VECINO,
        )
        usuario.set_password(password)
        usuario.save()

        return usuario