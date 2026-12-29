# LaSobremesa — Backend

<p align="center">

<img src="./docs/logo.svg" alt="LaSobremesa" width="250">

</p>

API REST desarrollada con **NestJS y TypeScript** para el ecommerce **LaSobremesa**, orientado a la comercialización de productos artesanales de proveedores locales.

El proyecto se organiza en módulos de negocio y utiliza **MySQL 8 y TypeORM** para la persistencia, **JWT** para autenticación y controles de acceso por roles y propiedad de recursos.

## Contenidos

1. [Tecnologías](#1-tecnologías)
2. [Requisitos previos](#2-requisitos-previos)
3. [Instalación y configuración](#3-instalación-y-configuración)
4. [Ejecución en desarrollo](#4-ejecución-en-desarrollo)
5. [Base de datos, migraciones y seeds](#5-base-de-datos-migraciones-y-seeds)
6. [Autenticación y autorización](#6-autenticación-y-autorización)
7. [Documentación de la API](#7-documentación-de-la-api)
8. [Ejecución en producción](#8-ejecución-en-producción)
9. [Estructura del proyecto](#9-estructura-del-proyecto)
10. [Flujo de trabajo](#10-flujo-de-trabajo)
11. [Estado del proyecto](#11-estado-del-proyecto)
12. [Contacto](#12-contacto)

## 1. Tecnologías

- **Node.js y TypeScript:** entorno y lenguaje de desarrollo.
- **NestJS 11:** framework de la API REST.
- **MySQL 8:** base de datos relacional.
- **TypeORM:** entidades, repositorios y migraciones.
- **JWT (`@nestjs/jwt`):** autenticación basada en tokens.
- **Argon2:** hash de contraseñas.
- **class-validator y class-transformer:** validación y transformación de datos de entrada.
- **Swagger (`@nestjs/swagger`):** documentación interactiva de la API.
- **Docker y Docker Compose:** ejecución de la API y MySQL en contenedores.

## 2. Requisitos previos

Para trabajar **con Docker**:

- Git.
- Docker Engine o Docker Desktop.
- Docker Compose.

Para ejecutar la API **directamente en el equipo**:

- Git.
- Node.js y npm.
- Una instancia de MySQL accesible.

NestJS CLI está disponible como dependencia de desarrollo; no es obligatorio instalarlo globalmente.

## 3. Instalación y configuración

Clona el repositorio:

```bash
git clone https://github.com/bootcamp-uchile-2026/grupo-4-backend.git
cd grupo-4-backend
```

Crea el archivo de entorno:

```bash
cp .env.example .env
```

Edita `.env` antes de iniciar la aplicación. Las variables disponibles en la plantilla son:

| Variable | Descripción |
| --- | --- |
| `PORT` | Puerto de la aplicación en ejecución local. |
| `API_HOST_PORT` | Puerto del host para acceder a la API con Docker. |
| `DB_HOST` | Host de MySQL para ejecución local. |
| `DB_PORT` | Puerto de MySQL para ejecución local. |
| `DB_HOST_PORT` | Puerto de MySQL publicado en el host por Docker Compose. |
| `DB_NAME` | Nombre de la base de datos. |
| `DB_USER` | Usuario de MySQL. |
| `DB_PASSWORD` | Contraseña del usuario de MySQL. |
| `DB_ROOT_PASSWORD` | Contraseña de `root` en el contenedor MySQL. |
| `JWT_SECRET` | Clave de al menos 32 bytes para firmar y verificar tokens JWT. |
| `ADMIN_EMAILS` | Correos de administradores iniciales, separados por comas. |
| `ADMIN_PASSWORD` | Contraseña inicial de los administradores. |
| `CORS_ORIGINS` | Orígenes web permitidos, separados por comas. |
| `DOMAIN` | Dominio del certificado para la configuración opcional de HTTPS. |
| `DOCKER_IMAGE` | Nombre y etiqueta de la imagen publicada en Docker Hub. |

**Importante:** el archivo `.env` no debe subirse al repositorio. Mantén credenciales reales y secretos fuera del control de versiones. Los valores de `.env.example` son ejemplos y deben reemplazarse.

En `compose.dev.yaml`, el servicio `api` se conecta a MySQL mediante el nombre de servicio `db` y el puerto interno `3306`, independientemente de `DB_HOST` y `DB_PORT` del entorno local.

Las variables `ADMIN_EMAILS` y `ADMIN_PASSWORD` son necesarias para la migración que crea los administradores iniciales. Una vez aplicada, cada administrador debe cambiar su clave desde el perfil. Retira `ADMIN_PASSWORD` del entorno de producción y recrea la API para que deje de recibir esa clave. Mantén `ADMIN_EMAILS` para Compose.

## 4. Ejecución en desarrollo

### 4.1. Con Docker Compose (recomendado)

Desde la raíz del proyecto:

```bash
docker compose -f compose.dev.yaml up -d --build
```

Esta configuración inicia MySQL 8 y la API. El servicio de la API espera a que MySQL esté saludable y luego ejecuta **automáticamente las migraciones** antes de iniciar NestJS en modo desarrollo.

Consulta el estado de los servicios:

```bash
docker compose -f compose.dev.yaml ps
```

Consulta los logs de la API:

```bash
docker compose -f compose.dev.yaml logs -f api
```

Detén los contenedores sin eliminar los datos:

```bash
docker compose -f compose.dev.yaml down
```

**Reiniciar desde cero (destructivo):**

```bash
docker compose -f compose.dev.yaml down -v
docker compose -f compose.dev.yaml up -d --build
```

`down -v` **elimina los volúmenes de MySQL y de imágenes de desarrollo**. No lo utilices si necesitas conservarlos.

La API queda disponible por defecto en `http://localhost:3000` y MySQL se publica únicamente en `127.0.0.1` mediante el puerto indicado en `DB_HOST_PORT`.

### 4.2. Ejecución local sin contenedor de API

Instala las dependencias:

```bash
npm install
```

Con MySQL disponible, carga las variables de conexión para el CLI de TypeORM. En Bash con Node.js 24 puedes usar el archivo local del proyecto sin imprimir las credenciales.

```bash
node --env-file=.env node_modules/typeorm/cli-ts-node-commonjs.js migration:run -d db/typeorm.config.ts
npm run start:dev
```

Para comprobar la compilación:

```bash
npm run build
```

### 4.3. Revisión de código

Ejecuta `npm run lint` para revisar los archivos TypeScript de `src` y `db` sin modificarlos. Usa `npm run lint:fix` para aplicar las correcciones automáticas y `npm run build` para compilar. TypeScript aplica el modo estricto y permite que los DTO reciban sus propiedades durante la transformación de solicitudes.

## 5. Base de datos, migraciones y seeds

El proyecto utiliza **TypeORM** con configuración en `db/typeorm.config.ts`.

El esquema de la base de datos se administra mediante migraciones, siguiendo un enfoque **database-first**.

### Modelo de datos

La documentación del esquema relacional se encuentra en:

- [Modelo entidad-relación (MER)](docs/mer.md).
- [Script SQL del esquema](docs/script.sql).

El script SQL sirve como referencia. Para iniciar una base vacía utiliza las migraciones y evita ejecutar ambos mecanismos sobre el mismo esquema.

### 5.1. Migraciones

Las migraciones están en `db/migrations/` y permiten construir y modificar el esquema sin depender de la sincronización automática de entidades.

En desarrollo con Docker, se ejecutan automáticamente al iniciar el servicio `api`.

Para ejecutarlas manualmente desde un entorno local configurado:

```bash
npm run migration:run
```

Para revertir la última migración:

```bash
npm run migration:revert
```

La generación de nuevas migraciones utiliza el script `migration:generate` y requiere indicar una ruta de salida según la modificación realizada.

Las migraciones de `db/migrations` mantienen el esquema y los datos iniciales del proyecto. Para comprobar cuáles se aplicaron en desarrollo ejecuta:

```bash
docker compose -f compose.dev.yaml exec api npm run typeorm -- migration:show
```

TypeORM registra las migraciones ejecutadas en la tabla `migrations`, evitando volver a ejecutar las que ya fueron aplicadas.

### 5.2. Datos de desarrollo

El Compose de desarrollo ejecuta `npm run seed:dev` después de las migraciones y antes de iniciar NestJS. En una base nueva carga un cliente, tres proveedores con sus cuentas y siete productos. Los administradores y las categorías provienen de las migraciones.

| Rol | Correo de prueba |
| --- | --- |
| CLIENTE | `cliente@example.org` |
| PROVEEDOR | `conservas@example.org`, `lacteos@example.org`, `oliva@example.org` |

La contraseña de estas cuentas se define en `SEED_DEV_PASSWORD`. El valor local predeterminado es `PruebaLocal2026!`. Los correos son ficticios. Para probar envíos, registra una cuenta con un correo al que tengas acceso.

La carga usa una transacción y se omite si ya existen productos, proveedores o cuentas de cliente o proveedor. Cambiar la variable después de la primera carga no reemplaza contraseñas ni restablece existencias. Para omitir la carga inicial, define `SEED_DEV=false` antes de levantar Compose.

El script requiere `NODE_ENV=development` y `SEED_DEV=true`. El Compose de producción no lo invoca y el compilador lo excluye de la imagen final.

### 5.3. Administradores iniciales

Los administradores iniciales se crean mediante la migración de TypeORM `SeedInitialAdmins`.

Esta migración utiliza las siguientes variables de entorno:

```dotenv
ADMIN_EMAILS=admin1@example.com,admin2@example.com
ADMIN_PASSWORD=cambia_esta_clave
```

- `ADMIN_EMAILS`: lista de correos electrónicos separados por comas.
- `ADMIN_PASSWORD`: contraseña inicial utilizada para los administradores.

La migración realiza las siguientes operaciones:

1. Obtiene el identificador del rol `ADMIN` desde la tabla `roles`.
2. Comprueba si cada correo electrónico ya existe en la tabla `usuarios`.
3. Crea los administradores que todavía no existen.
4. Almacena las contraseñas utilizando hash Argon2id.

La migración se ejecuta automáticamente al iniciar el servicio `api` mediante Docker Compose, tanto en desarrollo como en producción.

No es necesario ejecutar un script de seed independiente.

**Importante:** utiliza contraseñas seguras y no publiques credenciales en el repositorio. La contraseña configurada es una credencial inicial y debe administrarse de acuerdo con las políticas de seguridad del proyecto.

## 6. Autenticación y autorización

La API utiliza autenticación con **JWT** y autorización por roles.

Los roles definidos son:

- **ADMIN:** puede gestionar productos de cualquier proveedor.
- **PROVEEDOR:** puede crear productos asociados a su propio proveedor y modificar o eliminar únicamente los suyos.
- **CLIENTE:** no tiene permisos para crear, modificar o eliminar productos.
- **Consultas públicas:** los endpoints GET de productos pueden utilizarse sin autenticación.

La protección de rutas utiliza `AuthGuard`, `RolesGuard` y el decorador `@Roles`.

La comprobación de propiedad de los productos se realiza en la capa de servicio.

En la creación de productos, un usuario **PROVEEDOR** no necesita indicar `proveedorId`: el sistema lo determina a partir de la asociación del usuario autenticado.

Para **ADMIN**, `proveedorId` debe indicarse en la solicitud.

### 6.1. Normalización de roles

Los roles se almacenan en una tabla independiente llamada `roles`.

La tabla `usuarios` contiene la columna `rol_id`, que establece una relación mediante clave foránea con `roles.id`.

Los roles iniciales son:

| ID | Rol |
| --- | --- |
| 1 | CLIENTE |
| 2 | ADMIN |
| 3 | PROVEEDOR |

La migración `NormalizeUserRoles` transforma el esquema anterior, reemplazando la columna de texto `usuarios.rol` por la relación `usuarios.rol_id`.

Esta estructura permite mantener la integridad referencial y centralizar la definición de roles.

### 6.2. Endpoints de roles

La API dispone de los siguientes endpoints:

| Método | Endpoint | Descripción |
| --- | --- | --- |
| GET | `/roles` | Consultar los roles disponibles. |
| GET | `/roles/:id` | Consultar un rol por su identificador. |
| PATCH | `/usuarios/:id/rol` | Modificar el rol de un usuario. |

La modificación del rol de un usuario está restringida a usuarios autenticados con rol **ADMIN**.

### 6.3. Registro y perfil

`POST /registro` requiere `nombre`, `apellido`, `email`, `telefono`, `rut`, `fechaNacimiento`, `password` y `confirmarPassword`. En registro, perfil, proveedores y direcciones se aceptan nueve dígitos que comiencen entre 2 y 9, con o sin `+56`. Se permiten espacios, guiones y paréntesis en el código de área (máximo 20 caracteres). Por ejemplo, `9 8765 4321` y `(32) 223 4567` se guardan como `+56987654321` y `+56322234567`. El teléfono de entrega sigue siendo opcional. El RUT se valida mediante módulo 11 y se guarda sin puntos, con guion y dígito verificador en mayúscula. La fecha debe tener formato `AAAA-MM-DD` y no puede ser futura.

Inicia sesión con `POST /autenticacion/login` y envía el token en `Authorization: Bearer <token>`. Su duración configurada es de dos horas. Para consultar o editar el perfil utiliza `GET /usuarios/me` o `PATCH /usuarios/me`. La actualización admite campos parciales. Para cambiar la contraseña, envía juntos `passwordActual` y `password`. Si la contraseña actual falta o es incorrecta, la API responde 400 sin guardar cambios. La administración de usuarios por ID requiere el rol ADMIN.

En el registro y la gestión de usuarios y proveedores, un error 409 por correo o RUT duplicado incluye `campo` con valor `email` o `rut`. Otros conflictos pueden omitirlo.

#### Foto de perfil y productor asociado

Las respuestas de usuarios incluyen `imagen` (ruta pública relativa o null) y `proveedorId` (ID del productor o null). El titular sube o reemplaza su foto en `POST /usuarios/me/imagen` con JWT y el campo multipart `imagen` (JPG, PNG o WEBP de hasta 1 MB). Recibe el perfil actualizado (201). `DELETE /usuarios/me/imagen` retira la foto y responde 204.

`POST /proveedores` crea la cuenta del responsable con rol PROVEEDOR. Para vincular una cuenta PROVEEDOR existente a un productor libre, ADMIN envía `{"proveedorId":3}` a `PATCH /usuarios/{id}`. Esto cambia qué productor y productos puede gestionar esa cuenta. La relación se guarda únicamente en `proveedores.usuario_id`. El cambio libera el productor anterior y conserva las credenciales y los datos de contacto. Si el destino ya tiene otra cuenta, la operación responde 409 y conserva el vínculo anterior.

Omitir `proveedorId` conserva la asociación. Enviar `null` la elimina sin borrar la cuenta ni el productor. Antes de cambiar a otro rol hay que desvincular al productor (409). El perfil personal no admite cambios de asociación.

#### Recuperación y verificación de correo

Configura `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER` y `SMTP_PASS` en el archivo privado `.env` de cada entorno. El usuario debe ser la dirección remitente. El puerto 465 usa TLS desde el inicio y el 587 exige STARTTLS. Sin configuración, las solicitudes de envío devuelven 403. El servidor no almacena correos pendientes para reintentos. Un 202 indica que aceptó la solicitud, sin garantizar la entrega.

- `POST /recuperaciones-contrasena` recibe `email`. Devuelve 202 tanto para correos registrados como desconocidos. El código dura 15 minutos.
- `PATCH /recuperaciones-contrasena` recibe `token` y `nuevaPassword` de 8 a 72 caracteres. Envía ambos campos en el cuerpo JSON. Devuelve 200 si la contraseña cambia.
- Tras iniciar sesión, `POST /verificacion-correo` usa el JWT para enviar un código válido por 24 horas. `POST /verificacion-correo/confirmar` recibe `token`. Consulta el estado propio con `GET /verificacion-correo/estado` y JWT.
- Si el sitio ya tiene pantallas de confirmación, configura `RECUPERACION_URL` y `VERIFICACION_URL` con sus direcciones HTTPS sin fragmentos. La aplicación lee el código desde `#token=...`, lo retira del navegador y confirma mediante POST. Sin URL, el mensaje contiene solo el código para copiar.
- Cada código tiene un único uso. Solicitar otro invalida el anterior para la misma finalidad. Un código incorrecto, usado o vencido devuelve 400.

Al desplegar, actualiza también el Compose de EC2 y su archivo de entorno. El script de despliegue solo actualiza la imagen. Verifica las cuentas administrativas y revisa los accesos previos. La migración invalida los códigos antiguos, pero no revoca los JWT emitidos.

### 6.4. Productos, proveedores e imágenes

Envía los datos de creación mediante `multipart/form-data`. Repite el campo `imagenes` por cada archivo. Se admiten hasta cinco archivos opcionales JPG, PNG o WEBP de hasta 1 MB cada uno. La primera imagen se marca como principal.

| Operación | Campos y permisos |
| --- | --- |
| `POST /proveedores` | ADMIN registra nombre, descripción, datos del responsable y credenciales. Puede indicar `origen`, `comuna` y `region`. El RUT y la fecha de nacimiento corresponden a la cuenta asociada. |
| `POST /productos` | ADMIN indica `proveedorId`. Para PROVEEDOR se usa su asociación. Se pueden enviar `stock` y `stockMinimo`, inicialmente cero si se omiten. |
| `POST /productos/{id}/imagenes` y `POST /proveedores/{id}/imagenes` | Para agregar una imagen posterior, usa el campo `archivo`. ADMIN o el proveedor propietario pueden hacerlo. |

Los archivos se guardan en `/app/uploads` dentro del contenedor y sus referencias en MySQL. Los volúmenes `imagenes_dev` e `imagenes_prod` conservan los archivos. Usa la ruta `/uploads/...` devuelta por la API sobre el origen del backend.

### 6.5. Catálogo y stock

#### Ficha de producto

Los campos opcionales `formato` (80 caracteres), `nota` (500), `lote` (60) y `fechaElaboracion` (AAAA-MM-DD) describen la presentación actual. El lote es informativo. El stock sigue asociado al producto. La elaboración no puede ser futura ni posterior al vencimiento.

En `POST /productos` con imágenes, envía `perfilSensorial` y `acompanamientos` como texto JSON en dos campos del formulario. En `PATCH /productos/{id}` usa listas JSON directamente.

```json
{
  "formato": "250 g",
  "lote": "DP-0912",
  "fechaElaboracion": "2026-01-15",
  "nota": "Leche de vaca",
  "perfilSensorial": [{"nombre":"Intensidad","nivel":4,"texto":"Intensa"}],
  "acompanamientos": ["Vino tinto", "Membrillo"]
}
```

Cada lista admite hasta 50 elementos ordenados. Cada atributo lleva nombre (80 caracteres), nivel entero del 1 al 5 y texto (180 caracteres). Cada acompañamiento admite 120 caracteres. En PATCH, omitir un campo conserva su valor. Para vaciar una lista envía `[]` y para quitar un campo individual envía `null`. La consulta devuelve listas vacías y valores individuales nulos si aún no se completó la ficha.

#### Categorías e imágenes

ADMIN puede crear y editar categorías con JSON o con `multipart/form-data` en `POST /categorias` y `PATCH /categorias/{id}`. Usa `nombre`, una `descripcion` opcional de hasta 500 caracteres y el archivo opcional `imagen` (JPG, PNG o WEBP de hasta 1 MB). Una imagen nueva reemplaza la anterior. Omitirla conserva la actual. `DELETE /categorias/{id}/imagen` retira solo la imagen. El campo `imagen` devuelve una ruta relativa a la API o `null`.

Al editar una categoría, omitir `descripcion` conserva el texto y enviar `null` o texto vacío lo elimina.

El campo `tipoConservacion` y el filtro del mismo nombre aceptan `AMBIENTE`, `REFRIGERADO` y `CONGELADO`. Estos códigos también se usan en el carrito y en `tiposConservacionPermitidos` de los métodos de entrega.

Cada producto pertenece a una categoría. Para buscar en varias, repite el parámetro en la consulta, por ejemplo `GET /productos?categoriaId=1&categoriaId=2&pagina=1&limite=9`. Se incluyen los productos de cualquiera de las categorías antes de paginar. Los ID repetidos no duplican productos. Para buscar en todas, omite el parámetro. Al crear o editar un producto, `categoriaId` sigue siendo un número.

`GET /productos` devuelve una lista de productos activos. Admite los filtros `nombre`, `categoriaId`, `proveedorId`, `precioMin`, `precioMax`, `tipoConservacion`, `tieneDescuento`, `disponible` y `destacado`. Los filtros de precio se aplican al precio base. El orden por precio considera el descuento.

```http
GET /productos?pagina=1&limite=9&orden=valoracion&disponible=true
```

Si envías `pagina` o `limite`, la respuesta contiene `productos`, `total`, `pagina`, `limite` y `totalPaginas`. El total incluye solo las coincidencias de los filtros. La primera página es 1 y el límite predeterminado es 9, con un máximo de 100. Una página fuera de rango devuelve una lista vacía con los totales.

Puedes enviar solo `orden` y conservar la respuesta como lista. Se admiten `ventas` por unidades vendidas en pedidos confirmados, en preparación, enviados o entregados, `valoracion` de mayor a menor, `precio_asc`, `precio_desc`, `nombre_asc`, `nombre_desc` y `recientes` por ID descendente. El ID resuelve los empates. Solo con `orden=ventas` cada producto incluye `unidadesVendidas`, incluso si el valor es cero.

Consulta el inventario con `GET /productos/{productoId}/stock`. ADMIN y el proveedor propietario pueden usar `PATCH /productos/{productoId}/stock` con `cantidad`, `stockMinimo` o ambos. Para agotar un producto sin cambiar su mínimo envía `{"cantidad":0}`. Solo se permite operar sobre productos activos.

Para consultar rankings usa `GET /productos?orden=ventas&limite=5` (respuesta paginada, lista en `productos`) y `GET /categorias?orden=productos&limite=5` (lista por cantidad de productos activos).

En `/despachos/{despachoId}/seguimientos`, GET lista los avances del despacho accesible y POST permite a ADMIN registrar `estado` y `descripcion`. El ID se toma de la ruta. Registrar un avance puede actualizar también el estado del pedido.

`DELETE /zonas-despacho/{id}` y `DELETE /suscripciones/{id}` deshabilitan el registro y devuelven 204 sin cuerpo. Los clientes deben comprobar el estado HTTP antes de intentar leer JSON.

### 6.6. Favoritos, destacados y reseñas

| Operación | Comportamiento |
| --- | --- |
| `GET /usuarios/me/favoritos` | Devuelve un arreglo con los ID de los productos activos guardados por el usuario autenticado. |
| `POST /usuarios/me/favoritos` | Recibe `{"productoId":8}`. Un duplicado devuelve 409. |
| `DELETE /usuarios/me/favoritos/{productoId}` | Elimina la asociación propia y devuelve 204. |
| `PATCH /productos/{id}` | Solo ADMIN puede cambiar `destacado`. Filtra la selección de la tienda con `GET /productos?destacado=true`. |
| `GET /resenas` y `GET /resenas/{id}` | Consultas públicas. El listado admite filtros `productoId` y `clienteId`. |
| `POST /resenas` | CLIENTE envía `productoId`, `titulo`, `estrellas` de 1 a 5 y, opcionalmente, `detalle`. El autor se obtiene del JWT. Se admite una reseña por cliente y producto activo. Sin un pedido propio entregado que incluya el producto, la API devuelve 403. |
| `PATCH /resenas/{id}` y `DELETE /resenas/{id}` | El autor puede editar y eliminar. ADMIN también puede eliminar. |

Las reseñas incluyen `clienteNombre` (solo el nombre) y `fechaCreacion` (fecha y hora ISO 8601 o `null` para reseñas anteriores a la migración).

El catálogo y el detalle de producto devuelven `valoracion` y `cantidadResenas`. Si no hay reseñas, ambos campos valen cero. El promedio se redondea a dos decimales.

### 6.7. Carrito, compra e historial

La migración `SeedMetodosEntrega1797379201000` crea los métodos de entrega a domicilio que falten por nombre. Conserva los identificadores, precios y estados configurados previamente.

| Método | Tarifa | Plazo base | Envío gratis |
|---|---:|---|---|
| Despacho estándar | $3.000 | 3 a 5 días hábiles | Desde $50.000 de subtotal |
| Despacho express | $5.000 | 1 día hábil | Sin umbral |

Ambos admiten productos a temperatura ambiente, refrigerados y congelados. Inicialmente no tienen restricciones por comuna. Si la zona tiene plazos propios, estos prevalecen. Para ver los métodos activos usa `GET /metodos-entrega` sin sesión. Solo ADMIN puede incluir inactivos con `?incluirInactivos=true`. ADMIN puede cambiar las opciones desde `PATCH /metodos-entrega/{id}`.

Al revertir la migración se conservan los métodos para proteger configuraciones anteriores y pedidos asociados.

#### Eliminación de métodos de entrega y de pago

- `DELETE /metodos-entrega/{id}` requiere ADMIN. Si existen pedidos asociados responde 409. Para conservar el historial se puede desactivar el método con `PATCH` y `{"activo":false}`.
- `DELETE /metodos-pago/{id}` requiere ser titular. Si hay una suscripción activa o pausada que lo usa responde 409. Los métodos con pagos registrados se archivan.

Ambas operaciones responden 204 sin cuerpo al completarse. El cliente debe evitar leer JSON en esa respuesta.

### Cotización antes de iniciar sesión

`POST /metodos-entrega/cotizar` recibe, por ejemplo, `{"comuna":"Paine","items":[{"productoId":1,"cantidad":2}]}`. Devuelve tarifas y plazos para productos activos sin usar datos personales ni reservar stock. El beneficio personal de despacho se calcula al iniciar sesión en `POST /checkout/resumen`. El resumen y la confirmación mediante `POST /checkout` requieren JWT.

### Direcciones guardadas

Mis datos, checkout y suscripciones comparten `/direcciones`. Se conservan los ID anteriores. La API deja de exponer `/datos-despacho`.

- Usa `GET /direcciones` para listar y `POST /direcciones` para crear. Para consultar, editar y eliminar usa `GET`, `PATCH` y `DELETE` sobre `/direcciones/{id}` con el JWT del propietario.
- Envía `calle`, `numero` (texto), `comuna` y `region`. Puedes omitir `ciudad`, `depto`, `alias`, `nombreReceptor`, `telefono` e `instrucciones`. En PATCH, omitir conserva el valor y enviar null limpia esos textos opcionales.
- La primera dirección es predeterminada. Para encontrarla en la lista busca `esPredeterminado: true`. Para cambiarla envía `{"esPredeterminado":true}` por PATCH a la dirección elegida. Para editar la predeterminada utiliza su ID.
- DELETE devuelve 204. Si la dirección se usó en pedidos, queda archivada. Si está asociada a una suscripción activa o pausada, cambia la dirección de la suscripción antes de eliminarla (409).

### Flujo de compra

Usa el JWT del cliente durante todo el flujo y reemplaza los identificadores de ejemplo por los que devuelva la API.

1. Guarda una dirección en `POST /direcciones` y conserva su `id`.
2. Agrega unidades con `POST /carrito/items` y `{"itemId":1,"cantidad":2}`. Para fijar la cantidad utiliza `PATCH /carrito/items/{itemId}` con `{"cantidad":2}`. El carrito y el resumen de compra devuelven `cantidad` por línea. Para ordenar los ítems por cantidad usa `sortBy=cantidad`. Consulta el carrito con `GET /carrito`.
3. Envía `{"direccionId":1,"metodoEntregaId":1}` a `POST /checkout/resumen`. Revisa `problemas`, `puedeConfirmar`, `costoEnvio` y `total`. La consulta no reserva stock.
4. Usa solo tarjetas ficticias en `POST /tarjetas`. Prueba con `{"numero":"4242424242424242","cvv":"123","vencimiento":"12/35","nombre":"Ana Prueba"}`. Envía el `tokenPasarela` recibido a `POST /metodos-pago` y guarda el ID obtenido.
5. Envía `{"direccionId":1,"metodoEntregaId":1,"metodoPagoId":1}` a `POST /checkout`. Puedes incluir `datosFacturacion`. El campo `confirmacion.detalleEmail` dirige al historial. La compra no envía un correo automático. Con un pago aprobado recibes `pedido`, `pago` y `confirmacion`. Se descuenta el stock, se registra el despacho a domicilio y se vacía el carrito en la misma transacción.
6. Consulta `GET /historial-pedidos`, `GET /pedidos/{id}` y `GET /confirmacion-compra/{pedidoId}`. Para consultar los cambios de estado utiliza `GET /pedidos/{pedidoId}/estado/historial`.

La pasarela simula pagos. La tarjeta de prueba `4000000000000002` provoca un 402 al confirmar. El carrito conserva los productos y la compra no descuenta stock. Una cancelación admitida en `POST /pedidos/{pedidoId}/estado/cancelar` repone las unidades y deja el pago aprobado pendiente de reembolso.

La API usa los estados `PENDIENTE`, `CONFIRMADO`, `EN_PREPARACION`, `EN_DESPACHO`, `ENTREGADO` y `CANCELADO` en pedidos, filtros e historial. Los clientes pueden mostrar las etiquetas con espacios y tildes.

Un ADMIN puede crear pedidos manuales con `POST /pedidos` y avanzar un pedido confirmado mediante `PATCH /pedidos/{pedidoId}/estado`, enviando sucesivamente el campo `estado` con los valores `EN_PREPARACION`, `EN_DESPACHO` y `ENTREGADO`. El ranking de ventas excluye las unidades de pedidos pendientes y cancelados.

### 6.8. Suscripciones

Las consultas de planes son públicas. Crear, modificar o deshabilitar planes requiere un JWT de ADMIN. El campo `productosId` debe contener identificadores numéricos de productos existentes, sin repetir. El plan y sus productos se guardan en una transacción. La gestión de planes no realiza cobros recurrentes.

Los planes incluyen `productosMes`, `regalosKit`, `maxEntregas` y `topeDespachoExtra` (pesos por un despacho adicional al mes). El checkout aplica el beneficio automáticamente en la primera compra adicional con despacho a domicilio de costo positivo del mes calendario en Chile. El plan y la suscripción deben estar activos. Una pausa deja de regir al llegar la fecha de reanudación.

En Los malos pa' la fiesta se descuentan hasta $5.000. Un envío de $3.000 queda gratis y uno de $7.000 queda en $2.000. El resumen, el pedido y la confirmación informan `descuentoDespacho` en pesos. El descuento ya está aplicado en `costoEnvio` y `total`.

El resumen no reserva el beneficio. Al confirmar se recalcula dentro de la transacción. El uso es único por usuario y mes, aunque cambie de plan. Un pago rechazado o un envío ya gratuito no lo consume. Al cancelar el pedido se libera el uso de ese mes, sin acumularlo para otro mes. Los pedidos manuales de administración quedan fuera.

| Plan | Precio inicial | Productos al mes | Regalos | Entregas | Tope adicional |
|---|---:|---:|---:|---|---:|
| El picoteo | $29.990 | 4 | 1 | 1 | $0 |
| La mismísima sobremesa | $49.990 | 8 | 2 | 1 o 2 | $0 |
| Los malos pa' la fiesta | $69.990 | 12 | 3 | 1 o 2 | $5.000 |

La migración crea los planes faltantes sin asignar productos. En planes coincidentes solo actualiza las cuatro reglas. Conserva precio, estado y selección de productos. La lista `productosId` puede estar vacía hasta que ADMIN defina la selección. Para planes sin cantidad mensual configurada se suman las unidades asociadas.

#### Mi suscripción

La ruta `/usuarios/me/suscripcion` requiere el JWT de CLIENTE. La cuenta se obtiene del token. Cada cliente puede tener una suscripción activa o pausada.

| Método | Comportamiento |
|---|---|
| GET | Devuelve el plan con sus reglas, las preferencias y las fechas estimadas. Devuelve 404 si no hay suscripción vigente. |
| POST | Registra una suscripción y responde 201. Una segunda alta devuelve 409. |
| PATCH | Permite actualizar el plan, el kit, los días de entrega, la dirección o el medio de pago. Para cambiar de plan envía también las preferencias que deban cambiar según sus reglas. |
| DELETE | Cancela la suscripción y responde 204. Conserva el registro histórico y libera las referencias de dirección y pago. |

Ejemplo de alta para un plan con un regalo. Usa los IDs reales de `GET /suscripciones?activa=true`, `GET /direcciones` y `GET /metodos-pago`.

```json
{
  "planId": 1,
  "estiloKit": "casa",
  "regalos": ["Taza"],
  "diasEntrega": [12],
  "direccionId": 1,
  "metodoPagoId": 1
}
```

El estilo admite `picnic` o `casa`. Los regalos son nombres elegidos en la interfaz. La API valida su cantidad y formato. Los días del mes deben ser distintos y estar entre 1 y 31. El método de pago y la dirección deben pertenecer al cliente y estar activos. Mientras estén asociados, intentar eliminarlos devuelve 409.

Para pausar envía `{"estado":"pausada","pausaHasta":"2030-04-15"}` con una fecha futura. Para reactivar antes envía `{"estado":"activa"}`. Al llegar la fecha indicada, la API vuelve a mostrar la suscripción como activa según el calendario de Santiago. Durante la pausa, ambas fechas estimadas son `null`.

La próxima entrega se estima a partir del siguiente día elegido y el próximo cobro según el día del alta. En meses cortos se usa el último día disponible. Estas operaciones guardan preferencias sin generar pedidos, descontar stock ni ejecutar pagos.

## 7. Documentación de la API

La ruta `GET /` devuelve `{"servicio":"La Sobremesa API","estado":"ok"}` cuando NestJS responde. Esta consulta no comprueba la conexión a MySQL.

Abre [Swagger UI](http://localhost:3000/api) o consulta [OpenAPI en JSON](http://localhost:3000/api-json). Ajusta el puerto si cambiaste `API_HOST_PORT`. Las rutas del negocio parten de la raíz, por ejemplo [GET /productos](http://localhost:3000/productos).

### Swagger desplegado en AWS EC2

La dirección configurada para la documentación del entorno desplegado es:

[Swagger en producción](https://13-184-190-150.sslip.io/api)

Su disponibilidad depende de que la instancia y los contenedores estén en ejecución. Antes de la entrega, verifica que la URL responda y corresponda a la versión publicada.

Para probar endpoints protegidos:

1. Inicia sesión mediante el endpoint de autenticación para obtener un JWT.
2. Selecciona **Authorize** en Swagger e introduce el token correspondiente.
3. Ejecuta la solicitud con el rol que deseas verificar.

Swagger permite revisar rutas, parámetros, DTO, respuestas y códigos HTTP.

## 8. Ejecución en producción

El repositorio contempla `compose.prod.yaml` para ejecutar una imagen publicada en Docker Hub.

La aplicación y MySQL se ejecutan en contenedores independientes, utilizando un volumen persistente para almacenar los datos de la base de datos.

### 8.1. Construir y publicar la imagen

Reemplaza `tu-usuario` por tu cuenta antes de ejecutar los comandos. Inicia sesión en Docker Hub:

```bash
docker login
```

Construye la imagen desde la raíz del proyecto, utilizando una etiqueta de versión:

```bash
docker build -t tu-usuario/lasobremesa:2.0.3 .
```

Publica la imagen:

```bash
docker push tu-usuario/lasobremesa:2.0.3
```

Antes de publicar o desplegar, verifica que la imagen se haya construido desde el commit definitivo y que la etiqueta coincida con `package.json` y el tag de Git.

Configura en `.env` la imagen que deseas desplegar:

```dotenv
DOCKER_IMAGE=tu-usuario/lasobremesa:2.0.3
```

Si el repositorio de Docker Hub es privado, el servidor de producción deberá contar con la autenticación correspondiente.

### 8.2. Iniciar los servicios

En producción configura en el archivo privado `.env` las conexiones a MySQL, el secreto JWT, las cuentas administrativas, la imagen y `CORS_ORIGINS`. Indica los orígenes reales de las aplicaciones web separados por comas, con protocolo y puerto cuando corresponda, sin ruta ni barra final. En producción se rechaza `*`.

El navegador distingue `localhost` de `127.0.0.1`. Si el equipo accede al frontend de ambas formas en el puerto 5173, incluye ambos orígenes en el entorno de cada API que consume. Conserva también los demás orígenes autorizados. Este ejemplo corresponde al frontend local.

```dotenv
CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
```

Al cambiar el dominio, protocolo o puerto del frontend, revisa la lista y retira los orígenes que ya no se utilicen. Editar `.env.example` no actualiza el `.env` existente. Después de cambiar `.env`, recrea solo el servicio `api` con los archivos Compose del entorno.

Para diagnosticar un bloqueo, compara `window.location.origin` en el navegador con `Access-Control-Allow-Origin` en la respuesta de la API. Deben coincidir exactamente. El navegador puede bloquear la lectura incluso si el servidor responde 200.

El Compose base publica la API solo en la interfaz local del servidor. Para comprobar el servicio sin HTTPS en un entorno aislado:

```bash
docker compose -f compose.prod.yaml up -d
```

#### Servidor EC2 con certificado existente

En el despliegue HTTPS directo deja `TRUSTED_PROXY_IP` vacío. Si Nginx termina HTTPS, asigna a esa variable únicamente la IPv4 fija del proxy en la red privada de la API. Nginx debe sobrescribir `X-Forwarded-For` con `$remote_addr`. Así el límite de peticiones se aplica por cliente. En ese modo la API debe quedar sin puertos públicos.

Usa Docker Compose 2.24.4 o superior para admitir `!override`. Mantén el mismo directorio y nombre de proyecto para usar los volúmenes actuales. Copia los dos archivos Compose, `acme/server.mjs` y `scripts/preparar-permisos.sh` y `scripts/renew-certificates.sh`. El archivo privado del servidor debe incluir `DOMAIN`, la imagen y las variables SMTP si se quiere habilitar el correo. El puerto HTTPS se fija en 443 y sustituye al puerto HTTP local.

Antes del primer cambio al usuario `node`, confirma que la imagen está disponible y que el certificado de `DOMAIN` ya existe en el volumen. El script prepara las imágenes existentes y permite al grupo de la API leer la clave y la cadena del dominio. La aplicación monta los certificados en solo lectura.

```bash
docker compose -f compose.prod.yaml -f compose.https.yaml config --quiet &&
docker compose -f compose.prod.yaml -f compose.https.yaml pull api &&
sh scripts/preparar-permisos.sh &&
docker compose -f compose.prod.yaml -f compose.https.yaml up -d --no-deps acme api
```

Verifica los dos usuarios, los puertos y el acceso HTTPS después del cambio. El contenedor ACME escucha en 8080 y se publica en el puerto 80. El cliente Certbot permanece bajo el perfil `certificates`. Comprueba que el temporizador de renovación existente invoque `/opt/lasobremesa/scripts/renew-certificates.sh` desde el host. Evita duplicar la tarea. El script usa el bloqueo compartido con el despliegue y ejecuta Certbot. Tras renovar, ajusta los permisos, reinicia solo la API y comprueba HTTPS. Si la recarga falla, conserva la marca para reintentar. Para verificar el desafío sin renovar el certificado real, ejecuta `docker compose -f compose.prod.yaml -f compose.https.yaml run --rm --no-deps certbot renew --dry-run`.

```bash
docker compose -f compose.prod.yaml -f compose.https.yaml ps
docker compose -f compose.prod.yaml -f compose.https.yaml exec api id
docker compose -f compose.prod.yaml -f compose.https.yaml exec acme id
```

#### API y Web compartiendo EC2

Para este modo copia también `compose.proxy.yaml`, el directorio `nginx/` y `scripts/exportar-tls.sh` al servidor. El modo con proxy agrega `-f compose.proxy.yaml` después de los dos archivos anteriores. Usa siempre los tres archivos mientras esté activo. La API conserva su dominio y las rutas existentes. La Web usa el prefijo `lasobremesa.`. El dominio anterior con `www.` redirige por HTTPS (307) y conserva la ruta y los parámetros. Los dos orígenes están autorizados durante la transición. Define `FRONT_IMAGE` con la referencia completa de una imagen de Nginx que contenga el sitio compilado en `/usr/share/nginx/html`. Para la entrega utiliza la imagen de GHCR identificada con `entrega-final`. La URL base de la API se incorpora al compilar el sitio, sin barra final.

El servicio ACME mantiene el puerto 80. Certbot mantiene el certificado de la API bajo `DOMAIN`. El certificado web se guarda bajo `www.DOMAIN` y debe cubrir `www.DOMAIN` y `lasobremesa.DOMAIN` antes de activar el cambio. Ambos nombres deben resolver al servidor. Ejecuta `sh scripts/exportar-tls.sh "$DOMAIN"` con el dominio real de la API antes de iniciar el proxy. Solo Nginx monta las copias de los dos certificados y sus claves en modo de lectura. El temporizador usa la marca local `.proxy-activo` para recargar Nginx después de renovar. Retira la marca al volver a HTTPS directo.

El proxy publica 443 y usa la dirección fija `172.30.244.2` en la red de la API. La API usa `172.30.244.3` en esa red. Confirma que la subred `172.30.244.0/28` esté libre. La Web se ejecuta sin privilegios en una red aislada y escucha en 8080 con la configuración de este repositorio. El proxy conserva las rutas de Swagger e imágenes. Permite hasta 8 MiB por petición y la API valida cada archivo. Compose agrega el origen HTTPS de la Web a CORS.

Para verificar el despliegue, abre la Web por HTTPS, recarga una ruta interna y comprueba que el catálogo obtiene productos de la API. Verifica también el acceso a Swagger en el dominio de la API.

### 8.3. Migraciones en producción

El servicio `api` ejecuta automáticamente las migraciones pendientes antes de iniciar NestJS.

El comando configurado en `compose.prod.yaml` es:

```bash
npm run migration:run:prod
```

Este comando utiliza la configuración compilada de TypeORM:

```text
dist/db/typeorm.config.js
```

Una vez finalizadas correctamente las migraciones, se ejecuta:

```bash
npm run start:prod
```

De esta forma, el inicio de la aplicación depende de que las migraciones terminen correctamente.

Entre las migraciones utilizadas en producción se incluyen:

- Normalización de roles de usuarios.
- Creación de administradores iniciales.
- Integración de compras y carga inicial de los métodos de entrega.

Las migraciones ya aplicadas quedan registradas en la tabla `migrations` y no se vuelven a ejecutar durante los siguientes despliegues.

El servicio MySQL utiliza el volumen persistente `mysql_prod_data`, por lo que actualizar o recrear el contenedor de la API no elimina los datos almacenados.

**Importante:** no utilices `docker compose down -v` en producción, ya que esta opción elimina los volúmenes administrados por Docker Compose.

Antes de ejecutar migraciones que modifiquen estructuras o datos existentes, se recomienda contar con un respaldo de la base de datos.

### 8.4. Verificación del despliegue

Después de actualizar la aplicación, comprueba el estado de los contenedores:

```bash
docker compose -f compose.prod.yaml ps
```

### Trazabilidad de peticiones

Pino escribe registros JSON en la consola y en `/app/logs`. Los volúmenes `logs_dev` y `logs_prod` conservan los archivos al recrear la API. `pino-roll` abre un archivo cada día y también al alcanzar 10 MB. Docker limita su propia salida a tres archivos de 10 MB por contenedor. Este límite no elimina los archivos del volumen.

La API devuelve `x-request-id`. Acepta entre 1 y 64 letras ASCII, números, guiones o guiones bajos. Si falta o es inválido, genera un UUID. Usa un identificador opaco, sin datos personales. Busca el valor en `requestId` para relacionar la entrada y la salida.

```bash
docker compose -f compose.dev.yaml exec api ls -lh /app/logs
docker compose -f compose.dev.yaml exec api sh -c 'grep "demo-131" /app/logs/*.log'
```

Para reproducir el ejemplo, envía `GET /categorias` desde Swagger con `x-request-id` igual a `demo-131`. Para producción usa `-f compose.prod.yaml -f compose.https.yaml` en lugar de `-f compose.dev.yaml`.

La entrada muestra el método y enmascara los campos conocidos del cuerpo con `***`. Se omiten los demás campos, encabezados, parámetros reales y consultas. La salida incluye plantilla de ruta, estado HTTP y duración en milisegundos. Si el analizador rechaza el JSON antes de llegar a Pino, el filtro registra el rechazo con el mismo identificador.

Los registros usan fecha UTC completa. El nivel es `info` (30) para solicitudes normales, `warn` (40) para respuestas 4xx y `error` (50) para fallos 5xx.

El campo `error` de la respuesta usa códigos estables. Los clientes pueden mostrar `message` y usar `statusCode` para decidir el flujo.

| HTTP | Código |
| --- | --- |
| 400 | `VALIDATION_ERROR` |
| 401 | `UNAUTHORIZED` |
| 403 | `FORBIDDEN` |
| 404 | `NOT_FOUND` |
| 409 | `CONFLICT` |
| 413 | `PAYLOAD_TOO_LARGE` |
| 415 | `UNSUPPORTED_MEDIA_TYPE` |
| 429 | `TOO_MANY_REQUESTS` |
| Otros 4xx | `HTTP_ERROR` |
| 5xx | `INTERNAL_SERVER_ERROR` |

**Importante:** no cargues los seeds de desarrollo en producción. Verifica las migraciones, las variables de entorno y los secretos antes de publicar una nueva versión.

## 9. Estructura del proyecto

La estructura principal del proyecto es la siguiente:

```text
.
├── src/
│   ├── autenticacion/
│   ├── usuarios/
│   ├── roles/
│   ├── registro/
│   ├── productos/
│   ├── categorias/
│   ├── proveedores/
│   ├── stock/
│   ├── favoritos/
│   ├── carrito/
│   ├── items-carrito/
│   ├── pedidos/
│   ├── checkout/
│   ├── direcciones/
│   ├── resenas/
│   ├── suscripciones/
│   ├── common/
│   └── ...
├── db/
│   ├── migrations/
│   ├── seeds/
│   │   └── seed-desarrollo.ts
│   └── typeorm.config.ts
├── docs/
│   ├── mer.md
│   ├── script.sql
│   └── ...
├── compose.dev.yaml
├── compose.prod.yaml
├── Dockerfile
├── .env.example
├── nest-cli.json
└── package.json
```

El directorio `db/migrations/` contiene las migraciones de TypeORM utilizadas para crear y actualizar el esquema.

El directorio `db/seeds/` contiene los datos de prueba para desarrollo.

El directorio `docs/` contiene documentación complementaria del proyecto, incluido el modelo entidad-relación.

El CLI de NestJS está configurado con `"generateOptions": { "spec": false }` para evitar la generación automática de archivos `*.spec.ts`. Esto no impide agregar pruebas manualmente cuando se requieran.

## 10. Flujo de trabajo

El equipo utiliza **Git y GitHub** con ramas y Pull Requests.

- `main`: rama principal del proyecto.
- `develop`: rama de integración.
- Ramas de trabajo: `feature/`, `fix/`, `docs/` y `chore/`, según la tarea.

Flujo habitual:

1. Actualizar `develop` desde el remoto.
2. Crear una rama específica para la tarea.
3. Implementar y verificar los cambios.
4. Registrar commits en español con verbo en infinitivo y prefijo `feat:`, `fix:`, `docs:` o `chore:` según corresponda.
5. Publicar la rama y abrir un Pull Request hacia `develop`.
6. Revisar y resolver observaciones antes de integrar.

No se deben incorporar cambios directamente a ramas protegidas fuera del proceso de revisión del equipo.

## 11. Estado del proyecto

El backend incluye registro y perfil, autenticación JWT, administración por roles, productos, categorías, proveedores, imágenes, inventario, favoritos personales, destacados de tienda y reseñas. El catálogo admite filtros, ordenamiento y paginación opcional.

### Cambios de integración en 2.0.0

- La recuperación usa `POST /recuperaciones-contrasena` para solicitar el código y `PATCH /recuperaciones-contrasena` para cambiar la contraseña.
- El carrito usa `cantidad` en lugar de `quantity`. Se mantiene `itemId`.
- Las direcciones de entrega se gestionan en `/direcciones`. El checkout conserva `direccionId`.
- Los tipos de conservación y los estados de pedido se expresan en mayúsculas, sin espacios ni tildes.
- La eliminación correcta de métodos de pago y de entrega devuelve 204 sin cuerpo.
- El inventario y los seguimientos se consultan en `/productos/{productoId}/stock` y `/despachos/{despachoId}/seguimientos`. Los rankings usan `/productos?orden=ventas` y `/categorias?orden=productos`.

Las migraciones actualizan los datos de conservación y agregan el soporte para los planes mensuales, suscripciones de usuario, beneficio de despacho, fechas de reseñas, direcciones, imágenes y fichas de productos. Antes del despliegue respalda MySQL y coordina la actualización de los clientes. Comprueba la versión publicada en `info.version` de `/api-json`.

## 12. Contacto

Proyecto desarrollado por el equipo de LaSobremesa en el marco del bootcamp de backend de la Universidad de Chile.

**Repositorio:** [bootcamp-uchile-2026/grupo-4-backend](https://github.com/bootcamp-uchile-2026/grupo-4-backend)

- **Camilo Díaz:** camilo.cdh.dev@gmail.com — [camilo-cdh](https://github.com/camilo-cdh)
- **Joaquín Pérez:** jperezoyarce@gmail.com — [jota-pe-ge](https://github.com/jota-pe-ge)
