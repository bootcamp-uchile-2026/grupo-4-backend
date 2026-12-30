import { MigrationInterface, QueryRunner } from 'typeorm';
export class FichaProducto1797811206000 implements MigrationInterface {
  async up(q: QueryRunner): Promise<void> {
    await q.query(
      `ALTER TABLE productos ADD lote VARCHAR(60) NULL, ADD fecha_elaboracion DATE NULL, ADD formato VARCHAR(80) NULL, ADD nota VARCHAR(500) NULL`,
    );
    await q.query(`CREATE TABLE producto_perfil_sensorial (
    producto_id INT UNSIGNED NOT NULL,
    posicion SMALLINT UNSIGNED NOT NULL,
    nombre VARCHAR(80) NOT NULL,
    nivel TINYINT UNSIGNED NOT NULL CHECK (nivel BETWEEN 1 AND 5),
    texto VARCHAR(180) NOT NULL,
    PRIMARY KEY (producto_id, posicion),
    FOREIGN KEY (producto_id) REFERENCES productos(id) ON DELETE CASCADE
)`);
    await q.query(`CREATE TABLE producto_acompanamientos (
    producto_id INT UNSIGNED NOT NULL,
    posicion SMALLINT UNSIGNED NOT NULL,
    nombre VARCHAR(120) NOT NULL,
    PRIMARY KEY (producto_id, posicion),
    FOREIGN KEY (producto_id) REFERENCES productos(id) ON DELETE CASCADE
)`);
  }
  async down(q: QueryRunner): Promise<void> {
    await q.query('DROP TABLE producto_acompanamientos');
    await q.query('DROP TABLE producto_perfil_sensorial');
    await q.query(
      'ALTER TABLE productos DROP COLUMN lote, DROP COLUMN fecha_elaboracion, DROP COLUMN formato, DROP COLUMN nota',
    );
  }
}
