import { MigrationInterface, QueryRunner } from 'typeorm';

export class FechaResenas1797724800000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    // Las reseñas existentes no tienen una fecha de publicación conocida.
    if (!(await queryRunner.hasColumn('resenas', 'fecha_creacion'))) {
      await queryRunner.query(
        'ALTER TABLE resenas ADD fecha_creacion TIMESTAMP NULL DEFAULT NULL',
      );
    }
    await queryRunner.query(
      'ALTER TABLE resenas MODIFY COLUMN fecha_creacion TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP',
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE resenas DROP COLUMN fecha_creacion');
  }
}
