from datetime import timedelta

from django.urls import reverse
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase

from usuarios.models import Usuario
from consorcios.models import Consorcio, Unidad
from .models import Reunion


class ReunionPermisosTests(APITestCase):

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

        self.fecha_reunion = timezone.now() + timedelta(days=7)

        self.reunion1 = Reunion.objects.create(
            consorcio=self.consorcio1,
            titulo='Asamblea ordinaria',
            temario='Temas generales del consorcio.',
            fecha_hora=self.fecha_reunion,
        )

        self.reunion2 = Reunion.objects.create(
            consorcio=self.consorcio2,
            titulo='ReuniÃ³n de mantenimiento',
            temario='RevisiÃ³n de espacios comunes.',
            fecha_hora=self.fecha_reunion,
        )

        self.url_lista = reverse('reunion-list')

    def test_administrador_solo_ve_reuniones_de_sus_consorcios(self):
        self.client.force_authenticate(user=self.admin1)

        response = self.client.get(self.url_lista)

        self.assertEqual(response.status_code, status.HTTP_200_OK)

        ids = [item['id'] for item in response.data]

        self.assertIn(self.reunion1.id, ids)
        self.assertNotIn(self.reunion2.id, ids)

    def test_vecino_solo_ve_reuniones_de_sus_consorcios(self):
        self.client.force_authenticate(user=self.vecino1)

        response = self.client.get(self.url_lista)

        self.assertEqual(response.status_code, status.HTTP_200_OK)

        ids = [item['id'] for item in response.data]

        self.assertIn(self.reunion1.id, ids)
        self.assertNotIn(self.reunion2.id, ids)

    def test_vecino_no_puede_crear_reuniones(self):
        self.client.force_authenticate(user=self.vecino1)

        response = self.client.post(
            self.url_lista,
            {
                'consorcio': self.consorcio1.id,
                'titulo': 'Nueva asamblea',
                'temario': 'Temas a tratar.',
                'fecha_hora': self.fecha_reunion.isoformat(),
            },
        )

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_vecino_no_puede_modificar_reuniones(self):
        self.client.force_authenticate(user=self.vecino1)

        url = reverse('reunion-detail', args=[self.reunion1.id])

        response = self.client.patch(
            url,
            {'titulo': 'TÃ­tulo modificado'},
        )

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_vecino_no_puede_eliminar_reuniones(self):
        self.client.force_authenticate(user=self.vecino1)

        url = reverse('reunion-detail', args=[self.reunion1.id])

        response = self.client.delete(url)

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_administrador_no_puede_ver_reunion_de_otro_consorcio(self):
        self.client.force_authenticate(user=self.admin1)

        url = reverse('reunion-detail', args=[self.reunion2.id])

        response = self.client.get(url)

        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_administrador_puede_crear_reunion_en_su_consorcio(self):
        self.client.force_authenticate(user=self.admin1)

        response = self.client.post(
            self.url_lista,
            {
                'consorcio': self.consorcio1.id,
                'titulo': 'Asamblea extraordinaria',
                'temario': 'Tratamiento de temas urgentes.',
                'fecha_hora': self.fecha_reunion.isoformat(),
            },
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)

    def test_administrador_no_puede_crear_reunion_en_otro_consorcio(self):
        self.client.force_authenticate(user=self.admin1)

        response = self.client.post(
            self.url_lista,
            {
                'consorcio': self.consorcio2.id,
                'titulo': 'ReuniÃ³n ajena',
                'temario': 'Temas generales.',
                'fecha_hora': self.fecha_reunion.isoformat(),
            },
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_no_se_puede_finalizar_reunion_sin_resumen(self):
        self.client.force_authenticate(user=self.admin1)

        url = reverse('reunion-detail', args=[self.reunion1.id])

        response = self.client.patch(
            url,
            {'estado': Reunion.Estados.FINALIZADA},
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_se_puede_finalizar_reunion_con_resumen(self):
        self.client.force_authenticate(user=self.admin1)

        url = reverse('reunion-detail', args=[self.reunion1.id])

        response = self.client.patch(
            url,
            {
                'estado': Reunion.Estados.FINALIZADA,
                'resumen': 'Se trataron los temas previstos y se aprobaron las propuestas.',
            },
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)

        self.reunion1.refresh_from_db()

        self.assertEqual(
            self.reunion1.estado,
            Reunion.Estados.FINALIZADA,
        )
        self.assertTrue(self.reunion1.resumen)