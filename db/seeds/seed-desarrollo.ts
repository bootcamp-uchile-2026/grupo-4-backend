import * as argon2 from 'argon2';
import dataSource from '../typeorm.config';
import { Usuario } from '../../src/usuarios/entities/usuario.entity';
import { Rol } from '../../src/roles/entities/rol.entity';
import { Proveedor } from '../../src/proveedores/entities/proveedor.entity';
import { Categoria } from '../../src/categorias/entities/categoria.entity';
import { Producto } from '../../src/productos/entities/producto.entity';
import { RolUsuario } from '../../src/usuarios/enums/rol-usuario.enum';

const proveedores = [
  {
    nombre: 'Conservas del Valle',
    apellido: 'Conservas',
    email: 'conservas@example.org',
    telefono: '+56911111111',
    categoria: 'Mermeladas',
    descripcion: 'Conservas y mermeladas artesanales',
  },
  {
    nombre: 'Lácteos del Campo',
    apellido: 'Lácteos',
    email: 'lacteos@example.org',
    telefono: '+56922222222',
    categoria: 'Lácteos',
    descripcion: 'Quesos y lácteos artesanales',
  },
  {
    nombre: 'Oliva del Sur',
    apellido: 'Oliva',
    email: 'oliva@example.org',
    telefono: '+56933333333',
    categoria: 'Aceites',
    descripcion: 'Aceites artesanales',
  },
];

const productos = [
  [
    'Mermeladas',
    'Mermelada de frutilla',
    'Frutillas, azúcar y limón',
    5000,
    10,
    true,
  ],
  ['Lácteos', 'Queso de campo', 'Leche, sal y cultivos', 7500, 0, false],
  ['Aceites', 'Aceite de oliva', 'Aceitunas', 9000, 0, false],
  ['Lácteos', 'Manjar casero', 'Leche y azúcar', 4500, 0, false],
  ['Mermeladas', 'Mermelada de mora', 'Moras, azúcar y limón', 5500, 5, false],
  [
    'Lácteos',
    'Queso de cabra',
    'Leche de cabra, sal y cultivos',
    8500,
    10,
    true,
  ],
  ['Aceites', 'Aceite de oliva extra virgen', 'Aceitunas', 12000, 0, false],
] as const;

async function cargarDatos() {
  if (process.env.NODE_ENV !== 'development') {
    throw new Error('Este script solo admite NODE_ENV=development.');
  }
  if (process.env.SEED_DEV !== 'true') return;
  const clave = process.env.SEED_DEV_PASSWORD;
  if (!clave || clave.trim().length < 8 || clave.length > 72) {
    throw new Error('Se requiere SEED_DEV_PASSWORD de 8 a 72 caracteres.');
  }

  await dataSource.initialize();
  try {
    await dataSource.transaction(async (manager) => {
      const roles = manager.getRepository(Rol);
      const cliente = await roles.findOneByOrFail({
        nombre: RolUsuario.CLIENTE,
      });
      const proveedor = await roles.findOneByOrFail({
        nombre: RolUsuario.PROVEEDOR,
      });
      const usuarios = manager.getRepository(Usuario);
      // Los administradores iniciales ya fueron creados por su propia migración.
      if (
        (await manager.exists(Producto)) ||
        (await manager.exists(Proveedor)) ||
        (await usuarios.existsBy([
          { rol_id: cliente.id },
          { rol_id: proveedor.id },
        ]))
      ) {
        console.log('Se conservan los datos de desarrollo existentes.');
        return;
      }

      async function crearCuenta(
        nombre: string,
        apellido: string,
        email: string,
        telefono: string,
        rol_id: number,
      ) {
        return usuarios.save(
          usuarios.create({
            nombre,
            apellido,
            email,
            telefono,
            rol_id,
            email_verificado: true,
            password_hash: await argon2.hash(clave!, { type: argon2.argon2id }),
          }),
        );
      }
      await crearCuenta(
        'Cliente',
        'Prueba',
        'cliente@example.org',
        '+56944444444',
        cliente.id,
      );
      const referencias = new Map<
        string,
        { categoria_id: number; proveedor_id: number }
      >();
      for (const p of proveedores) {
        const categoria = await manager.findOneByOrFail(Categoria, {
          nombre: p.categoria,
        });
        const cuenta = await crearCuenta(
          'Proveedor',
          p.apellido,
          p.email,
          p.telefono,
          proveedor.id,
        );
        const ficha = await manager.save(Proveedor, {
          nombre: p.nombre,
          descripcion: p.descripcion,
          email: p.email,
          telefono: p.telefono,
          usuario_id: cuenta.id,
        });
        referencias.set(p.categoria, {
          categoria_id: categoria.id,
          proveedor_id: ficha.id,
        });
      }
      for (const [
        categoria,
        nombre,
        ingredientes,
        precio,
        descuento,
        favorito,
      ] of productos) {
        const ids = referencias.get(categoria);
        if (!ids)
          throw new Error('Falta la referencia del producto de prueba.');
        await manager.insert(Producto, {
          ...ids,
          nombre,
          descripcion: nombre + ' artesanal',
          ingredientes,
          valor_nutricional: 'No informado',
          tipo_conservacion:
            categoria === 'Lácteos' ? 'Refrigerado' : 'Ambiente',
          fecha_vencimiento: new Date(Date.now() + 365 * 86400000),
          precio: String(precio),
          descuento: String(descuento),
          stock_cantidad: 20,
          stock_minimo: 5,
          favorito,
          activo: true,
        });
      }
    });
  } finally {
    await dataSource.destroy();
  }
}

void cargarDatos().catch((error: unknown) => {
  console.error(
    'Falló la carga de desarrollo.',
    error instanceof Error ? error.name : 'Error',
  );
  process.exitCode = 1;
});
