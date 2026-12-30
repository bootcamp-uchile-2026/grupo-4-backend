import { MigrationInterface, QueryRunner } from 'typeorm';

export class ImagenUsuario1797811207000 implements MigrationInterface {
  async up(q: QueryRunner): Promise<void> {
    await q.query('ALTER TABLE usuarios ADD imagen VARCHAR(255) NULL');
  }
  async down(q: QueryRunner): Promise<void> {
    await q.query('ALTER TABLE usuarios DROP COLUMN imagen');
  }
}
