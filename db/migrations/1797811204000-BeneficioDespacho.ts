import { MigrationInterface, QueryRunner } from 'typeorm';

export class BeneficioDespacho1797811204000 implements MigrationInterface {
  async up(q: QueryRunner): Promise<void> {
    await q.query(`ALTER TABLE pedidos
      ADD descuento_despacho DECIMAL(12,2) NOT NULL DEFAULT 0,
      ADD mes_beneficio CHAR(7) NULL,
      ADD UNIQUE KEY uq_pedido_beneficio (usuario_id, mes_beneficio)`);
  }
  async down(q: QueryRunner): Promise<void> {
    const usos: unknown = await q.query(
      'SELECT id FROM pedidos WHERE descuento_despacho > 0 LIMIT 1',
    );
    if (!Array.isArray(usos) || usos.length)
      throw new Error(
        'Hay descuentos de despacho registrados. Revisa el historial antes de revertir.',
      );
    await q.query(`ALTER TABLE pedidos DROP INDEX uq_pedido_beneficio,
      DROP COLUMN mes_beneficio, DROP COLUMN descuento_despacho`);
  }
}
