import { NotFoundException } from '@nestjs/common';
import { EntityManager, Repository } from 'typeorm';
import type { Actor } from '../common/decorators/actor.decorator';
import { Pedido } from './entities/pedido.entity';

/**
 * Busca un pedido verificando que el actor pueda acceder a él: el dueño o un
 * ADMIN. Si el pedido es de otro usuario responde 404 (no revela que existe).
 *
 * Con `bloquear` toma un lock de escritura (SELECT ... FOR UPDATE); requiere
 * estar dentro de una transacción.
 */
export async function buscarPedidoAccesible(
  origen: EntityManager | Repository<Pedido>,
  id: number,
  actor: Actor,
  opciones: { bloquear?: boolean } = {},
): Promise<Pedido> {
  const repo =
    origen instanceof EntityManager ? origen.getRepository(Pedido) : origen;

  const qb = repo.createQueryBuilder('p').where('p.id = :id', { id });
  if (opciones.bloquear) qb.setLock('pessimistic_write');
  const pedido = await qb.getOne();

  if (!pedido || (!actor.esAdmin && pedido.usuario_id !== actor.id))
    throw new NotFoundException('Pedido no encontrado.');
  return pedido;
}
