
from decimal import Decimal, ROUND_DOWN

from django.core.exceptions import ValidationError
from django.db import models, transaction
from django.db.models import Sum, Q


class Gasto(models.Model):
    class Tipos(models.TextChoices):
        ORDINARIO = 'ordinario', 'Ordinario'
        EXTRAORDINARIO = 'extraordinario', 'Extraordinario'

    consorcio = models.ForeignKey(
        'consorcios.Consorcio',
        on_delete=models.CASCADE,
        related_name='gastos',
    )
    liquidacion = models.ForeignKey(
        'Liquidacion',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='gastos',
    )
    descripcion = models.CharField(max_length=200)
    monto = models.DecimalField(max_digits=12, decimal_places=2)
    fecha = models.DateField()
    tipo = models.CharField(
        max_length=15,
        choices=Tipos.choices,
        default=Tipos.ORDINARIO,
    )
    comprobante = models.FileField(
        upload_to='comprobantes/',
        null=True,
        blank=True,
    )

    class Meta:
        ordering = ['-fecha']

    def clean(self):
        super().clean()

        if self.monto is not None and self.monto <= Decimal('0.00'):
            raise ValidationError({
                'monto': 'El importe del gasto debe ser mayor que cero.'
            })

        if not self.fecha or not self.consorcio_id:
            return

        if self.liquidacion_id:
            if self.liquidacion.consorcio_id != self.consorcio_id:
                raise ValidationError({
                    'liquidacion': 'La liquidación pertenece a otro consorcio.'
                })

            if (
                self.liquidacion.anio != self.fecha.year
                or self.liquidacion.mes != self.fecha.month
            ):
                raise ValidationError({
                    'liquidacion': (
                        'El gasto debe corresponder al período '
                        'de la liquidación.'
                    )
                })

            if self.liquidacion.estado == Liquidacion.Estados.CERRADA:
                raise ValidationError(
                    'No se pueden modificar gastos de una liquidación cerrada.'
                )

        else:
            liquidacion_cerrada = Liquidacion.objects.filter(
                consorcio_id=self.consorcio_id,
                anio=self.fecha.year,
                mes=self.fecha.month,
                estado=Liquidacion.Estados.CERRADA,
            ).exists()

            if liquidacion_cerrada:
                raise ValidationError(
                    'No se pueden agregar gastos a un período cerrado.'
                )

    def save(self, *args, **kwargs):
        self.full_clean()
        super().save(*args, **kwargs)

    def delete(self, *args, **kwargs):
        periodo_cerrado = Liquidacion.objects.filter(
            consorcio_id=self.consorcio_id,
            anio=self.fecha.year,
            mes=self.fecha.month,
            estado=Liquidacion.Estados.CERRADA,
        ).exists()

        if periodo_cerrado:
            raise ValidationError(
                'No se pueden eliminar gastos de un período cerrado.'
            )

        return super().delete(*args, **kwargs)

    def calcular_importe_unidad(self, unidad):
        if unidad.consorcio_id != self.consorcio_id:
            raise ValidationError(
                'La unidad no pertenece al consorcio del gasto.'
            )

        importe = (
            self.monto * unidad.porcentaje_fiscal / Decimal('100')
        )

        return importe.quantize(Decimal('0.01'))

    def __str__(self):
        return f'{self.descripcion} (${self.monto})'


class Liquidacion(models.Model):
    class Estados(models.TextChoices):
        ABIERTA = 'abierta', 'Abierta'
        CERRADA = 'cerrada', 'Cerrada'

    consorcio = models.ForeignKey(
        'consorcios.Consorcio',
        on_delete=models.CASCADE,
        related_name='liquidaciones',
    )
    mes = models.PositiveSmallIntegerField()
    anio = models.PositiveIntegerField()
    monto_total = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        default=Decimal('0.00'),
        editable=False,
    )
    estado = models.CharField(
        max_length=10,
        choices=Estados.choices,
        default=Estados.ABIERTA,
    )
    fecha_generacion = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('consorcio', 'anio', 'mes')
        ordering = ['-anio', '-mes']

    def clean(self):
        super().clean()

        if self.mes and not 1 <= self.mes <= 12:
            raise ValidationError({
                'mes': 'El mes debe estar entre 1 y 12.'
            })

        if not self.pk and self.consorcio_id:
            porcentaje_total = self.consorcio.unidades.aggregate(
                total=Sum('porcentaje_fiscal')
            )['total'] or Decimal('0.00')

            if porcentaje_total != Decimal('100.00'):
                raise ValidationError(
                    'No se puede crear la liquidación: '
                    'los coeficientes fiscales deben sumar exactamente 100%.'
                )

    def save(self, *args, **kwargs):
        if not self.pk:
            if self.estado == self.Estados.CERRADA:
                raise ValidationError(
                    'Una liquidación debe crearse abierta '
                    'y cerrarse mediante cerrar().'
                )
        else:
            anterior = Liquidacion.objects.get(pk=self.pk)

            if anterior.estado == self.Estados.CERRADA:
                raise ValidationError(
                    'Una liquidación cerrada no puede modificarse.'
                )

            if self.estado == self.Estados.CERRADA:
                raise ValidationError(
                    'Utilizá el método cerrar() para cerrar la liquidación.'
                )

            if self.monto_total != anterior.monto_total:
                raise ValidationError(
                    'El monto total se actualiza al cerrar la liquidación.'
                )

        self.full_clean()
        super().save(*args, **kwargs)

    @property
    def gastos_periodo(self):
        return self.consorcio.gastos.filter(
            fecha__year=self.anio,
            fecha__month=self.mes,
        ).filter(
            Q(liquidacion=self) | Q(liquidacion__isnull=True)
        )

    def calcular_monto_total(self):
        total = self.gastos_periodo.aggregate(
            total=Sum('monto')
        )['total']

        return total if total is not None else Decimal('0.00')

    def calcular_cargos_por_unidad(self, unidades, total):
        """
        Distribuye el total de la liquidación entre las unidades,
        garantizando que la suma de los cargos coincida exactamente
        con el total, incluso después del redondeo.
        """
        cargos = {}
        restos = {}

        for unidad in unidades:
            importe_exacto = (
                total * unidad.porcentaje_fiscal / Decimal('100')
            )

            cargo_base = importe_exacto.quantize(
                Decimal('0.01'),
                rounding=ROUND_DOWN,
            )

            cargos[unidad.pk] = cargo_base
            restos[unidad.pk] = importe_exacto - cargo_base

        diferencia = (
            total - sum(cargos.values(), Decimal('0.00'))
        ).quantize(Decimal('0.01'))

        centavos_restantes = int(
            diferencia / Decimal('0.01')
        )

        unidades_ordenadas = sorted(
            unidades,
            key=lambda unidad: (
                -restos[unidad.pk],
                unidad.pk,
            ),
        )

        for unidad in unidades_ordenadas[:centavos_restantes]:
            cargos[unidad.pk] += Decimal('0.01')

        return cargos

    def obtener_detalle_anterior(self, unidad):
        return DetalleLiquidacion.objects.filter(
            unidad=unidad,
            liquidacion__consorcio=self.consorcio,
            liquidacion__estado=self.Estados.CERRADA,
        ).filter(
            Q(liquidacion__anio__lt=self.anio)
            | Q(
                liquidacion__anio=self.anio,
                liquidacion__mes__lt=self.mes,
            )
        ).select_related(
            'liquidacion'
        ).order_by(
            '-liquidacion__anio',
            '-liquidacion__mes',
        ).first()

    def calcular_saldo_anterior(self, unidad):
        anterior = self.obtener_detalle_anterior(unidad)

        if anterior is None:
            return Decimal('0.00')

        return anterior.saldo_pendiente

    def calcular_saldo_a_favor(self, unidad):
        anterior = self.obtener_detalle_anterior(unidad)

        if anterior is None:
            return Decimal('0.00')

        return anterior.credito_restante

    @transaction.atomic
    def cerrar(self):
        liquidacion = Liquidacion.objects.select_for_update().get(
            pk=self.pk
        )

        if liquidacion.estado == self.Estados.CERRADA:
            raise ValidationError('La liquidación ya está cerrada.')

        porcentaje_total = liquidacion.consorcio.unidades.aggregate(
            total=Sum('porcentaje_fiscal')
        )['total'] or Decimal('0.00')

        if porcentaje_total != Decimal('100.00'):
            raise ValidationError(
                'No se puede cerrar la liquidación: '
                'los coeficientes fiscales deben sumar exactamente 100%.'
            )

        unidades = list(liquidacion.consorcio.unidades.all())

        # No trasladamos saldos mientras existan pagos pendientes
        # de la última liquidación de alguna unidad.
        for unidad in unidades:
            anterior = liquidacion.obtener_detalle_anterior(unidad)

            if anterior and anterior.liquidacion.pagos.filter(
                unidad=unidad,
                estado=Pago.Estados.PENDIENTE,
            ).exists():
                raise ValidationError(
                    f'La unidad {unidad} tiene pagos pendientes '
                    'de resolver en una liquidación anterior.'
                )

        liquidacion.consorcio.gastos.filter(
            fecha__year=liquidacion.anio,
            fecha__month=liquidacion.mes,
            liquidacion__isnull=True,
        ).update(liquidacion=liquidacion)

        total = liquidacion.calcular_monto_total()

        cargos_por_unidad = liquidacion.calcular_cargos_por_unidad(
            unidades,
            total,
        )

        detalles = []

        for unidad in unidades:
            saldo_anterior = liquidacion.calcular_saldo_anterior(unidad)
            saldo_a_favor = liquidacion.calcular_saldo_a_favor(unidad)

            cargo_periodo = cargos_por_unidad[unidad.pk]

            detalles.append(
                DetalleLiquidacion(
                    liquidacion=liquidacion,
                    unidad=unidad,
                    saldo_anterior=saldo_anterior,
                    saldo_a_favor=saldo_a_favor,
                    cargo_periodo=cargo_periodo,
                )
            )

        Liquidacion.objects.filter(
            pk=liquidacion.pk,
            estado=self.Estados.ABIERTA,
        ).update(
            monto_total=total,
            estado=self.Estados.CERRADA,
        )

        DetalleLiquidacion.objects.bulk_create(detalles)

        self.refresh_from_db()

    def delete(self, *args, **kwargs):
        if self.estado == self.Estados.CERRADA:
            raise ValidationError(
                'No se puede eliminar una liquidación cerrada.'
            )

        return super().delete(*args, **kwargs)

    def monto_para_unidad(self, unidad):
        if self.estado == self.Estados.CERRADA:
            detalle = self.detalles.filter(unidad=unidad).first()

            if detalle is None:
                raise ValidationError(
                    'La unidad no tiene detalle en esta liquidación.'
                )

            return detalle.cargo_periodo

        total = self.calcular_monto_total()

        return (
            total * unidad.porcentaje_fiscal / Decimal('100')
        ).quantize(Decimal('0.01'))

    def monto_pagado_por_unidad(self, unidad):
        total = self.pagos.filter(
            unidad=unidad,
            estado=Pago.Estados.CONFIRMADO,
        ).aggregate(total=Sum('monto'))['total']

        return total if total is not None else Decimal('0.00')

    def saldo_pendiente_unidad(self, unidad):
        if self.estado == self.Estados.CERRADA:
            detalle = self.detalles.filter(unidad=unidad).first()

            if detalle is None:
                raise ValidationError(
                    'La unidad no tiene detalle en esta liquidación.'
                )

            return detalle.saldo_pendiente

        importe = self.monto_para_unidad(unidad)
        pagado = self.monto_pagado_por_unidad(unidad)

        return max(
            importe - pagado,
            Decimal('0.00'),
        ).quantize(Decimal('0.01'))

    def __str__(self):
        return f'{self.consorcio.nombre} - {self.mes:02d}/{self.anio}'


class DetalleLiquidacion(models.Model):
    liquidacion = models.ForeignKey(
        Liquidacion,
        on_delete=models.CASCADE,
        related_name='detalles',
    )
    unidad = models.ForeignKey(
        'consorcios.Unidad',
        on_delete=models.CASCADE,
        related_name='detalles_liquidacion',
    )
    saldo_anterior = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        default=Decimal('0.00'),
    )
    saldo_a_favor = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        default=Decimal('0.00'),
    )
    cargo_periodo = models.DecimalField(
        max_digits=12,
        decimal_places=2,
    )

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=['liquidacion', 'unidad'],
                name='uq_detalle_liquidacion_unidad',
            )
        ]
        ordering = ['unidad__piso', 'unidad__departamento']

    def clean(self):
        super().clean()

        if self.saldo_anterior < Decimal('0.00'):
            raise ValidationError({
                'saldo_anterior': 'El saldo anterior no puede ser negativo.'
            })

        if self.saldo_a_favor < Decimal('0.00'):
            raise ValidationError({
                'saldo_a_favor': 'El saldo a favor no puede ser negativo.'
            })

        if self.cargo_periodo < Decimal('0.00'):
            raise ValidationError({
                'cargo_periodo': 'El cargo del período no puede ser negativo.'
            })

        if (
            self.liquidacion_id
            and self.unidad_id
            and self.liquidacion.consorcio_id != self.unidad.consorcio_id
        ):
            raise ValidationError(
                'La unidad y la liquidación deben pertenecer al mismo consorcio.'
            )

    def save(self, *args, **kwargs):
        if not self.pk and self.liquidacion.estado == Liquidacion.Estados.CERRADA:
            raise ValidationError(
                'Los detalles se generan al cerrar la liquidación.'
            )

        if self.pk:
            anterior = DetalleLiquidacion.objects.get(pk=self.pk)

            if anterior.liquidacion.estado == Liquidacion.Estados.CERRADA:
                raise ValidationError(
                    'No se puede modificar un detalle de una liquidación cerrada.'
                )

        self.full_clean()
        super().save(*args, **kwargs)

    def delete(self, *args, **kwargs):
        if self.liquidacion.estado == Liquidacion.Estados.CERRADA:
            raise ValidationError(
                'No se puede eliminar un detalle de una liquidación cerrada.'
            )

        return super().delete(*args, **kwargs)

    @property
    def total_adeudado(self):
        return (
            self.saldo_anterior + self.cargo_periodo
        ).quantize(Decimal('0.01'))

    @property
    def total_a_pagar(self):
        return max(
            self.total_adeudado - self.saldo_a_favor,
            Decimal('0.00'),
        ).quantize(Decimal('0.01'))

    @property
    def monto_pagado(self):
        return self.liquidacion.monto_pagado_por_unidad(self.unidad)

    @property
    def saldo_pendiente(self):
        return max(
            self.total_a_pagar - self.monto_pagado,
            Decimal('0.00'),
        ).quantize(Decimal('0.01'))

    @property
    def credito_restante(self):
        return max(
            self.saldo_a_favor + self.monto_pagado - self.total_adeudado,
            Decimal('0.00'),
        ).quantize(Decimal('0.01'))

    @property
    def saldo_anterior_pendiente(self):
        credito_aplicado = min(
            self.saldo_a_favor,
            self.saldo_anterior,
        )

        deuda_anterior_restante = (
            self.saldo_anterior - credito_aplicado
        )

        pago_aplicado = min(
            self.monto_pagado,
            deuda_anterior_restante,
        )

        return (
            deuda_anterior_restante - pago_aplicado
        ).quantize(Decimal('0.01'))

    @property
    def cargo_periodo_pendiente(self):
        credito_restante = max(
            self.saldo_a_favor - self.saldo_anterior,
            Decimal('0.00'),
        )

        cargo_restante = max(
            self.cargo_periodo - credito_restante,
            Decimal('0.00'),
        )

        deuda_anterior_restante = max(
            self.saldo_anterior - self.saldo_a_favor,
            Decimal('0.00'),
        )

        pago_aplicado_al_periodo = max(
            self.monto_pagado - deuda_anterior_restante,
            Decimal('0.00'),
        )

        return max(
            cargo_restante - pago_aplicado_al_periodo,
            Decimal('0.00'),
        ).quantize(Decimal('0.01'))

    def __str__(self):
        return f'{self.liquidacion} - {self.unidad}'


class Pago(models.Model):
    class Estados(models.TextChoices):
        PENDIENTE = 'pendiente', 'Pendiente'
        CONFIRMADO = 'confirmado', 'Confirmado'
        RECHAZADO = 'rechazado', 'Rechazado'

    liquidacion = models.ForeignKey(
        Liquidacion,
        on_delete=models.CASCADE,
        related_name='pagos',
    )
    unidad = models.ForeignKey(
        'consorcios.Unidad',
        on_delete=models.CASCADE,
        related_name='pagos',
    )
    registrado_por = models.ForeignKey(
        'usuarios.Usuario',
        on_delete=models.SET_NULL,
        null=True,
        related_name='pagos_registrados',
    )
    monto = models.DecimalField(max_digits=12, decimal_places=2)
    fecha = models.DateField(auto_now_add=True)
    comprobante = models.FileField(
        upload_to='comprobantes/pagos/',
        null=True,
        blank=True,
    )
    estado = models.CharField(
        max_length=10,
        choices=Estados.choices,
        default=Estados.PENDIENTE,
    )

    def clean(self):
        super().clean()

        if self.monto is not None and self.monto <= Decimal('0.00'):
            raise ValidationError({
                'monto': 'El importe del pago debe ser mayor que cero.'
            })

        if not self.liquidacion_id or not self.unidad_id:
            return

        if self.liquidacion.consorcio_id != self.unidad.consorcio_id:
            raise ValidationError({
                'unidad': (
                    'La unidad y la liquidación deben pertenecer '
                    'al mismo consorcio.'
                )
            })

        if self.liquidacion.estado != Liquidacion.Estados.CERRADA:
            raise ValidationError({
                'liquidacion': (
                    'Solo se pueden registrar pagos en liquidaciones cerradas.'
                )
            })

        detalle = DetalleLiquidacion.objects.filter(
            liquidacion_id=self.liquidacion_id,
            unidad_id=self.unidad_id,
        ).exists()

        if not detalle:
            raise ValidationError({
                'unidad': (
                    'La unidad no tiene un detalle asociado a esta liquidación.'
                )
            })

        liquidacion_posterior = DetalleLiquidacion.objects.filter(
            unidad_id=self.unidad_id,
            liquidacion__consorcio_id=self.liquidacion.consorcio_id,
        ).filter(
            Q(liquidacion__anio__gt=self.liquidacion.anio)
            | Q(
                liquidacion__anio=self.liquidacion.anio,
                liquidacion__mes__gt=self.liquidacion.mes,
            )
        ).exists()

        if liquidacion_posterior:
            raise ValidationError({
                'liquidacion': (
                    'No se pueden registrar pagos en una liquidación '
                    'cuyo saldo ya fue trasladado a un período posterior.'
                )
            })

    def save(self, *args, **kwargs):
        if not self.pk:
            if self.estado != self.Estados.PENDIENTE:
                raise ValidationError({
                    'estado': 'Todo pago nuevo debe registrarse como pendiente.'
                })
        else:
            estado_anterior = type(self).objects.filter(
                pk=self.pk
            ).values_list('estado', flat=True).first()

            if (
                estado_anterior
                and estado_anterior != self.Estados.PENDIENTE
                and self.estado != estado_anterior
            ):
                raise ValidationError({
                    'estado': (
                        'Un pago confirmado o rechazado no puede '
                        'cambiar nuevamente de estado.'
                    )
                })

        self.full_clean()
        super().save(*args, **kwargs)

    def __str__(self):
        return f'Pago ${self.monto} - {self.unidad} ({self.estado})'
