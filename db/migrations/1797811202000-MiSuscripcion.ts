import { MigrationInterface, QueryRunner } from 'typeorm';

export class MiSuscripcion1797811202000 implements MigrationInterface {
  async up(q: QueryRunner) {
    await q.query(`ALTER TABLE suscripciones_usuarios
 ADD direccion_id INT UNSIGNED NULL,
 ADD metodo_pago_id INT UNSIGNED NULL,
 ADD estilo_kit VARCHAR(12) NULL,
 ADD regalos JSON NULL,
 ADD dias_entrega JSON NULL,
 ADD pausa_hasta DATE NULL,
 ADD CONSTRAINT fk_su_direccion FOREIGN KEY (direccion_id) REFERENCES direcciones(id),
 ADD CONSTRAINT fk_su_metodo FOREIGN KEY (metodo_pago_id) REFERENCES metodos_pago(id)`);
  }
  async down(q: QueryRunner) {
    await q.query(`ALTER TABLE suscripciones_usuarios DROP FOREIGN KEY fk_su_direccion, DROP FOREIGN KEY fk_su_metodo,
 DROP COLUMN direccion_id,DROP COLUMN metodo_pago_id,DROP COLUMN estilo_kit,DROP COLUMN regalos,DROP COLUMN dias_entrega,DROP COLUMN pausa_hasta`);
  }
}
