from decimal import Decimal

from django.core.exceptions import ValidationError
from django.db import models
from django.utils import timezone


class Mantenimiento(models.Model):
    class Estados(models.TextChoices):
        PENDIENTE = 'pendiente', 'Pendiente'
        EN_PROCESO = 'en_proceso', 'En Proceso'
        FINALIZADO = 'finalizado', 'Finalizado'

    consorcio = models.ForeignKey(
        'consorcios.Consorcio',
        on_delete=models.CASCADE,
        related_name='mantenimientos',
    )
    titulo = models.CharField(max_length=200)
    descripcion = models.TextField()
    monto = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        null=True,
        blank=True,
    )
    fecha_solicitud = models.DateField(auto_now_add=True)
    fecha_inicio = models.DateField(null=True, blank=True)
    fecha_fin = models.DateField(null=True, blank=True)
    estado = models.CharField(
        max_length=20,
        choices=Estados.choices,
        default=Estados.PENDIENTE,
    )
    observaciones = models.TextField(null=True, blank=True)

    def clean(self):
        super().clean()

        if self.monto is not None and self.monto < Decimal('0.00'):
            raise ValidationError({
                'monto': 'El monto del mantenimiento no puede ser negativo.'
            })

        fecha_referencia = self.fecha_solicitud or timezone.localdate()

        if (
            self.fecha_inicio
            and self.fecha_inicio < fecha_referencia
        ):
            raise ValidationError({
                'fecha_inicio': (
                    'La fecha de inicio no puede ser anterior '
                    'a la fecha de solicitud.'
                )
            })

        if (
            self.fecha_inicio
            and self.fecha_fin
            and self.fecha_fin < self.fecha_inicio
        ):
            raise ValidationError({
                'fecha_fin': (
                    'La fecha de finalización no puede ser anterior '
                    'a la fecha de inicio.'
                )
            })

    def save(self, *args, **kwargs):
        self.full_clean()
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.titulo} ({self.get_estado_display()})"