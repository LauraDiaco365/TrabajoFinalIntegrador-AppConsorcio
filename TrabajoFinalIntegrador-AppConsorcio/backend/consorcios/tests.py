from decimal import Decimal

from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from usuarios.models import Usuario
from .models import Consorcio, Unidad


class PermisosConsorciosUnidadesTests(APITestCase):

    def setUp(self):
        self.admin = Usuario.objects.create_user(
            username="admin_uno",
            first_name="Administrador",
            last_name="Uno",
            email="admin_uno@example.com",
            password="ClaveSegura2026!",
            rol=Usuario.Roles.ADMINISTRADOR,
        )

        self.otro_admin = Usuario.objects.create_user(
            username="admin_dos",
            first_name="Administrador",
            last_name="Dos",
            email="admin_dos@example.com",
            password="ClaveSegura2026!",
            rol=Usuario.Roles.ADMINISTRADOR,
        )

        self.vecino = Usuario.objects.create_user(
            username="vecino_uno",
            first_name="Vecino",
            last_name="Uno",
            email="vecino_uno@example.com",
            password="ClaveSegura2026!",
            rol=Usuario.Roles.VECINO,
        )

        self.otro_vecino = Usuario.objects.create_user(
            username="vecino_dos",
            first_name="Vecino",
            last_name="Dos",
            email="vecino_dos@example.com",
            password="ClaveSegura2026!",
            rol=Usuario.Roles.VECINO,
        )

        self.consorcio_propio = Consorcio.objects.create(
            administrador=self.admin,
            nombre="Consorcio Propio",
            direccion="Calle 123",
            cuit="20111111111",
        )

        self.consorcio_ajeno = Consorcio.objects.create(
            administrador=self.otro_admin,
            nombre="Consorcio Ajeno",
            direccion="Calle 456",
            cuit="20222222222",
        )

        self.unidad_propia = Unidad.objects.create(
            consorcio=self.consorcio_propio,
            propietario=self.vecino,
            piso="1",
            departamento="A",
            porcentaje_fiscal=Decimal("50.00"),
        )

        self.unidad_ajena = Unidad.objects.create(
            consorcio=self.consorcio_ajeno,
            propietario=self.otro_vecino,
            piso="2",
            departamento="B",
            porcentaje_fiscal=Decimal("100.00"),
        )

    def obtener_ids(self, respuesta):
        datos = respuesta.data

        if isinstance(datos, dict) and "results" in datos:
            datos = datos["results"]

        return [elemento["id"] for elemento in datos]

    def test_administrador_solo_ve_sus_consorcios(self):
        self.client.force_authenticate(user=self.admin)

        respuesta = self.client.get(reverse("consorcio-list"))

        self.assertEqual(respuesta.status_code, status.HTTP_200_OK)
        self.assertEqual(
            self.obtener_ids(respuesta),
            [self.consorcio_propio.id],
        )

    def test_vecino_solo_ve_consorcios_donde_tiene_unidades(self):
        self.client.force_authenticate(user=self.vecino)

        respuesta = self.client.get(reverse("consorcio-list"))

        self.assertEqual(respuesta.status_code, status.HTTP_200_OK)
        self.assertEqual(
            self.obtener_ids(respuesta),
            [self.consorcio_propio.id],
        )

    def test_vecino_solo_ve_sus_unidades(self):
        self.client.force_authenticate(user=self.vecino)

        respuesta = self.client.get(reverse("unidad-list"))

        self.assertEqual(respuesta.status_code, status.HTTP_200_OK)
        self.assertEqual(
            self.obtener_ids(respuesta),
            [self.unidad_propia.id],
        )

    def test_vecino_no_puede_crear_unidades(self):
        self.client.force_authenticate(user=self.vecino)

        respuesta = self.client.post(
            reverse("unidad-list"),
            {
                "consorcio": self.consorcio_propio.id,
                "propietario": self.vecino.id,
                "piso": "3",
                "departamento": "C",
                "porcentaje_fiscal": "25.00",
            },
            format="json",
        )

        self.assertEqual(respuesta.status_code, status.HTTP_403_FORBIDDEN)

    def test_vecino_no_puede_modificar_unidades(self):
        self.client.force_authenticate(user=self.vecino)

        respuesta = self.client.patch(
            reverse("unidad-detail", args=[self.unidad_propia.id]),
            {"departamento": "Z"},
            format="json",
        )

        self.assertEqual(respuesta.status_code, status.HTTP_403_FORBIDDEN)

    def test_administrador_no_puede_consultar_consorcio_ajeno(self):
        self.client.force_authenticate(user=self.admin)

        respuesta = self.client.get(
            reverse("consorcio-detail", args=[self.consorcio_ajeno.id])
        )

        self.assertEqual(respuesta.status_code, status.HTTP_404_NOT_FOUND)

    def test_consorcio_creado_queda_asignado_al_administrador(self):
        self.client.force_authenticate(user=self.admin)

        respuesta = self.client.post(
            reverse("consorcio-list"),
            {
                "nombre": "Nuevo Consorcio",
                "direccion": "Avenida 789",
                "cuit": "20333333333",
            },
            format="json",
        )

        self.assertEqual(respuesta.status_code, status.HTTP_201_CREATED)

        consorcio = Consorcio.objects.get(cuit="20333333333")
        self.assertEqual(consorcio.administrador, self.admin)

    def test_administrador_no_puede_crear_unidad_en_consorcio_ajeno(self):
        self.client.force_authenticate(user=self.admin)

        respuesta = self.client.post(
            reverse("unidad-list"),
            {
                "consorcio": self.consorcio_ajeno.id,
                "propietario": self.vecino.id,
                "piso": "4",
                "departamento": "D",
                "porcentaje_fiscal": "25.00",
            },
            format="json",
        )

        self.assertEqual(respuesta.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertFalse(
            Unidad.objects.filter(
                consorcio=self.consorcio_ajeno,
                piso="4",
                departamento="D",
            ).exists()
        )
    def test_administrador_no_puede_consultar_unidad_ajena(self):
        self.client.force_authenticate(user=self.admin)

        respuesta = self.client.get(
            reverse("unidad-detail", args=[self.unidad_ajena.id])
        )

        self.assertEqual(respuesta.status_code, status.HTTP_404_NOT_FOUND)

    def test_administrador_no_puede_mover_unidad_a_consorcio_ajeno(self):
        self.client.force_authenticate(user=self.admin)

        respuesta = self.client.patch(
            reverse("unidad-detail", args=[self.unidad_propia.id]),
            {"consorcio": self.consorcio_ajeno.id},
            format="json",
        )

        self.assertEqual(respuesta.status_code, status.HTTP_400_BAD_REQUEST)

        self.unidad_propia.refresh_from_db()
        self.assertEqual(
            self.unidad_propia.consorcio,
            self.consorcio_propio,
        )

    def test_vecino_no_puede_eliminar_unidades(self):
        self.client.force_authenticate(user=self.vecino)

        respuesta = self.client.delete(
            reverse("unidad-detail", args=[self.unidad_propia.id])
        )

        self.assertEqual(respuesta.status_code, status.HTTP_403_FORBIDDEN)
        self.assertTrue(
            Unidad.objects.filter(pk=self.unidad_propia.id).exists()
        )

    def test_administrador_puede_modificar_unidad_propia(self):
        self.client.force_authenticate(user=self.admin)

        respuesta = self.client.patch(
            reverse("unidad-detail", args=[self.unidad_propia.id]),
            {"departamento": "Z"},
            format="json",
        )

        self.assertEqual(respuesta.status_code, status.HTTP_200_OK)

        self.unidad_propia.refresh_from_db()
        self.assertEqual(self.unidad_propia.departamento, "Z")

    def test_administrador_puede_eliminar_unidad_propia(self):
        self.client.force_authenticate(user=self.admin)

        respuesta = self.client.delete(
            reverse("unidad-detail", args=[self.unidad_propia.id])
        )

        self.assertEqual(respuesta.status_code, status.HTTP_204_NO_CONTENT)
        self.assertFalse(
            Unidad.objects.filter(pk=self.unidad_propia.id).exists()
        )