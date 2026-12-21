# Modelo entidad-relación — LaSobremesa

Modelo relacional de LaSobremesa. El diagrama refleja el esquema definido en `script.sql` y las modificaciones aplicadas mediante migraciones TypeORM, incluidos los datos de registro, la ubicación de proveedores, las imágenes, los pagos y el seguimiento de pedidos.

```mermaid
erDiagram
    roles {
        INT id PK
        VARCHAR_30 nombre UK
    }
    usuarios {
        INT id PK
        VARCHAR_100 nombre
        VARCHAR_100 apellido
        VARCHAR_190 email UK
        VARCHAR_30 telefono
        VARCHAR_10 rut UK
        DATE fecha_nacimiento
        VARCHAR_255 imagen
        VARCHAR_255 password_hash
        INT rol_id FK
        BOOLEAN email_verificado
        TIMESTAMP creado_en
    }
    categorias {
        INT id PK
        VARCHAR_120 nombre UK
        VARCHAR_500 descripcion
        VARCHAR_255 imagen
    }
    proveedores {
        INT id PK
        VARCHAR_150 nombre
        TEXT descripcion
        VARCHAR_190 email UK
        VARCHAR_30 telefono
        VARCHAR_150 origen
        VARCHAR_100 comuna
        VARCHAR_100 region
        INT usuario_id FK, UK
    }
    productos {
        INT id PK
        INT categoria_id FK
        INT proveedor_id FK
        VARCHAR_180 nombre
        TEXT descripcion
        TEXT ingredientes
        TEXT valor_nutricional
        VARCHAR_50 tipo_conservacion
        DATE fecha_vencimiento
        DATE fecha_elaboracion
        VARCHAR_60 lote
        VARCHAR_80 formato
        VARCHAR_500 nota
        DECIMAL_12_2 precio
        DECIMAL_5_2 descuento
        INT stock_cantidad
        INT stock_minimo
        BOOLEAN favorito
        BOOLEAN activo
    }
    producto_perfil_sensorial {
        INT producto_id PK, FK
        SMALLINT posicion PK
        VARCHAR_80 nombre
        TINYINT nivel
        VARCHAR_180 texto
    }
    producto_acompanamientos {
        INT producto_id PK, FK
        SMALLINT posicion PK
        VARCHAR_120 nombre
    }
    imagenes {
        INT id PK
        INT producto_id FK
        INT proveedor_id FK
        VARCHAR_255 nombre
        VARCHAR_500 ruta
        VARCHAR_100 mime_type
        BIGINT tamano
        BOOLEAN es_principal
        TIMESTAMP creado_en
    }
    direcciones {
        INT id PK
        VARCHAR_50 alias
        BOOLEAN activa
        INT usuario_id FK
        VARCHAR_150 nombre_receptor
        VARCHAR_30 telefono
        VARCHAR_180 calle
        VARCHAR_30 numero
        VARCHAR_120 comuna
        VARCHAR_30 depto
        VARCHAR_120 ciudad
        VARCHAR_120 region
        TEXT instrucciones
        BOOLEAN es_predeterminada
    }
    carritos {
        INT id PK
        INT usuario_id FK, UK
        TIMESTAMP creado_en
    }
    carrito_items {
        INT id PK
        INT carrito_id FK
        INT producto_id FK
        INT cantidad
    }
    metodos_entrega {
        INT id PK
        VARCHAR_255 descripcion
        VARCHAR_30 tipo
        DECIMAL_12_2 costo_gratis_desde
        SMALLINT dias_estimados_min
        SMALLINT dias_estimados_max
        TEXT tipos_conservacion
        TEXT comunas_cobertura
        BOOLEAN activo
        VARCHAR_120 nombre UK
        DECIMAL_12_2 precio
    }
    pedidos {
        INT id PK
        DECIMAL_12_2 costo_envio
        DECIMAL_12_2 descuento_despacho
        CHAR_7 mes_beneficio
        INT usuario_id FK
        INT direccion_id FK
        INT metodo_entrega_id FK
        ENUM estado
        DECIMAL_12_2 total
        TIMESTAMP creado_en
    }
    pedido_items {
        INT id PK
        INT pedido_id FK
        INT producto_id FK
        VARCHAR_180 nombre_producto
        DECIMAL_12_2 precio_unitario
        INT cantidad
        DECIMAL_12_2 subtotal
    }
    historial_estados_pedido {
        INT id PK
        VARCHAR_30 estado_anterior
        INT usuario_id FK
        VARCHAR_255 comentario
        INT pedido_id FK
        VARCHAR_30 estado
        TIMESTAMP fecha
    }
    zonas_despacho {
        INT id PK
        TEXT comunas
        BOOLEAN activa
        VARCHAR_120 nombre UK
    }
    tiempos_entrega {
        INT id PK
        INT zona_id FK, UK
        SMALLINT dias_minimo
        SMALLINT dias_maximo
    }
    despachos {
        INT id PK
        DATE fecha_estimada_entrega
        INT pedido_id FK, UK
        INT zona_id FK
        VARCHAR_40 estado
        VARCHAR_120 codigo_seguimiento
    }
    seguimientos_despacho {
        INT id PK
        INT despacho_id FK
        VARCHAR_40 estado
        TEXT detalle
        TIMESTAMP fecha
    }
    resenas {
        INT id PK
        INT usuario_id FK
        INT producto_id FK
        VARCHAR_180 titulo
        TINYINT estrellas
        TEXT detalle
        TIMESTAMP fecha_creacion
    }
    favoritos {
        INT usuario_id PK, FK
        INT producto_id PK, FK
    }
    suscripciones {
        INT id PK
        VARCHAR_150 nombre
        TEXT descripcion
        DECIMAL_12_2 precio
        INT productos_mes
        TINYINT regalos_kit
        TINYINT max_entregas
        INT tope_despacho_extra
        BOOLEAN activa
    }
    suscripcion_productos {
        INT suscripcion_id PK, FK
        INT producto_id PK, FK
        INT cantidad
    }
    suscripciones_usuarios {
        INT id PK
        INT usuario_id FK
        INT suscripcion_id FK
        TIMESTAMP fecha_inicio
        VARCHAR_30 estado
        INT direccion_id FK
        INT metodo_pago_id FK
        VARCHAR_12 estilo_kit
        JSON regalos
        JSON dias_entrega
        DATE pausa_hasta
    }
    metodos_pago {
        INT id PK
        VARCHAR_50 alias
        VARCHAR_100 titular
        BOOLEAN activo
        INT usuario_id FK
        VARCHAR_80 proveedor_pago
        VARCHAR_255 token_referencia
        VARCHAR_40 marca
        CHAR_4 ultimos_cuatro
        TINYINT vencimiento_mes
        SMALLINT vencimiento_anio
        BOOLEAN es_predeterminado
    }
    pagos {
        INT id PK
        INT pedido_id FK
        INT metodo_pago_id FK
        DECIMAL_12_2 monto
        VARCHAR_40 estado
        VARCHAR_190 referencia_externa
        TIMESTAMP creado_en
    }
    datos_facturacion {
        INT id PK
        INT pedido_id FK, UK
        VARCHAR_180 razon_social
        VARCHAR_20 rut
        VARCHAR_180 giro
        TEXT direccion
    }
    tokens_recuperacion {
        INT id PK
        INT usuario_id FK
        VARCHAR_255 token_hash
        VARCHAR_16 finalidad
        CHAR_64 huella
        DATETIME expira_en
        DATETIME usado_en
    }

    roles ||--o{ usuarios : "rol_id"
    usuarios |o--o| proveedores : "usuario_id"
    categorias ||--o{ productos : "categoria_id"
    proveedores ||--o{ productos : "proveedor_id"
    productos ||--o{ producto_perfil_sensorial : "producto_id"
    productos ||--o{ producto_acompanamientos : "producto_id"
    productos |o--o{ imagenes : "producto_id"
    proveedores |o--o{ imagenes : "proveedor_id"
    usuarios ||--o{ direcciones : "usuario_id"
    usuarios ||--o| carritos : "usuario_id"
    carritos ||--o{ carrito_items : "carrito_id"
    productos ||--o{ carrito_items : "producto_id"
    usuarios ||--o{ pedidos : "usuario_id"
    direcciones ||--o{ pedidos : "direccion_id"
    metodos_entrega |o--o{ pedidos : "metodo_entrega_id"
    pedidos ||--o{ pedido_items : "pedido_id"
    productos ||--o{ pedido_items : "producto_id"
    usuarios |o--o{ historial_estados_pedido : "usuario_id"
    zonas_despacho ||--o| tiempos_entrega : "zona_id"
    pedidos ||--o{ historial_estados_pedido : "pedido_id"
    pedidos ||--o| despachos : "pedido_id"
    zonas_despacho |o--o{ despachos : "zona_id"
    despachos ||--o{ seguimientos_despacho : "despacho_id"
    usuarios ||--o{ resenas : "usuario_id"
    productos ||--o{ resenas : "producto_id"
    usuarios ||--o{ favoritos : "usuario_id"
    productos ||--o{ favoritos : "producto_id"
    suscripciones ||--o{ suscripcion_productos : "suscripcion_id"
    productos ||--o{ suscripcion_productos : "producto_id"
    direcciones |o--o{ suscripciones_usuarios : "direccion_id"
    metodos_pago |o--o{ suscripciones_usuarios : "metodo_pago_id"
    usuarios ||--o{ suscripciones_usuarios : "usuario_id"
    suscripciones ||--o{ suscripciones_usuarios : "suscripcion_id"
    usuarios ||--o{ metodos_pago : "usuario_id"
    pedidos ||--o{ pagos : "pedido_id"
    metodos_pago |o--o{ pagos : "metodo_pago_id"
    pedidos ||--o| datos_facturacion : "pedido_id"
    usuarios ||--o{ tokens_recuperacion : "usuario_id"
```

## Correspondencia con la API

| Tabla y columnas | Uso |
| --- | --- |
| `usuarios.rut`, `fecha_nacimiento` | El registro exige ambos datos. Las cuentas anteriores pueden conservar valores nulos. El RUT normalizado es único. |
| `proveedores.origen`, `comuna`, `region` | Ubicación opcional del productor. |
| `productos.stock_cantidad`, `stock_minimo` | La API devuelve `stock` y calcula `disponible` cuando la cantidad es mayor que cero. El mínimo es un umbral de inventario. |
| `productos.favorito` | La API lo presenta como `destacado`. Solo el administrador cambia esta selección de la tienda. |
| `favoritos` | La clave compuesta impide que un usuario repita un producto en su lista. |
| `pedidos.mes_beneficio` | Único por usuario y mes (AAAA-MM). Vale NULL si no se usó o se canceló. Se conserva el importe descontado. |
| `pedidos.costo_envio` | El total del pedido incluye el despacho. El pago aprobado lleva el pedido a `CONFIRMED`. |
| `historial_estados_pedido` | Conserva la transición, el usuario que la realizó, la fecha y el comentario. |
| `metodos_entrega`, `zonas_despacho`, `tiempos_entrega` | Costos, cobertura y plazos por zona. |
| `resenas` | Se exige que el producto figure en un pedido entregado al autor. El par usuario y producto es único. Se calculan `valoracion` y `cantidadResenas` a partir de estrellas enteras del 1 al 5. |

## Convenciones

- Las relaciones se implementan mediante claves foráneas, no mediante listas de identificadores.
- `roles` contiene los roles fijos `CLIENTE`, `ADMIN` y `PROVEEDOR`.
- `usuarios.rol_id` es una clave foránea obligatoria que referencia `roles.id`.
- Un rol puede estar asociado a múltiples usuarios, pero cada usuario tiene exactamente un rol.
- `roles.nombre` tiene una restricción de unicidad.
- `carrito_items` y `pedido_items` representan los productos asociados a carritos y pedidos.
- `suscripcion_productos` utiliza una clave primaria compuesta.
- Los métodos de pago almacenan referencias tokenizadas; no se guarda el CVV.
- `imagenes` almacena las rutas y los metadatos de las imágenes asociadas a productos y proveedores.
- Un producto o proveedor puede tener múltiples imágenes.
- Cada imagen pertenece exclusivamente a un producto o a un proveedor, mediante la restricción `CHK_imagenes_propietario`.
- `imagenes.es_principal` identifica la imagen destacada. La aplicación controla que exista como máximo una imagen principal por producto o proveedor.
- Los archivos físicos se almacenan en `/uploads`, utilizando volúmenes persistentes de Docker.
- Las cardinalidades representan las restricciones SQL, no necesariamente todas las reglas de negocio.

### Códigos de correo

La migración `ProtegerTokensCorreo1797465600000` invalida los códigos anteriores. La tabla `tokens_recuperacion` distingue recuperación y verificación mediante `finalidad`. Guarda el hash del código y una huella de la cuenta que cambia al modificar el correo o la contraseña.
