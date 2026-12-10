from rest_framework import status
from rest_framework.test import APITestCase
from django.urls import reverse

from usuarios.models import Usuario
from consorcios.models import Consorcio, Unidad
from mantenimientos.models import Mantenimiento


class MantenimientoPermisosTests(APITestCase):

    def setUp(self):
        self.admin1 = Usuario.objects.create_user(
            username='admin1',
            first_name='Administrador',
            last_name='Uno',
            email='admin1@test.com',
            password='Test1234!',
            rol=Usuario.Roles.ADMINISTRADOR,
        )

        self.admin2 = Usuario.objects.create_user(
            username='admin2',
            first_name='Administrador',
            last_name='Dos',
            email='admin2@test.com',
            password='Test1234!',
            rol=Usuario.Roles.ADMINISTRADOR,
        )

        self.vecino1 = Usuario.objects.create_user(
            username='vecino1',
            first_name='Vecino',
            last_name='Uno',
            email='vecino1@test.com',
            password='Test1234!',
            rol=Usuario.Roles.VECINO,
        )

        self.vecino2 = Usuario.objects.create_user(
            username='vecino2',
            first_name='Vecino',
            last_name='Dos',
            email='vecino2@test.com',
            password='Test1234!',
            rol=Usuario.Roles.VECINO,
        )

        self.consorcio1 = Consorcio.objects.create(
            administrador=self.admin1,
            nombre='Consorcio Norte',
            direccion='Calle 123',
            cuit='20123456789',
        )

        self.consorcio2 = Consorcio.objects.create(
            administrador=self.admin2,
            nombre='Consorcio Sur',
            direccion='Avenida 456',
            cuit='20987654321',
        )

        Unidad.objects.create(
            consorcio=self.consorcio1,
            propietario=self.vecino1,
            piso='1',
            departamento='A',
            porcentaje_fiscal='100.00',
        )

        Unidad.objects.create(
            consorcio=self.consorcio2,
            propietario=self.vecino2,
            piso='2',
            departamento='B',
            porcentaje_fiscal='100.00',
        )

        self.mantenimiento1 = Mantenimiento.objects.create(
            consorcio=self.consorcio1,
            titulo='ReparaciÃ³n de ascensor',
            descripcion='RevisiÃ³n del ascensor principal.',
        )

        self.mantenimiento2 = Mantenimiento.objects.create(
            consorcio=self.consorcio2,
            titulo='ReparaciÃ³n de terraza',
            descripcion='ReparaciÃ³n de filtraciones.',
        )

        self.url_lista = reverse('mantenimiento-list')

    def test_administrador_solo_ve_mantenimientos_de_sus_consorcios(self):
        self.client.force_authenticate(user=self.admin1)

        response = self.client.get(self.url_lista)

        self.assertEqual(response.status_code, status.HTTP_200_OK)

        ids = [item['id'] for item in response.data]

        self.assertIn(self.mantenimiento1.id, ids)
        self.assertNotIn(self.mantenimiento2.id, ids)

    def test_vecino_solo_ve_mantenimientos_de_sus_consorcios(self):
        self.client.force_authenticate(user=self.vecino1)

        response = self.client.get(self.url_lista)

        self.assertEqual(response.status_code, status.HTTP_200_OK)

        ids = [item['id'] for item in response.data]

        self.assertIn(self.mantenimiento1.id, ids)
        self.assertNotIn(self.mantenimiento2.id, ids)

    def test_vecino_no_puede_crear_mantenimientos(self):
        self.client.force_authenticate(user=self.vecino1)

        response = self.client.post(
            self.url_lista,
            {
                'consorcio': self.consorcio1.id,
                'titulo': 'ReparaciÃ³n de caÃ±erÃ­a',
                'descripcion': 'PÃ©rdida de agua en el edificio.',
            },
        )

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_vecino_no_puede_modificar_mantenimientos(self):
        self.client.force_authenticate(user=self.vecino1)

        url = reverse(
            'mantenimiento-detail',
            args=[self.mantenimiento1.id],
        )

        response = self.client.patch(
            url,
            {'estado': Mantenimiento.Estados.EN_PROCESO},
        )

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_vecino_no_puede_eliminar_mantenimientos(self):
        self.client.force_authenticate(user=self.vecino1)

        url = reverse(
            'mantenimiento-detail',
            args=[self.mantenimiento1.id],
        )

        response = self.client.delete(url)

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_administrador_no_puede_ver_mantenimiento_de_otro_consorcio(self):
        self.client.force_authenticate(user=self.admin1)

        url = reverse(
            'mantenimiento-detail',
            args=[self.mantenimiento2.id],
        )

        response = self.client.get(url)

        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_administrador_puede_crear_mantenimiento_en_su_consorcio(self):
        self.client.force_authenticate(user=self.admin1)

        response = self.client.post(
            self.url_lista,
            {
                'consorcio': self.consorcio1.id,
                'titulo': 'Pintura del hall',
                'descripcion': 'Pintura de los espacios comunes.',
            },
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(
            Mantenimiento.objects.filter(
                consorcio=self.consorcio1,
                titulo='Pintura del hall',
            ).count(),
            1,
        )