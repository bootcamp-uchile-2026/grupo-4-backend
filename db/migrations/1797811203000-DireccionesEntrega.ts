import { MigrationInterface, QueryRunner } from 'typeorm';

export class DireccionesEntrega1797811203000 implements MigrationInterface {
  async up(q: QueryRunner): Promise<void> {
    await q.query(
      'ALTER TABLE direcciones ADD depto VARCHAR(30) NULL, MODIFY ciudad VARCHAR(120) NULL',
    );
  }
  async down(q: QueryRunner): Promise<void> {
    const filas: unknown = await q.query(
      'SELECT id FROM direcciones WHERE ciudad IS NULL OR depto IS NOT NULL LIMIT 1',
    );
    if (!Array.isArray(filas) || filas.length)
      throw new Error(
        'Revisa las direcciones sin ciudad o con departamento antes de revertir la migración.',
      );
    await q.query(
      'ALTER TABLE direcciones DROP COLUMN depto, MODIFY ciudad VARCHAR(120) NOT NULL',
    );
  }
}
