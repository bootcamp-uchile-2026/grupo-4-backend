import { MigrationInterface, QueryRunner } from 'typeorm';

export class SeedMetodosEntrega1797379201000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    const metodos = [
      {
        nombre: 'Despacho estándar',
        descripcion: 'Entrega a domicilio entre 3 y 5 días hábiles',
        precio: 3000,
        gratisDesde: 50000,
        minimo: 3,
        maximo: 5,
      },
      {
        nombre: 'Despacho express',
        descripcion: 'Entrega a domicilio en un día hábil',
        precio: 5000,
        gratisDesde: null,
        minimo: 1,
        maximo: 1,
      },
    ];

    for (const metodo of metodos) {
      await queryRunner.query(
        `INSERT INTO metodos_entrega
          (nombre, descripcion, tipo, precio, costo_gratis_desde,
           dias_estimados_min, dias_estimados_max, tipos_conservacion,
           comunas_cobertura, activo)
         SELECT ?, ?, 'DOMICILIO', ?, ?, ?, ?, ?, NULL, TRUE
         FROM DUAL
         WHERE NOT EXISTS (SELECT 1 FROM metodos_entrega WHERE nombre = ?)`,
        [
          metodo.nombre,
          metodo.descripcion,
          metodo.precio,
          metodo.gratisDesde,
          metodo.minimo,
          metodo.maximo,
          JSON.stringify(['Ambiente', 'Refrigerado', 'Congelado']),
          metodo.nombre,
        ],
      );
    }
  }

  public down(): Promise<void> {
    // Los métodos pueden ser anteriores a la migración o tener pedidos asociados.
    // Se conservan al revertir para evitar borrar configuración de la tienda.
    return Promise.resolve();
  }
}
