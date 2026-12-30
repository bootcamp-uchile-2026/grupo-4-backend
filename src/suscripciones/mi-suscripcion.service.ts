import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DataSource, EntityManager, In } from 'typeorm';
import { hoyISO } from '../common/utils/fecha.util';
import { Direccion } from '../direcciones/entities/direccion.entity';
import { MetodosPago } from '../metodos-pago/entities/metodos-pago.entity';
import { tarjetaVencida } from '../tarjetas/pasarela-simulada.service';
import { Usuario } from '../usuarios/entities/usuario.entity';
import {
  EditarSuscripcionDto,
  MiSuscripcionDto,
} from './dto/mi-suscripcion.dto';
import { SuscripcionUsuario } from './entities/suscripcion-usuario.entity';
import { Suscripcion } from './entities/suscripcion.entity';
import { SuscripcionesService } from './suscripciones.service';

// Si el mes es corto se toma su último día.
function siguienteFecha(desde: string, dias: number[]) {
  const [anio, mes] = desde.split('-').map(Number);
  for (const indice of [mes - 1, mes]) {
    const ultimo = new Date(Date.UTC(anio, indice + 1, 0)).getUTCDate();
    for (const dia of [...dias].sort((a, b) => a - b)) {
      const fecha = new Date(Date.UTC(anio, indice, Math.min(dia, ultimo)))
        .toISOString()
        .slice(0, 10);
      if (fecha > desde) return fecha;
    }
  }
  return null;
}

@Injectable()
export class MiSuscripcionService {
  constructor(
    private readonly db: DataSource,
    private readonly planes: SuscripcionesService,
  ) {}
  private async buscar(manager: EntityManager, usuario_id: number) {
    return manager.findOne(SuscripcionUsuario, {
      where: { usuario_id, estado: In(['ACTIVA', 'PAUSADA']) },
      order: { id: 'DESC' },
    });
  }
  private async respuesta(
    manager: EntityManager,
    s: SuscripcionUsuario,
  ): Promise<MiSuscripcionDto> {
    const plan = await manager.findOneByOrFail(Suscripcion, {
      id: s.suscripcion_id,
    });
    const hoy = hoyISO();
    const inicio = hoyISO(s.fecha_inicio);
    // Al alcanzar la fecha de reanudación, la pausa deja de tener efecto.
    const pausa =
      s.estado === 'PAUSADA' && s.pausa_hasta && s.pausa_hasta > hoy
        ? s.pausa_hasta
        : null;
    return {
      id: s.id,
      plan: await this.planes.response(plan, manager),
      estado: pausa ? 'pausada' : 'activa',
      fechaInicio: inicio,
      pausaHasta: pausa,
      direccionId: s.direccion_id,
      metodoPagoId: s.metodo_pago_id,
      estiloKit: s.estilo_kit,
      regalos: s.regalos ?? [],
      diasEntrega: s.dias_entrega ?? [],
      proximaEntrega: pausa ? null : siguienteFecha(hoy, s.dias_entrega ?? []),
      proximoCobro: pausa
        ? null
        : siguienteFecha(hoy, [Number(inicio.slice(-2))]),
    };
  }
  async consultar(id: number) {
    const s = await this.buscar(this.db.manager, id);
    if (!s) throw new NotFoundException('No tienes una suscripción vigente.');
    return this.respuesta(this.db.manager, s);
  }
  async guardar(id: number, dto: EditarSuscripcionDto, crear: boolean) {
    if (!Object.values(dto).some((v) => v !== undefined))
      throw new BadRequestException('Indica al menos un cambio.');
    return this.db.transaction(async (m) => {
      // Serializa dos altas simultáneas incluso cuando todavía no existe la suscripción.
      await m.findOneOrFail(Usuario, {
        where: { id },
        select: { id: true },
        lock: { mode: 'pessimistic_write' },
      });
      const actual = await this.buscar(m, id);
      if (crear && actual)
        throw new ConflictException('Ya tienes una suscripción vigente.');
      if (!crear && !actual)
        throw new NotFoundException('No tienes una suscripción vigente.');
      const s =
        actual ??
        m.create(SuscripcionUsuario, {
          usuario_id: id,
          estado: 'ACTIVA',
          pausa_hasta: null,
        });
      if (dto.estado === 'pausada') {
        if (!dto.pausaHasta || dto.pausaHasta <= hoyISO())
          throw new BadRequestException(
            'Indica una fecha futura en pausaHasta.',
          );
        s.estado = 'PAUSADA';
        s.pausa_hasta = dto.pausaHasta;
      } else {
        if (dto.pausaHasta !== undefined)
          throw new BadRequestException('pausaHasta solo se usa al pausar.');
        if (
          dto.estado === 'activa' ||
          (s.pausa_hasta && s.pausa_hasta <= hoyISO())
        ) {
          s.estado = 'ACTIVA';
          s.pausa_hasta = null;
        }
      }
      const planId = dto.planId ?? s.suscripcion_id;
      const plan = await m.findOne(Suscripcion, {
        where: { id: planId },
        lock: { mode: 'pessimistic_read' },
      });
      if (!plan) throw new NotFoundException('Plan no encontrado.');
      if (
        !plan.activa &&
        (crear || dto.planId !== undefined || dto.estado === 'activa')
      )
        throw new ConflictException('El plan está deshabilitado.');
      const regalos = dto.regalos ?? s.regalos;
      const dias = dto.diasEntrega ?? s.dias_entrega;
      if (!regalos || regalos.length !== plan.regalos_kit)
        throw new BadRequestException(
          'El plan requiere ' + plan.regalos_kit + ' regalos.',
        );
      if (!dias || dias.length > plan.max_entregas)
        throw new BadRequestException(
          'El plan permite hasta ' + plan.max_entregas + ' entregas.',
        );
      const direccionId = dto.direccionId ?? s.direccion_id;
      const metodoId = dto.metodoPagoId ?? s.metodo_pago_id;
      if (!direccionId || !metodoId || !(dto.estiloKit ?? s.estilo_kit))
        throw new BadRequestException(
          'Completa la dirección, el método de pago y el estilo del kit.',
        );
      const direccion = await m.findOne(Direccion, {
        where: { id: direccionId, usuario_id: id, activa: true },
        lock: { mode: 'pessimistic_read' },
      });
      if (!direccion) throw new NotFoundException('Dirección no encontrada.');
      const metodo = await m.findOne(MetodosPago, {
        where: { id: metodoId, usuario_id: id, activo: true },
        lock: { mode: 'pessimistic_read' },
      });
      if (!metodo) throw new NotFoundException('Método de pago no encontrado.');
      if (
        tarjetaVencida(metodo.vencimiento_mes, metodo.vencimiento_anio) &&
        s.estado !== 'PAUSADA'
      )
        throw new BadRequestException('El método de pago está vencido.');
      s.suscripcion_id = planId;
      s.direccion_id = direccionId;
      s.metodo_pago_id = metodoId;
      s.estilo_kit = dto.estiloKit ?? s.estilo_kit;
      s.regalos = regalos;
      s.dias_entrega = [...dias].sort((a, b) => a - b);
      const guardada = await m.save(s);
      return this.respuesta(
        m,
        await m.findOneByOrFail(SuscripcionUsuario, { id: guardada.id }),
      );
    });
  }
  async cancelar(id: number) {
    await this.db.transaction(async (m) => {
      await m.findOneOrFail(Usuario, {
        where: { id },
        select: { id: true },
        lock: { mode: 'pessimistic_write' },
      });
      const s = await this.buscar(m, id);
      if (!s) throw new NotFoundException('No tienes una suscripción vigente.');
      await m.update(SuscripcionUsuario, s.id, {
        estado: 'CANCELADA',
        pausa_hasta: null,
        direccion_id: null,
        metodo_pago_id: null,
      });
    });
  }
}
