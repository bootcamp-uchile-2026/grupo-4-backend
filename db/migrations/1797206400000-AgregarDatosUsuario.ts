import { MigrationInterface, QueryRunner } from 'typeorm';

export class AgregarDatosUsuario1797206400000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE usuarios
        ADD COLUMN rut VARCHAR(10) NULL,
        ADD COLUMN fecha_nacimiento DATE NULL,
        ADD UNIQUE INDEX uq_usuarios_rut (rut)
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE usuarios
        DROP INDEX uq_usuarios_rut,
        DROP COLUMN fecha_nacimiento,
        DROP COLUMN rut
    `);
  }
}
