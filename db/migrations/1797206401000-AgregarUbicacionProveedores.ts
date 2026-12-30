import { MigrationInterface, QueryRunner } from 'typeorm';

export class AgregarUbicacionProveedores1797206401000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE proveedores
        ADD COLUMN origen VARCHAR(150) NULL,
        ADD COLUMN comuna VARCHAR(100) NULL,
        ADD COLUMN region VARCHAR(100) NULL
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE proveedores
        DROP COLUMN region,
        DROP COLUMN comuna,
        DROP COLUMN origen
    `);
  }
}
