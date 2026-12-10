from rest_framework.views import exception_handler as drf_exception_handler


def convertir_detalles(datos):
    """
    Convierte los errores de DRF en datos simples y serializables.
    """

    if isinstance(datos, dict):
        return {
            clave: convertir_detalles(valor)
            for clave, valor in datos.items()
        }

    if isinstance(datos, (list, tuple)):
        return [convertir_detalles(valor) for valor in datos]

    return str(datos)


def custom_exception_handler(exc, context):
    """
    Unifica el formato de las respuestas de error de la API.
    """

    response = drf_exception_handler(exc, context)

    # Las excepciones no contempladas por DRF siguen el manejo
    # habitual de Django.
    if response is None:
        return None

    detalles = response.data

    if response.status_code == 401:
        mensaje = 'Debes iniciar sesión para realizar esta operación.'
        detalles = None

    elif response.status_code == 403:
        mensaje = 'No tienes permisos para realizar esta operación.'
        detalles = None

    elif response.status_code == 404:
        mensaje = 'No se encontró el recurso solicitado.'
        detalles = None

    elif response.status_code == 400:
        mensaje = 'Se encontraron errores en los datos enviados.'
        detalles = convertir_detalles(detalles)

    else:
        mensaje = 'La solicitud no pudo procesarse.'
        detalles = convertir_detalles(detalles)

    response.data = {
        'success': False,
        'error': {
            'code': response.status_code,
            'message': mensaje,
            'details': detalles,
        }
    }

    return response