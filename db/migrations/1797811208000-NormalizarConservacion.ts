import { MigrationInterface, QueryRunner } from 'typeorm';

export class NormalizarConservacion1797811208000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await this.convertir(queryRunner, false);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await this.convertir(queryRunner, true);
  }

  private async convertir(
    queryRunner: QueryRunner,
    revertir: boolean,
  ): Promise<void> {
    for (const etiqueta of ['Ambiente', 'Refrigerado', 'Congelado']) {
      const codigo = etiqueta.toUpperCase();
      const [origen, destino] = revertir
        ? [codigo, etiqueta]
        : [etiqueta, codigo];
      await queryRunner.query(
        'UPDATE productos SET tipo_conservacion = ? WHERE CAST(tipo_conservacion AS BINARY) = ?',
        [destino, origen],
      );
      // TypeORM guarda la lista como JSON en una columna TEXT.
      // Las comillas delimitan cada valor y conservan el orden y los subconjuntos.
      const anterior = JSON.stringify(origen);
      await queryRunner.query(
        `UPDATE metodos_entrega
         SET tipos_conservacion = REPLACE(tipos_conservacion, ?, ?)
         WHERE LOCATE(?, tipos_conservacion) > 0`,
        [anterior, JSON.stringify(destino), anterior],
      );
    }
  }
}
