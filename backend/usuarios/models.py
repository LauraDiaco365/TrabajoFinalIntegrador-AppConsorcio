from django.db import models
from django.contrib.auth.models import AbstractUser


class Usuario(AbstractUser):
    """Modelo único de usuario para administradores y vecinos."""

    class Roles(models.TextChoices):
        ADMINISTRADOR = 'administrador', 'Administrador'
        VECINO = 'vecino', 'Vecino'

    email = models.EmailField(unique=True)

    first_name = models.CharField(
        max_length=150,
        blank=False,
    )

    last_name = models.CharField(
        max_length=150,
        blank=False,
    )

    rol = models.CharField(
        max_length=20,
        choices=Roles.choices,
        default=Roles.VECINO,
    )

    telefono = models.CharField(
        max_length=20,
        blank=True,
        null=True,
    )

    class Meta:
        constraints = [
            models.CheckConstraint(
                condition=models.Q(
                    rol__in=['administrador', 'vecino']
                ),
                name='ck_usuario_rol_valido',
            ),
            models.CheckConstraint(
                condition=~models.Q(first_name=''),
                name='ck_usuario_nombre_obligatorio',
            ),
            models.CheckConstraint(
                condition=~models.Q(last_name=''),
                name='ck_usuario_apellido_obligatorio',
            ),
        ]

    def __str__(self):
        return f'{self.username} ({self.rol})'