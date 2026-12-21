-- Esquema de referencia. Las migraciones de db/migrations administran la base de datos.
CREATE TABLE roles (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(30) NOT NULL UNIQUE
);

INSERT INTO roles (id, nombre) VALUES
    (1, 'CLIENTE'),
    (2, 'ADMIN'),
    (3, 'PROVEEDOR');

CREATE TABLE usuarios (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    apellido VARCHAR(100) NOT NULL,
    email VARCHAR(190) NOT NULL UNIQUE,
    telefono VARCHAR(30),
    rut VARCHAR(10),
    fecha_nacimiento DATE,
    imagen VARCHAR(255) NULL,
    UNIQUE INDEX uq_usuarios_rut (rut),
    password_hash VARCHAR(255) NOT NULL,
    rol_id INT UNSIGNED NOT NULL,
    email_verificado BOOLEAN NOT NULL DEFAULT FALSE,
    creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT FK_usuarios_roles
        FOREIGN KEY (rol_id) REFERENCES roles(id)
);


CREATE TABLE categorias (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(120) NOT NULL UNIQUE,
    descripcion VARCHAR(500) NULL,
    imagen VARCHAR(255) NULL
);

CREATE TABLE proveedores (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(150) NOT NULL,
    descripcion TEXT,
    email VARCHAR(190) UNIQUE,
    telefono VARCHAR(30),
    origen VARCHAR(150),
    comuna VARCHAR(100),
    region VARCHAR(100),
    usuario_id INT UNSIGNED NULL UNIQUE,
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
);

CREATE TABLE productos (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    categoria_id INT UNSIGNED NOT NULL,
    proveedor_id INT UNSIGNED NOT NULL,
    nombre VARCHAR(180) NOT NULL,
    descripcion TEXT,
    ingredientes TEXT,
    valor_nutricional TEXT,
    tipo_conservacion VARCHAR(50),
    fecha_vencimiento DATE NULL,
    lote VARCHAR(60) NULL,
    fecha_elaboracion DATE NULL,
    formato VARCHAR(80) NULL,
    nota VARCHAR(500) NULL,
    precio DECIMAL(12,2) NOT NULL,
    descuento DECIMAL(5,2) NOT NULL DEFAULT 0,
    stock_cantidad INT UNSIGNED NOT NULL DEFAULT 0,
    stock_minimo INT UNSIGNED NOT NULL DEFAULT 0,
    favorito BOOLEAN NOT NULL DEFAULT FALSE,
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    FOREIGN KEY (categoria_id) REFERENCES categorias(id),
    FOREIGN KEY (proveedor_id) REFERENCES proveedores(id),
    CHECK (precio >= 0),
    CHECK (descuento BETWEEN 0 AND 100)
);


CREATE TABLE producto_perfil_sensorial (
    producto_id INT UNSIGNED NOT NULL,
    posicion SMALLINT UNSIGNED NOT NULL,
    nombre VARCHAR(80) NOT NULL,
    nivel TINYINT UNSIGNED NOT NULL CHECK (nivel BETWEEN 1 AND 5),
    texto VARCHAR(180) NOT NULL,
    PRIMARY KEY (producto_id, posicion),
    FOREIGN KEY (producto_id) REFERENCES productos(id) ON DELETE CASCADE
);

CREATE TABLE producto_acompanamientos (
    producto_id INT UNSIGNED NOT NULL,
    posicion SMALLINT UNSIGNED NOT NULL,
    nombre VARCHAR(120) NOT NULL,
    PRIMARY KEY (producto_id, posicion),
    FOREIGN KEY (producto_id) REFERENCES productos(id) ON DELETE CASCADE
);

CREATE TABLE imagenes (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    producto_id INT UNSIGNED NULL,
    proveedor_id INT UNSIGNED NULL,
    nombre VARCHAR(255) NOT NULL,
    ruta VARCHAR(500) NOT NULL,
    mime_type VARCHAR(100) NULL,
    tamano BIGINT UNSIGNED NULL,
    es_principal BOOLEAN NOT NULL DEFAULT FALSE,
    creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT FK_imagenes_productos
        FOREIGN KEY (producto_id)
        REFERENCES productos(id)
        ON DELETE CASCADE,

    CONSTRAINT FK_imagenes_proveedores
        FOREIGN KEY (proveedor_id)
        REFERENCES proveedores(id)
        ON DELETE CASCADE,

    CONSTRAINT CHK_imagenes_propietario
        CHECK (
            (producto_id IS NOT NULL AND proveedor_id IS NULL)
            OR
            (producto_id IS NULL AND proveedor_id IS NOT NULL)
        )
) ENGINE=InnoDB;


CREATE TABLE direcciones (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    alias VARCHAR(50) NULL,
    activa BOOLEAN NOT NULL DEFAULT TRUE,
    usuario_id INT UNSIGNED NOT NULL,
    nombre_receptor VARCHAR(150),
    telefono VARCHAR(30),
    calle VARCHAR(180) NOT NULL,
    numero VARCHAR(30) NOT NULL,
    comuna VARCHAR(120) NOT NULL,
    depto VARCHAR(30) NULL,
    ciudad VARCHAR(120) NULL,
    region VARCHAR(120) NOT NULL,
    instrucciones TEXT,
    es_predeterminada BOOLEAN NOT NULL DEFAULT FALSE,
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
);

CREATE TABLE carritos (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    usuario_id INT UNSIGNED NOT NULL UNIQUE,
    creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
);

CREATE TABLE carrito_items (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    carrito_id INT UNSIGNED NOT NULL,
    producto_id INT UNSIGNED NOT NULL,
    cantidad INT UNSIGNED NOT NULL,
    UNIQUE (carrito_id, producto_id),
    FOREIGN KEY (carrito_id) REFERENCES carritos(id) ON DELETE CASCADE,
    FOREIGN KEY (producto_id) REFERENCES productos(id),
    CHECK (cantidad > 0)
);

CREATE TABLE metodos_entrega (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    descripcion VARCHAR(255) NULL,
    tipo VARCHAR(30) NOT NULL DEFAULT 'DOMICILIO',
    costo_gratis_desde DECIMAL(12,2) NULL,
    dias_estimados_min SMALLINT UNSIGNED NOT NULL DEFAULT 1,
    dias_estimados_max SMALLINT UNSIGNED NOT NULL DEFAULT 3,
    tipos_conservacion TEXT NULL,
    comunas_cobertura TEXT NULL,
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    nombre VARCHAR(120) NOT NULL UNIQUE,
    precio DECIMAL(12,2) NOT NULL DEFAULT 0
);

CREATE TABLE pedidos (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    costo_envio DECIMAL(12,2) NOT NULL DEFAULT 0,
    descuento_despacho DECIMAL(12,2) NOT NULL DEFAULT 0,
    mes_beneficio CHAR(7) NULL,
    usuario_id INT UNSIGNED NOT NULL,
    direccion_id INT UNSIGNED NOT NULL,
    metodo_entrega_id INT UNSIGNED NULL,
    estado ENUM('PENDING','CONFIRMED','PREPARING','SHIPPED','DELIVERED','CANCELLED') NOT NULL DEFAULT 'PENDING',
    total DECIMAL(12,2) NOT NULL DEFAULT 0,
    creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id),
    FOREIGN KEY (direccion_id) REFERENCES direcciones(id),
    FOREIGN KEY (metodo_entrega_id) REFERENCES metodos_entrega(id),
    UNIQUE KEY uq_pedido_beneficio (usuario_id, mes_beneficio)
);

CREATE TABLE pedido_items (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    pedido_id INT UNSIGNED NOT NULL,
    producto_id INT UNSIGNED NOT NULL,
    nombre_producto VARCHAR(180) NOT NULL,
    precio_unitario DECIMAL(12,2) NOT NULL,
    cantidad INT UNSIGNED NOT NULL,
    subtotal DECIMAL(12,2) NOT NULL,
    FOREIGN KEY (pedido_id) REFERENCES pedidos(id),
    FOREIGN KEY (producto_id) REFERENCES productos(id),
    CHECK (cantidad > 0)
);

CREATE TABLE historial_estados_pedido (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    estado_anterior VARCHAR(30) NULL,
    usuario_id INT UNSIGNED NULL,
    comentario VARCHAR(255) NULL,
    pedido_id INT UNSIGNED NOT NULL,
    estado VARCHAR(30) NOT NULL,
    fecha TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT FK_historial_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id),
    FOREIGN KEY (pedido_id) REFERENCES pedidos(id)
);

CREATE TABLE zonas_despacho (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    comunas TEXT NULL,
    activa BOOLEAN NOT NULL DEFAULT TRUE,
    nombre VARCHAR(120) NOT NULL UNIQUE
);

CREATE TABLE tiempos_entrega (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    zona_id INT UNSIGNED NOT NULL UNIQUE,
    dias_minimo SMALLINT UNSIGNED NOT NULL,
    dias_maximo SMALLINT UNSIGNED NOT NULL,
    CONSTRAINT FK_tiempo_zona FOREIGN KEY (zona_id) REFERENCES zonas_despacho(id) ON DELETE CASCADE,
    CHECK (dias_maximo >= dias_minimo)
);

CREATE TABLE despachos (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    fecha_estimada_entrega DATE NULL,
    pedido_id INT UNSIGNED NOT NULL UNIQUE,
    zona_id INT UNSIGNED NULL,
    estado VARCHAR(40) NOT NULL,
    codigo_seguimiento VARCHAR(120) NULL,
    FOREIGN KEY (pedido_id) REFERENCES pedidos(id),
    FOREIGN KEY (zona_id) REFERENCES zonas_despacho(id)
);

CREATE TABLE seguimientos_despacho (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    despacho_id INT UNSIGNED NOT NULL,
    estado VARCHAR(40) NOT NULL,
    detalle TEXT,
    fecha TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (despacho_id) REFERENCES despachos(id)
);

CREATE TABLE resenas (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    usuario_id INT UNSIGNED NOT NULL,
    producto_id INT UNSIGNED NOT NULL,
    titulo VARCHAR(180) NOT NULL,
    estrellas TINYINT UNSIGNED NOT NULL,
    detalle TEXT,
    fecha_creacion TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (usuario_id,producto_id),
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id),
    FOREIGN KEY (producto_id) REFERENCES productos(id),
    CHECK (estrellas BETWEEN 1 AND 5)
);

CREATE TABLE favoritos (
    usuario_id INT UNSIGNED NOT NULL,
    producto_id INT UNSIGNED NOT NULL,
    PRIMARY KEY (usuario_id,producto_id),
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id),
    FOREIGN KEY (producto_id) REFERENCES productos(id)
);

CREATE TABLE suscripciones (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(150) NOT NULL,
    descripcion TEXT,
    precio DECIMAL(12,2) NOT NULL,
    productos_mes INT UNSIGNED NULL,
    regalos_kit TINYINT UNSIGNED NOT NULL DEFAULT 0,
    max_entregas TINYINT UNSIGNED NOT NULL DEFAULT 1,
    tope_despacho_extra INT UNSIGNED NOT NULL DEFAULT 0,
    activa BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE suscripcion_productos (
    suscripcion_id INT UNSIGNED NOT NULL,
    producto_id INT UNSIGNED NOT NULL,
    cantidad INT UNSIGNED NOT NULL DEFAULT 1,
    PRIMARY KEY (suscripcion_id,producto_id),
    FOREIGN KEY (suscripcion_id) REFERENCES suscripciones(id) ON DELETE CASCADE,
    FOREIGN KEY (producto_id) REFERENCES productos(id)
);

CREATE TABLE metodos_pago (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    alias VARCHAR(50) NULL,
    titular VARCHAR(100) NULL,
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    usuario_id INT UNSIGNED NOT NULL,
    proveedor_pago VARCHAR(80) NOT NULL,
    token_referencia VARCHAR(255) NOT NULL,
    marca VARCHAR(40),
    ultimos_cuatro CHAR(4),
    vencimiento_mes TINYINT UNSIGNED,
    vencimiento_anio SMALLINT UNSIGNED,
    es_predeterminado BOOLEAN NOT NULL DEFAULT FALSE,
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
);

CREATE TABLE suscripciones_usuarios (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    usuario_id INT UNSIGNED NOT NULL,
    suscripcion_id INT UNSIGNED NOT NULL,
    fecha_inicio TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    estado VARCHAR(30) NOT NULL DEFAULT 'ACTIVA',
    direccion_id INT UNSIGNED NULL,
    metodo_pago_id INT UNSIGNED NULL,
    estilo_kit VARCHAR(12) NULL,
    regalos JSON NULL,
    dias_entrega JSON NULL,
    pausa_hasta DATE NULL,
    CONSTRAINT fk_su_direccion FOREIGN KEY (direccion_id) REFERENCES direcciones(id),
    CONSTRAINT fk_su_metodo FOREIGN KEY (metodo_pago_id) REFERENCES metodos_pago(id),
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id),
    FOREIGN KEY (suscripcion_id) REFERENCES suscripciones(id)
);

CREATE TABLE pagos (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    pedido_id INT UNSIGNED NOT NULL,
    metodo_pago_id INT UNSIGNED NULL,
    monto DECIMAL(12,2) NOT NULL,
    estado VARCHAR(40) NOT NULL,
    referencia_externa VARCHAR(190),
    creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (pedido_id) REFERENCES pedidos(id),
    FOREIGN KEY (metodo_pago_id) REFERENCES metodos_pago(id)
);

CREATE TABLE datos_facturacion (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    pedido_id INT UNSIGNED NOT NULL UNIQUE,
    razon_social VARCHAR(180),
    rut VARCHAR(20),
    giro VARCHAR(180),
    direccion TEXT,
    FOREIGN KEY (pedido_id) REFERENCES pedidos(id)
);

CREATE TABLE tokens_recuperacion (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    usuario_id INT UNSIGNED NOT NULL,
    token_hash VARCHAR(255) NOT NULL,
    finalidad VARCHAR(16) NOT NULL DEFAULT 'recuperacion',
    huella CHAR(64) NULL,
    INDEX idx_token_correo (token_hash, finalidad),
    expira_en DATETIME NOT NULL,
    usado_en DATETIME NULL,
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
);
