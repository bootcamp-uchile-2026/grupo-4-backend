import { MigrationInterface, QueryRunner } from 'typeorm';

export class ProtegerTokensCorreo1797465600000 implements MigrationInterface {
  async up(q: QueryRunner): Promise<void> {
    await q.query(`ALTER TABLE tokens_recuperacion
      ADD COLUMN finalidad VARCHAR(16) NOT NULL DEFAULT 'recuperacion',
      ADD COLUMN huella CHAR(64) NULL,
      ADD INDEX idx_token_correo (token_hash, finalidad)`);
    await q.query(
      'UPDATE tokens_recuperacion SET usado_en = NOW() WHERE usado_en IS NULL',
    );
  }

  async down(q: QueryRunner): Promise<void> {
    // Los tokens invalidados nunca se reactivan al revertir.
    await q.query(
      'UPDATE tokens_recuperacion SET usado_en = NOW() WHERE usado_en IS NULL',
    );
    await q.query(
      'ALTER TABLE tokens_recuperacion DROP INDEX idx_token_correo, DROP COLUMN huella, DROP COLUMN finalidad',
    );
  }
}
