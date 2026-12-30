import { MigrationInterface, QueryRunner } from 'typeorm';

export class ImagenCategorias1797811200000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    if (!(await queryRunner.hasColumn('categorias', 'imagen'))) {
      await queryRunner.query(
        'ALTER TABLE categorias ADD imagen VARCHAR(255) NULL',
      );
    }
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE categorias DROP COLUMN imagen');
  }
}
