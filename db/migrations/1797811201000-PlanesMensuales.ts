import { MigrationInterface, QueryRunner } from 'typeorm';

const planes = [
  {
    nombre: 'El picoteo',
    descripcion: 'Para los que nunca llegan con las manos vacías.',
    precio: 29990,
    productos: 4,
    regalos: 1,
    entregas: 1,
    tope: 0,
  },
  {
    nombre: 'La mismísima sobremesa',
    descripcion: 'Para quienes saben que lo mejor viene después de comer.',
    precio: 49990,
    productos: 8,
    regalos: 2,
    entregas: 2,
    tope: 0,
  },
  {
    nombre: "Los malos pa' la fiesta",
    descripcion:
      "Para los que dicen 'algo piola' y terminan poniendo la tremenda mesa.",
    precio: 69990,
    productos: 12,
    regalos: 3,
    entregas: 2,
    tope: 5000,
  },
];

function normalizar(nombre: string) {
  return nombre
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/['’‘´]/g, '')
    .trim()
    .replace(/\s+/g, ' ');
}

export class PlanesMensuales1797811201000 implements MigrationInterface {
  async up(q: QueryRunner) {
    if (!(await q.hasColumn('suscripciones', 'productos_mes')))
      await q.query(`ALTER TABLE suscripciones
 ADD productos_mes INT UNSIGNED NULL,
 ADD regalos_kit TINYINT UNSIGNED NOT NULL DEFAULT 0,
 ADD max_entregas TINYINT UNSIGNED NOT NULL DEFAULT 1,
 ADD tope_despacho_extra INT UNSIGNED NOT NULL DEFAULT 0`);
    const existentes = (await q.query(
      'SELECT id,nombre FROM suscripciones',
    )) as { id: number; nombre: string }[];
    for (const plan of planes) {
      const reglas = [plan.productos, plan.regalos, plan.entregas, plan.tope];
      const coincidencias = existentes.filter(
        (x) => normalizar(x.nombre) === normalizar(plan.nombre),
      );
      if (coincidencias.length) {
        for (const actual of coincidencias)
          await q.query(
            'UPDATE suscripciones SET productos_mes=?, regalos_kit=?, max_entregas=?, tope_despacho_extra=? WHERE id=?',
            [...reglas, actual.id],
          );
      } else {
        await q.query(
          'INSERT INTO suscripciones (nombre,descripcion,precio,productos_mes,regalos_kit,max_entregas,tope_despacho_extra) VALUES (?,?,?,?,?,?,?)',
          [plan.nombre, plan.descripcion, plan.precio, ...reglas],
        );
      }
    }
  }
  async down(q: QueryRunner) {
    // Conserva los planes que pueden tener clientes y productos asociados.
    await q.query(
      'ALTER TABLE suscripciones DROP COLUMN productos_mes,DROP COLUMN regalos_kit,DROP COLUMN max_entregas,DROP COLUMN tope_despacho_extra',
    );
  }
}
