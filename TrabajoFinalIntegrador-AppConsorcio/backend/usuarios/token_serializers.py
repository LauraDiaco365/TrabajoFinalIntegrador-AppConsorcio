from django.contrib.auth import authenticate, get_user_model
from rest_framework.exceptions import AuthenticationFailed
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from rest_framework_simplejwt.views import TokenObtainPairView


Usuario = get_user_model()


class EmailTokenObtainPairSerializer(TokenObtainPairSerializer):
    # El formulario enviará email y contraseña, no username y contraseña.
    username_field = "email"

    def validate(self, attrs):
        email = attrs.get("email")
        password = attrs.get("password")

        usuario = Usuario.objects.filter(email=email).first()

        if usuario is None:
            raise AuthenticationFailed(
                "No se encontraron credenciales válidas.",
                code="no_active_account",
            )

        usuario_autenticado = authenticate(
            request=self.context.get("request"),
            username=usuario.get_username(),
            password=password,
        )

        if usuario_autenticado is None or not usuario_autenticado.is_active:
            raise AuthenticationFailed(
                "No se encontraron credenciales válidas.",
                code="no_active_account",
            )

        refresh = self.get_token(usuario_autenticado)

        return {
            "refresh": str(refresh),
            "access": str(refresh.access_token),
        }


class EmailTokenObtainPairView(TokenObtainPairView):
    serializer_class = EmailTokenObtainPairSerializer
