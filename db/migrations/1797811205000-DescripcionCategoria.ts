import { MigrationInterface, QueryRunner } from 'typeorm';

export class DescripcionCategoria1797811205000 implements MigrationInterface {
  async up(q: QueryRunner): Promise<void> {
    await q.query('ALTER TABLE categorias ADD descripcion VARCHAR(500) NULL');
  }
  async down(q: QueryRunner): Promise<void> {
    await q.query('ALTER TABLE categorias DROP COLUMN descripcion');
  }
}
