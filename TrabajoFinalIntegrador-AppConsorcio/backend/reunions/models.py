from django.core.exceptions import ValidationError
from django.db import models


class Reunion(models.Model):
    class Estados(models.TextChoices):
        PENDIENTE = 'pendiente', 'Pendiente'
        FINALIZADA = 'finalizada', 'Finalizada'
        CANCELADA = 'cancelada', 'Cancelada'

    consorcio = models.ForeignKey(
        'consorcios.Consorcio',
        on_delete=models.CASCADE,
        related_name='reuniones'
    )
    titulo = models.CharField(max_length=200)
    temario = models.TextField()
    fecha_hora = models.DateTimeField()
    lugar_o_enlace = models.CharField(
        max_length=255,
        null=True,
        blank=True
    )
    estado = models.CharField(
        max_length=20,
        choices=Estados.choices,
        default=Estados.PENDIENTE
    )
    resumen = models.TextField(
        blank=True,
        help_text='Resumen o acta de la reunión.'
    )

    def clean(self):
        super().clean()

        if (
            self.estado == self.Estados.FINALIZADA
            and not self.resumen.strip()
        ):
            raise ValidationError({
                'resumen': 'Debés completar el resumen o acta para finalizar la reunión.'
            })

    def save(self, *args, **kwargs):
        self.full_clean()
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.titulo} - {self.consorcio.nombre}"