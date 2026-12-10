from decimal import Decimal

from django.core.exceptions import ValidationError
from django.test import TestCase
from rest_framework.renderers import JSONRenderer
from rest_framework.test import APIClient


from usuarios.models import Usuario
from consorcios.models import Consorcio, Unidad
from economia.models import Gasto, Liquidacion, Pago
from economia.serializers import GastoSerializer, LiquidacionSerializer, PagoSerializer


class ProrrateoTests(TestCase):
    def setUp(self):
        self.admin = Usuario.objects.create_user(
            username="admin_economia",
            password="Test1234!",
            first_name="Administrador",
            last_name="Economia",
            rol=Usuario.Roles.ADMINISTRADOR,
        )

        self.consorcio = Consorcio.objects.create(
            nombre="Edificio Test",
            direccion="Calle Falsa 123",
            cuit="30111111119",
            administrador=self.admin,
        )

        self.unidad1 = Unidad.objects.create(
            consorcio=self.consorcio,
            piso="1",
            departamento="A",
            porcentaje_fiscal=Decimal("50.00"),
        )

        self.unidad2 = Unidad.objects.create(
            consorcio=self.consorcio,
            piso="1",
            departamento="B",
            porcentaje_fiscal=Decimal("50.00"),
        )

        self.gasto = Gasto.objects.create(
            consorcio=self.consorcio,
            descripcion="Servicio de electricidad",
            monto=Decimal("10000.00"),
            fecha="2026-08-10",
        )

        self.liquidacion = Liquidacion.objects.create(
            consorcio=self.consorcio,
            mes=8,
            anio=2026,
        )

    def test_prorrateo_5050(self):
        self.assertEqual(
            self.liquidacion.monto_total,
            Decimal("0.00"),
        )

        self.assertEqual(
            self.liquidacion.monto_para_unidad(self.unidad1),
            Decimal("5000.00"),
        )

        self.assertEqual(
            self.liquidacion.monto_para_unidad(self.unidad2),
            Decimal("5000.00"),
        )

    def test_cierre_guarda_el_total_y_asocia_los_gastos(self):
        self.liquidacion.cerrar()

        self.liquidacion.refresh_from_db()
        self.gasto.refresh_from_db()

        self.assertEqual(
            self.liquidacion.estado,
            Liquidacion.Estados.CERRADA,
        )
        self.assertEqual(
            self.liquidacion.monto_total,
            Decimal("10000.00"),
        )
        self.assertEqual(
            self.gasto.liquidacion_id,
            self.liquidacion.pk,
        )

    def test_no_permite_cerrar_si_porcentajes_no_suman_100(self):
        self.unidad1.porcentaje_fiscal = Decimal("40.00")
        self.unidad1.save()

        with self.assertRaises(ValidationError):
            self.liquidacion.cerrar()

    def test_no_permite_agregar_gastos_a_periodo_cerrado(self):
        self.liquidacion.cerrar()

        with self.assertRaises(ValidationError):
            Gasto.objects.create(
                consorcio=self.consorcio,
                descripcion="Gasto posterior",
                monto=Decimal("500.00"),
                fecha="2026-08-15",
            )

    def test_no_permite_modificar_gasto_de_periodo_cerrado(self):
        self.liquidacion.cerrar()

        self.gasto.monto = Decimal("15000.00")

        with self.assertRaises(ValidationError):
            self.gasto.save()

    def test_no_permite_eliminar_gasto_de_periodo_cerrado(self):
        self.liquidacion.cerrar()

        with self.assertRaises(ValidationError):
            self.gasto.delete()

    def test_no_permite_cerrar_dos_veces_la_misma_liquidacion(self):
        self.liquidacion.cerrar()

        with self.assertRaises(ValidationError):
            self.liquidacion.cerrar()

    def test_monto_total_cerrado_queda_persistido(self):
        self.liquidacion.cerrar()

        self.liquidacion.refresh_from_db()

        self.assertEqual(
            self.liquidacion.monto_total,
            Decimal("10000.00"),
        )

        self.assertEqual(
            self.liquidacion.monto_para_unidad(self.unidad1),
            Decimal("5000.00"),
        )
    
    def test_distribucion_de_centavos_coincide_con_total_liquidacion(self):
        self.unidad1.porcentaje_fiscal = Decimal("33.33")
        self.unidad1.save()

        self.unidad2.porcentaje_fiscal = Decimal("33.33")
        self.unidad2.save()

        unidad3 = Unidad.objects.create(
            consorcio=self.consorcio,
            piso="2",
            departamento="A",
            porcentaje_fiscal=Decimal("33.34"),
        )

        self.gasto.monto = Decimal("100.00")
        self.gasto.save()

        self.liquidacion.cerrar()

        detalles = self.liquidacion.detalles.all()

        suma_cargos = sum(
            (detalle.cargo_periodo for detalle in detalles),
            Decimal("0.00"),
        )

        self.assertEqual(suma_cargos, Decimal("100.00"))
        self.assertEqual(detalles.count(), 3)

    def test_pago_parcial_confirmado_reduce_el_saldo_pendiente(self):
        self.liquidacion.cerrar()

        detalle = self.liquidacion.detalles.get(
            unidad=self.unidad1
        )

        pago = Pago.objects.create(
            liquidacion=self.liquidacion,
            unidad=self.unidad1,
            registrado_por=self.admin,
            monto=Decimal("2000.00"),
        )

        self.assertEqual(
            pago.estado,
            Pago.Estados.PENDIENTE,
        )
        self.assertEqual(
            detalle.saldo_pendiente,
            Decimal("5000.00"),
        )

        pago.estado = Pago.Estados.CONFIRMADO
        pago.save()

        detalle.refresh_from_db()

        self.assertEqual(
            detalle.monto_pagado,
            Decimal("2000.00"),
        )
        self.assertEqual(
            detalle.saldo_pendiente,
            Decimal("3000.00"),
        )
        
    
    def test_pagos_pendientes_y_rechazados_no_modifican_la_deuda(self):
        self.liquidacion.cerrar()

        detalle = self.liquidacion.detalles.get(
            unidad=self.unidad1
        )

        pago = Pago.objects.create(
            liquidacion=self.liquidacion,
            unidad=self.unidad1,
            registrado_por=self.admin,
            monto=Decimal("2000.00"),
        )

        self.assertEqual(
            detalle.saldo_pendiente,
            Decimal("5000.00"),
        )

        pago.estado = Pago.Estados.RECHAZADO
        pago.save()

        detalle.refresh_from_db()

        self.assertEqual(
            detalle.monto_pagado,
            Decimal("0.00"),
        )
        self.assertEqual(
            detalle.saldo_pendiente,
            Decimal("5000.00"),
        )

    def test_saldo_pendiente_se_traslada_a_la_siguiente_liquidacion(self):
        self.liquidacion.cerrar()

        pago = Pago.objects.create(
            liquidacion=self.liquidacion,
            unidad=self.unidad1,
            registrado_por=self.admin,
            monto=Decimal("2000.00"),
        )

        pago.estado = Pago.Estados.CONFIRMADO
        pago.save()

        liquidacion_siguiente = Liquidacion.objects.create(
            consorcio=self.consorcio,
            mes=9,
            anio=2026,
        )

        liquidacion_siguiente.cerrar()

        detalle_siguiente = liquidacion_siguiente.detalles.get(
            unidad=self.unidad1
        )

        self.assertEqual(
            detalle_siguiente.saldo_anterior,
            Decimal("3000.00"),
        )

        self.assertEqual(
            detalle_siguiente.cargo_periodo,
            Decimal("0.00"),
        )

        self.assertEqual(
            detalle_siguiente.saldo_pendiente,
            Decimal("3000.00"),
        )

    def test_saldo_a_favor_se_aplica_a_la_siguiente_liquidacion(self):
        self.liquidacion.cerrar()

        pago = Pago.objects.create(
            liquidacion=self.liquidacion,
            unidad=self.unidad1,
            registrado_por=self.admin,
            monto=Decimal("7000.00"),
        )

        pago.estado = Pago.Estados.CONFIRMADO
        pago.save()

        detalle_anterior = self.liquidacion.detalles.get(
            unidad=self.unidad1
        )

        self.assertEqual(
            detalle_anterior.credito_restante,
            Decimal("2000.00"),
        )

        liquidacion_siguiente = Liquidacion.objects.create(
            consorcio=self.consorcio,
            mes=9,
            anio=2026,
        )

        Gasto.objects.create(
            consorcio=self.consorcio,
            descripcion="Servicio de agua septiembre",
            monto=Decimal("10000.00"),
            fecha="2026-09-10",
        )

        liquidacion_siguiente.cerrar()

        detalle_siguiente = liquidacion_siguiente.detalles.get(
            unidad=self.unidad1
        )

        self.assertEqual(
            detalle_siguiente.saldo_a_favor,
            Decimal("2000.00"),
        )

        self.assertEqual(
            detalle_siguiente.cargo_periodo,
            Decimal("5000.00"),
        )

        self.assertEqual(
            detalle_siguiente.total_a_pagar,
            Decimal("3000.00"),
        )

    def test_saldo_a_favor_excedente_se_conserva_en_periodos_posteriores(self):
        self.liquidacion.cerrar()

        pago = Pago.objects.create(
            liquidacion=self.liquidacion,
            unidad=self.unidad1,
            registrado_por=self.admin,
            monto=Decimal("8000.00"),
        )

        pago.estado = Pago.Estados.CONFIRMADO
        pago.save()

        liquidacion_siguiente = Liquidacion.objects.create(
            consorcio=self.consorcio,
            mes=9,
            anio=2026,
        )

        Gasto.objects.create(
            consorcio=self.consorcio,
            descripcion="Gasto septiembre",
            monto=Decimal("2000.00"),
            fecha="2026-09-10",
        )

        liquidacion_siguiente.cerrar()

        detalle_siguiente = liquidacion_siguiente.detalles.get(
            unidad=self.unidad1
        )

        self.assertEqual(
            detalle_siguiente.cargo_periodo,
            Decimal("1000.00"),
        )
        self.assertEqual(
            detalle_siguiente.saldo_a_favor,
            Decimal("3000.00"),
        )
        self.assertEqual(
            detalle_siguiente.credito_restante,
            Decimal("2000.00"),
        )

        liquidacion_tercera = Liquidacion.objects.create(
            consorcio=self.consorcio,
            mes=10,
            anio=2026,
        )

        liquidacion_tercera.cerrar()

        detalle_tercera = liquidacion_tercera.detalles.get(
            unidad=self.unidad1
        )

        self.assertEqual(
            detalle_tercera.saldo_a_favor,
            Decimal("2000.00"),
        )
        self.assertEqual(
            detalle_tercera.total_a_pagar,
            Decimal("0.00"),
        )
        self.assertEqual(
            detalle_tercera.credito_restante,
            Decimal("2000.00"),
        )

    def test_no_permite_registrar_pagos_en_liquidaciones_anteriores(self):
        self.liquidacion.cerrar()

        liquidacion_siguiente = Liquidacion.objects.create(
            consorcio=self.consorcio,
            mes=9,
            anio=2026,
        )

        liquidacion_siguiente.cerrar()

        with self.assertRaises(ValidationError):
            Pago.objects.create(
                liquidacion=self.liquidacion,
                unidad=self.unidad1,
                registrado_por=self.admin,
                monto=Decimal("1000.00"),
            )



    def test_serializers_generan_json_valido(self):
        self.liquidacion.cerrar()

        pago = Pago.objects.create(
            liquidacion=self.liquidacion,
            unidad=self.unidad1,
            registrado_por=self.admin,
            monto=Decimal("2000.00"),
        )

        serializers = [
            GastoSerializer(self.gasto),
            LiquidacionSerializer(self.liquidacion),
            PagoSerializer(pago),
        ]

        for serializer in serializers:
            with self.subTest(serializer=serializer.__class__.__name__):
                contenido_json = JSONRenderer().render(serializer.data)
                self.assertIsInstance(contenido_json, bytes)
                self.assertTrue(contenido_json)

class EconomiaAPITests(TestCase):
    def setUp(self):
        self.admin = Usuario.objects.create_user(
            username="admin_api",
            email="admin_api@test.com",
            password="Test1234!",
            first_name="Administrador",
            last_name="API",
            rol=Usuario.Roles.ADMINISTRADOR,
        )

        self.vecino = Usuario.objects.create_user(
            username="vecino_api",
            email="vecino_api@test.com",
            password="Test1234!",
            first_name="Vecino",
            last_name="API",
            rol=Usuario.Roles.VECINO,
        )

        self.consorcio = Consorcio.objects.create(
            nombre="Consorcio API",
            direccion="Calle de Prueba 123",
            cuit="30222222229",
            administrador=self.admin,
        )

        self.unidad1 = Unidad.objects.create(
            consorcio=self.consorcio,
            piso="1",
            departamento="A",
            porcentaje_fiscal=Decimal("50.00"),
            propietario=self.vecino,
        )

        self.unidad2 = Unidad.objects.create(
            consorcio=self.consorcio,
            piso="1",
            departamento="B",
            porcentaje_fiscal=Decimal("50.00"),
        )

        self.gasto = Gasto.objects.create(
            consorcio=self.consorcio,
            descripcion="Servicio de electricidad",
            monto=Decimal("10000.00"),
            fecha="2026-08-10",
        )

        self.liquidacion = Liquidacion.objects.create(
            consorcio=self.consorcio,
            mes=8,
            anio=2026,
        )
        self.liquidacion.cerrar()

        self.pago = Pago.objects.create(
            liquidacion=self.liquidacion,
            unidad=self.unidad1,
            registrado_por=self.vecino,
            monto=Decimal("1000.00"),
        )

        self.client = APIClient()

    def test_administrador_puede_listar_recursos_economicos(self):
        self.client.force_authenticate(user=self.admin)

        for endpoint in ["gastos", "liquidaciones", "pagos"]:
            with self.subTest(endpoint=endpoint):
                response = self.client.get(f"/api/{endpoint}/")
                self.assertEqual(response.status_code, 200)
                self.assertEqual(len(response.data), 1)

    def test_vecino_puede_listar_recursos_economicos_propios(self):
        self.client.force_authenticate(user=self.vecino)

        for endpoint in ["gastos", "liquidaciones", "pagos"]:
            with self.subTest(endpoint=endpoint):
                response = self.client.get(f"/api/{endpoint}/")
                self.assertEqual(response.status_code, 200)
                self.assertEqual(len(response.data), 1)

class EconomiaPagosAPITests(TestCase):
    def setUp(self):
        self.admin = Usuario.objects.create_user(
            username="admin_pagos_api",
            email="admin_pagos_api@test.com",
            password="Test1234!",
            first_name="Administrador",
            last_name="Pagos",
            rol=Usuario.Roles.ADMINISTRADOR,
        )

        self.vecino = Usuario.objects.create_user(
            username="vecino_pagos_api",
            email="vecino_pagos_api@test.com",
            password="Test1234!",
            first_name="Vecino",
            last_name="Pagos",
            rol=Usuario.Roles.VECINO,
        )

        self.consorcio = Consorcio.objects.create(
            nombre="Consorcio Pagos API",
            direccion="Calle de Prueba 456",
            cuit="30333333339",
            administrador=self.admin,
        )

        self.unidad1 = Unidad.objects.create(
            consorcio=self.consorcio,
            piso="1",
            departamento="A",
            porcentaje_fiscal=Decimal("50.00"),
            propietario=self.vecino,
        )

        self.unidad2 = Unidad.objects.create(
            consorcio=self.consorcio,
            piso="1",
            departamento="B",
            porcentaje_fiscal=Decimal("50.00"),
        )

        Gasto.objects.create(
            consorcio=self.consorcio,
            descripcion="Servicio de electricidad",
            monto=Decimal("10000.00"),
            fecha="2026-08-10",
        )

        self.liquidacion = Liquidacion.objects.create(
            consorcio=self.consorcio,
            mes=8,
            anio=2026,
        )
        self.liquidacion.cerrar()

        self.pago = Pago.objects.create(
            liquidacion=self.liquidacion,
            unidad=self.unidad1,
            registrado_por=self.vecino,
            monto=Decimal("1000.00"),
        )

        self.client = APIClient()

    def test_vecino_puede_registrar_pago_propio(self):
        self.client.force_authenticate(user=self.vecino)

        response = self.client.post(
            "/api/pagos/",
            {
                "liquidacion": self.liquidacion.pk,
                "unidad": self.unidad1.pk,
                "monto": "2000.00",
            },
            format="json",
        )

   

        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data["estado"], Pago.Estados.PENDIENTE)
        self.assertEqual(response.data["registrado_por"], self.vecino.pk)

    def test_vecino_no_puede_registrar_pago_de_otra_unidad(self):
        self.client.force_authenticate(user=self.vecino)

        response = self.client.post(
            "/api/pagos/",
            {
                "liquidacion": self.liquidacion.pk,
                "unidad": self.unidad2.pk,
                "monto": "2000.00",
            },
            format="json",
        )

        self.assertEqual(response.status_code, 400)

    def test_administrador_puede_confirmar_pago_pendiente(self):
        self.client.force_authenticate(user=self.admin)

        response = self.client.post(
            f"/api/pagos/{self.pago.pk}/confirmar/",
            {},
            format="json",
        )

        self.assertEqual(response.status_code, 200)

        self.pago.refresh_from_db()
        self.assertEqual(
            self.pago.estado,
            Pago.Estados.CONFIRMADO,
        )

    def test_administrador_puede_rechazar_pago_pendiente(self):
        self.client.force_authenticate(user=self.admin)

        response = self.client.post(
            f"/api/pagos/{self.pago.pk}/rechazar/",
            {},
            format="json",
        )

        self.assertEqual(response.status_code, 200)

        self.pago.refresh_from_db()
        self.assertEqual(
            self.pago.estado,
            Pago.Estados.RECHAZADO,
        )

    def test_administrador_no_puede_registrar_pagos_directamente(self):
        self.client.force_authenticate(user=self.admin)

        response = self.client.post(
            "/api/pagos/",
            {
                "liquidacion": self.liquidacion.pk,
                "unidad": self.unidad1.pk,
                "monto": "2000.00",
            },
            format="json",
        )

        self.assertEqual(response.status_code, 403)
