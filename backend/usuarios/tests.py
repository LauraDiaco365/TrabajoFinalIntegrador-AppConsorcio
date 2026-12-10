from django.db import IntegrityError, transaction
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from .models import Usuario


class UsuariosAPITests(APITestCase):

    def setUp(self):
        self.admin = Usuario.objects.create_user(
            username="admin_test",
            email="admin_test@example.com",
            password="ClaveSegura2026!",
            first_name="Admin",
            last_name="Prueba",
            rol=Usuario.Roles.ADMINISTRADOR,
        )

        self.vecino = Usuario.objects.create_user(
            username="vecino_test",
            email="vecino_test@example.com",
            password="ClaveSegura2026!",
            first_name="Vecino",
            last_name="Prueba",
            rol=Usuario.Roles.VECINO,
        )

        self.otro_vecino = Usuario.objects.create_user(
            username="otro_vecino",
            email="otro_vecino@example.com",
            password="ClaveSegura2026!",
            first_name="Otro",
            last_name="Vecino",
            rol=Usuario.Roles.VECINO,
        )

    def test_vecino_puede_consultar_su_perfil(self):
        self.client.force_authenticate(user=self.vecino)

        respuesta = self.client.get(
            reverse("usuario-detail", args=[self.vecino.pk])
        )

        self.assertEqual(respuesta.status_code, status.HTTP_200_OK)
        self.assertEqual(respuesta.data["id"], self.vecino.pk)

    def test_vecino_no_puede_consultar_perfil_ajeno(self):
        self.client.force_authenticate(user=self.vecino)

        respuesta = self.client.get(
            reverse("usuario-detail", args=[self.otro_vecino.pk])
        )

        self.assertEqual(respuesta.status_code, status.HTTP_404_NOT_FOUND)

    def test_vecino_no_puede_modificar_su_rol(self):
        self.client.force_authenticate(user=self.vecino)

        respuesta = self.client.patch(
            reverse("usuario-detail", args=[self.vecino.pk]),
            {"rol": Usuario.Roles.ADMINISTRADOR},
            format="json",
        )

        self.assertEqual(respuesta.status_code, status.HTTP_200_OK)

        self.vecino.refresh_from_db()
        self.assertEqual(self.vecino.rol, Usuario.Roles.VECINO)

    def test_vecino_no_puede_dejar_nombre_vacio(self):
        self.client.force_authenticate(user=self.vecino)

        respuesta = self.client.patch(
            reverse("usuario-detail", args=[self.vecino.pk]),
            {"first_name": "   "},
            format="json",
        )

        self.assertEqual(
            respuesta.status_code,
            status.HTTP_400_BAD_REQUEST,
        )

        self.vecino.refresh_from_db()
        self.assertEqual(self.vecino.first_name, "Vecino")

    def test_vecino_no_puede_dejar_apellido_vacio(self):
        self.client.force_authenticate(user=self.vecino)

        respuesta = self.client.patch(
            reverse("usuario-detail", args=[self.vecino.pk]),
            {"last_name": ""},
            format="json",
        )

        self.assertEqual(
            respuesta.status_code,
            status.HTTP_400_BAD_REQUEST,
        )

        self.vecino.refresh_from_db()
        self.assertEqual(self.vecino.last_name, "Prueba")

    def test_vecino_no_puede_eliminar_usuarios(self):
        self.client.force_authenticate(user=self.vecino)

        respuesta = self.client.delete(
            reverse("usuario-detail", args=[self.otro_vecino.pk])
        )

        self.assertEqual(
            respuesta.status_code,
            status.HTTP_403_FORBIDDEN,
        )

    def test_administrador_puede_listar_usuarios(self):
        self.client.force_authenticate(user=self.admin)

        respuesta = self.client.get(reverse("usuario-list"))

        self.assertEqual(respuesta.status_code, status.HTTP_200_OK)
        self.assertEqual(len(respuesta.data), 3)

    def test_administrador_no_puede_eliminar_su_propia_cuenta(self):
        self.client.force_authenticate(user=self.admin)

        respuesta = self.client.delete(
            reverse("usuario-detail", args=[self.admin.pk])
        )

        self.assertEqual(
            respuesta.status_code,
            status.HTTP_403_FORBIDDEN,
        )
        self.assertTrue(
            Usuario.objects.filter(pk=self.admin.pk).exists()
        )

    def test_no_se_puede_desactivar_al_ultimo_administrador(self):
        self.client.force_authenticate(user=self.admin)

        respuesta = self.client.patch(
            reverse("usuario-detail", args=[self.admin.pk]),
            {"is_active": False},
            format="json",
        )

        self.assertEqual(
            respuesta.status_code,
            status.HTTP_400_BAD_REQUEST,
        )

        self.admin.refresh_from_db()
        self.assertTrue(self.admin.is_active)

    def test_registro_publico_crea_un_vecino_y_usa_password_hasheada(self):
        respuesta = self.client.post(
            reverse("usuario-registro"),
            {
                "username": "nuevo_vecino",
                "email": "nuevo_vecino@example.com",
                "first_name": "Nuevo",
                "last_name": "Vecino",
                "password": "UnaClaveSegura2026!",
            },
            format="json",
        )

        self.assertEqual(
            respuesta.status_code,
            status.HTTP_201_CREATED,
        )

        usuario = Usuario.objects.get(username="nuevo_vecino")

        self.assertEqual(usuario.rol, Usuario.Roles.VECINO)
        self.assertNotEqual(usuario.password, "UnaClaveSegura2026!")
        self.assertTrue(
            usuario.check_password("UnaClaveSegura2026!")
        )

    def test_registro_rechaza_nombre_vacio(self):
        respuesta = self.client.post(
            reverse("usuario-registro"),
            {
                "username": "sin_nombre",
                "email": "sin_nombre@example.com",
                "first_name": "   ",
                "last_name": "Apellido",
                "password": "UnaClaveSegura2026!",
            },
            format="json",
        )

        self.assertEqual(
            respuesta.status_code,
            status.HTTP_400_BAD_REQUEST,
        )

    def test_registro_rechaza_apellido_vacio(self):
        respuesta = self.client.post(
            reverse("usuario-registro"),
            {
                "username": "sin_apellido",
                "email": "sin_apellido@example.com",
                "first_name": "Nombre",
                "last_name": "",
                "password": "UnaClaveSegura2026!",
            },
            format="json",
        )

        self.assertEqual(
            respuesta.status_code,
            status.HTTP_400_BAD_REQUEST,
        )

    def test_registro_rechaza_nombre_omitido(self):
        respuesta = self.client.post(
            reverse("usuario-registro"),
            {
                "username": "nombre_omitido",
                "email": "nombre_omitido@example.com",
                "last_name": "Apellido",
                "password": "UnaClaveSegura2026!",
            },
            format="json",
        )

        self.assertEqual(
            respuesta.status_code,
            status.HTTP_400_BAD_REQUEST,
        )

    def test_base_de_datos_rechaza_roles_no_validos(self):
        with self.assertRaises(IntegrityError):
            with transaction.atomic():
                Usuario.objects.filter(pk=self.vecino.pk).update(
                    rol="superusuario"
                )

    def test_base_de_datos_rechaza_nombre_vacio(self):
        with self.assertRaises(IntegrityError):
            with transaction.atomic():
                Usuario.objects.filter(pk=self.vecino.pk).update(
                    first_name=""
                )

    def test_base_de_datos_rechaza_apellido_vacio(self):
        with self.assertRaises(IntegrityError):
            with transaction.atomic():
                Usuario.objects.filter(pk=self.vecino.pk).update(
                    last_name=""
                )