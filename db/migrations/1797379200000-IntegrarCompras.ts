import { MigrationInterface, QueryRunner } from 'typeorm';

export class IntegrarCompras1797379200000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // MySQL confirma cada ALTER por separado. Se puede reanudar por tabla.
    if (!(await queryRunner.hasColumn('direcciones', 'alias'))) {
      await queryRunner.query(`
        ALTER TABLE direcciones
          ADD COLUMN alias VARCHAR(50) NULL,
          ADD COLUMN activa BOOLEAN NOT NULL DEFAULT TRUE
      `);
    }
    if (!(await queryRunner.hasColumn('metodos_entrega', 'descripcion'))) {
      await queryRunner.query(`
        ALTER TABLE metodos_entrega
          ADD COLUMN descripcion VARCHAR(255) NULL,
          ADD COLUMN tipo VARCHAR(30) NOT NULL DEFAULT 'DOMICILIO',
          ADD COLUMN costo_gratis_desde DECIMAL(12,2) NULL,
          ADD COLUMN dias_estimados_min SMALLINT UNSIGNED NOT NULL DEFAULT 1,
          ADD COLUMN dias_estimados_max SMALLINT UNSIGNED NOT NULL DEFAULT 3,
          ADD COLUMN tipos_conservacion TEXT NULL,
          ADD COLUMN comunas_cobertura TEXT NULL,
          ADD COLUMN activo BOOLEAN NOT NULL DEFAULT TRUE
      `);
    }
    if (!(await queryRunner.hasColumn('pedidos', 'costo_envio'))) {
      await queryRunner.query(`
        ALTER TABLE pedidos
          ADD COLUMN costo_envio DECIMAL(12,2) NOT NULL DEFAULT 0,
          MODIFY COLUMN estado ENUM('PENDING','CONFIRMED','PREPARING','SHIPPED','DELIVERED','CANCELLED') NOT NULL DEFAULT 'PENDING'
      `);
    }
    if (
      !(await queryRunner.hasColumn(
        'historial_estados_pedido',
        'estado_anterior',
      ))
    ) {
      await queryRunner.query(`
        ALTER TABLE historial_estados_pedido
          ADD COLUMN estado_anterior VARCHAR(30) NULL,
          ADD COLUMN usuario_id INT UNSIGNED NULL,
          ADD COLUMN comentario VARCHAR(255) NULL,
          ADD CONSTRAINT FK_historial_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
      `);
    }
    if (!(await queryRunner.hasColumn('zonas_despacho', 'comunas'))) {
      await queryRunner.query(`
        ALTER TABLE zonas_despacho
          ADD COLUMN comunas TEXT NULL,
          ADD COLUMN activa BOOLEAN NOT NULL DEFAULT TRUE
      `);
    }
    if (!(await queryRunner.hasColumn('despachos', 'fecha_estimada_entrega'))) {
      await queryRunner.query(`
        ALTER TABLE despachos
          ADD COLUMN fecha_estimada_entrega DATE NULL
      `);
    }
    if (!(await queryRunner.hasColumn('metodos_pago', 'alias'))) {
      await queryRunner.query(`
        ALTER TABLE metodos_pago
          ADD COLUMN alias VARCHAR(50) NULL,
          ADD COLUMN titular VARCHAR(100) NULL,
          ADD COLUMN activo BOOLEAN NOT NULL DEFAULT TRUE
      `);
    }
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS tiempos_entrega (
          id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
          zona_id INT UNSIGNED NOT NULL UNIQUE,
          dias_minimo SMALLINT UNSIGNED NOT NULL,
          dias_maximo SMALLINT UNSIGNED NOT NULL,
          CONSTRAINT FK_tiempo_zona FOREIGN KEY (zona_id) REFERENCES zonas_despacho(id) ON DELETE CASCADE,
          CHECK (dias_maximo >= dias_minimo)
      )
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const confirmados: unknown = await queryRunner.query(
      "SELECT id FROM pedidos WHERE estado = 'CONFIRMED' LIMIT 1",
    );
    if (!Array.isArray(confirmados) || confirmados.length)
      throw new Error(
        'Hay pedidos confirmados que requieren el nuevo esquema.',
      );
    await queryRunner.query('DROP TABLE tiempos_entrega');
    await queryRunner.query(`
      ALTER TABLE metodos_pago
        DROP COLUMN alias,
        DROP COLUMN titular,
        DROP COLUMN activo
    `);
    await queryRunner.query(`
      ALTER TABLE despachos
        DROP COLUMN fecha_estimada_entrega
    `);
    await queryRunner.query(`
      ALTER TABLE zonas_despacho
        DROP COLUMN comunas,
        DROP COLUMN activa
    `);
    await queryRunner.query(`
      ALTER TABLE historial_estados_pedido
        DROP FOREIGN KEY FK_historial_usuario,
        DROP COLUMN estado_anterior,
        DROP COLUMN usuario_id,
        DROP COLUMN comentario
    `);
    await queryRunner.query(`
      ALTER TABLE pedidos
        DROP COLUMN costo_envio,
        MODIFY COLUMN estado ENUM('PENDING','PREPARING','SHIPPED','DELIVERED','CANCELLED') NOT NULL DEFAULT 'PENDING'
    `);
    await queryRunner.query(`
      ALTER TABLE metodos_entrega
        DROP COLUMN descripcion,
        DROP COLUMN tipo,
        DROP COLUMN costo_gratis_desde,
        DROP COLUMN dias_estimados_min,
        DROP COLUMN dias_estimados_max,
        DROP COLUMN tipos_conservacion,
        DROP COLUMN comunas_cobertura,
        DROP COLUMN activo
    `);
    await queryRunner.query(`
      ALTER TABLE direcciones
        DROP COLUMN alias,
        DROP COLUMN activa
    `);
  }
}
