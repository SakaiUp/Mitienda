# B3D Studio · Tienda de impresión 3D

Catálogo en español para Guatemala. Permite buscar productos, consultar fotos, armar un carrito y preparar un pedido por WhatsApp con los datos de entrega, el medio de pago y el total en quetzales. El cliente confirma el envío en WhatsApp. La aplicación no registra pedidos, procesa pagos ni reserva existencias automáticamente.

## Desarrollo local

Usa Node.js 24 y npm 11, versiones utilizadas en la verificación. Desde la raíz del repositorio ejecuta los siguientes comandos.

```sh
npm ci
npm run dev
```

Abre la dirección local que muestra Vite. La aplicación usa React 19, Vite 8, Tailwind CSS 4 y Firebase 12. El archivo de bloqueo fija las versiones instaladas.

**Datos reales.** La aplicación utiliza por defecto el proyecto de Firebase configurado en [src/services/firebase.js](src/services/firebase.js). Para probar ediciones usa una copia local de la configuración de una aplicación web de Firebase con un proyecto de pruebas y Firestore habilitado. No guardes esa configuración de prueba en la rama de publicación. Las pruebas automatizadas simulan Firebase y WhatsApp.

## Datos de Firestore

| Ruta | Contenido |
| --- | --- |
| `productos/{id}` | Un documento por producto. El ID de Firestore identifica la línea del carrito. |
| `config/redes` | Enlaces de WhatsApp, Facebook y TikTok, junto con los textos del encabezado. |

Cada producto necesita `name` (texto) y `price` (número positivo en quetzales con hasta dos decimales). El formulario también guarda `stock` como entero y los campos de texto `category`, `emoji`, `description`, `descLarga`, `dimensiones`, `tiempoEntrega`, `imageUrl`, `foto2`, `foto3` y `foto4`.

En `config/redes` usa `whatsapp` con el formato `https://wa.me/502XXXXXXXX`, sustituyendo las X por los ocho dígitos del número. También se admiten enlaces de WhatsApp con el parámetro `phone`. Los demás campos son `facebook`, `tiktok`, `bannerTitulo` y `bannerSub`. Si el documento no existe, se utilizan los valores predeterminados del servicio. Un enlace vacío o inválido en un documento existente desactiva los pedidos. Todos los botones toman el mismo destino.

## Carrito y promociones

- La clave local `b3d_cart` conserva ID, cantidad y último precio aceptado. El importe se calcula con el catálogo confirmado por Firestore. Revisa los cambios de precio y retira las referencias que ya no existen antes de continuar.
- De 1 a 5 unidades se pagan Q39 de envío y, al elegir contra entrega, Q4 adicionales. Desde 6 unidades ambos cargos son cero.
- De 12 a 19 unidades se descuenta el 15 %. Desde 20 se aplica el 25 %. Todas las unidades cuentan para el umbral. Solo los artículos de hasta Q35 por unidad reciben descuento. Los porcentajes no se acumulan.
- El descuento se redondea una vez a centavos sobre el subtotal elegible. Por ejemplo, 11 unidades de Q40 y una de Q20 suman Q460. El ahorro es Q3 y el total es Q457.
- La tienda espera confirmación del catálogo y del contacto antes de habilitar el pedido. Ante un error, pulsa **Reintentar**. Un catálogo vacío, una búsqueda sin coincidencias y un fallo de conexión tienen mensajes distintos.

## Vista móvil

Ejemplo con datos simulados. De las 12 unidades, solo los 11 llaveros reciben descuento.

![Carrito con subtotal de Q265, ahorro de Q33 y total de Q232](docs/carrito.png)

## Organización

| Ruta | Función |
| --- | --- |
| [src/App.jsx](src/App.jsx) | Coordina la interfaz, los filtros y las acciones administrativas. |
| [src/components](src/components) | Encabezado, lista, detalle, carrito, promociones, avisos y formularios. |
| [src/hooks](src/hooks) | Suscripciones, reconexión y persistencia del carrito. |
| [src/services](src/services) | Acceso a Firestore y construcción del mensaje de WhatsApp. |
| [src/utils/cart.js](src/utils/cart.js) | Migración de carritos, precios, descuentos, cargos y total. |
| [tests](tests) | Pruebas de cálculo e interfaz con Vitest, Testing Library y jsdom. |

## Verificación y publicación

```sh
npm test
npm run lint
npm run build
npm run preview
```

En la vista previa comprueba búsqueda, detalle y carrito a ancho móvil. Prueba 5, 6, 12 y 20 unidades, un producto mayor de Q35 y ambos tipos de envío. Revisa el destinatario y el total sin enviar el mensaje de prueba.

En Vercel selecciona Vite, raíz del repositorio, comando de compilación `npm run build` y directorio de salida `dist`. Revisa la vista previa de la rama antes de integrar en la rama de producción.

## Historial

- En esta rama se actualizan los precios del carrito, se unifica WhatsApp y se añaden avisos de conexión y pruebas.
- [30 de octubre de 2026](https://github.com/SakaiUp/Mitienda/commit/274d29738a142e43c16afb010501153f0933d95f) · Descuentos escalonados.
- [29 de octubre de 2026](https://github.com/SakaiUp/Mitienda/commit/e884c03d469810b79addfdedb4eb94f553e22554) · Persistencia local del carrito.
