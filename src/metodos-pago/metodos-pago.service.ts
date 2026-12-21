import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { SuscripcionUsuario } from '../suscripciones/entities/suscripcion-usuario.entity';
import { DataSource, EntityManager, Repository, In } from 'typeorm';
import { Pago } from '../pedidos/entities/pago.entity';
import {
  PasarelaSimuladaService,
  tarjetaVencida,
} from 'src/tarjetas/pasarela-simulada.service';
import { CreateMetodoPagoDto } from './dto/create-metodos-pago.dto';
import { MetodoPagoResponseDto } from './dto/response-metodos-pago.dto';
import { UpdateMetodoPagoDto } from './dto/update-metodos-pago.dto';
import { MetodosPago } from './entities/metodos-pago.entity';
import { MarcaTarjeta } from './enum/metodos-pago.enum';

const PROVEEDOR_SIMULADO = 'PASARELA_SIMULADA';

@Injectable()
export class MetodosPagoService {
  constructor(
    @InjectRepository(MetodosPago)
    private readonly repo: Repository<MetodosPago>,
    private readonly pasarela: PasarelaSimuladaService,
    private readonly dataSource: DataSource,
  ) {}

  private aResponse(m: MetodosPago): MetodoPagoResponseDto {
    const marca = Object.values(MarcaTarjeta).includes(m.marca as MarcaTarjeta)
      ? (m.marca as MarcaTarjeta)
      : MarcaTarjeta.OTRA;
    return {
      id: m.id,
      alias: m.alias ?? null,
      marca,
      ultimosCuatro: m.ultimos_cuatro ?? '',
      mesExpiracion: m.vencimiento_mes ?? 0,
      anioExpiracion: m.vencimiento_anio ?? 0,
      titular: m.titular ?? null,
      esPredeterminado: m.es_predeterminado,
      vencida: tarjetaVencida(m.vencimiento_mes, m.vencimiento_anio),
    };
  }

  /** Método activo del usuario. 404 si no existe o es de otro usuario. */
  async obtenerEntidad(
    usuarioId: number,
    id: number,
    manager?: EntityManager,
  ): Promise<MetodosPago> {
    const repo = manager ? manager.getRepository(MetodosPago) : this.repo;
    const metodo = await repo.findOneBy({
      id,
      usuario_id: usuarioId,
      activo: true,
    });
    if (!metodo) throw new NotFoundException('Método de pago no encontrado.');
    return metodo;
  }

  private async quitarPredeterminado(
    manager: EntityManager,
    usuarioId: number,
    exceptoId?: number,
  ): Promise<void> {
    const qb = manager
      .createQueryBuilder()
      .update(MetodosPago)
      .set({ es_predeterminado: false })
      .where('usuario_id = :usuarioId AND es_predeterminado = true', {
        usuarioId,
      });
    if (exceptoId) qb.andWhere('id != :exceptoId', { exceptoId });
    await qb.execute();
  }

  async findAll(usuarioId: number): Promise<MetodoPagoResponseDto[]> {
    const metodos = await this.repo.find({
      where: { usuario_id: usuarioId, activo: true },
      order: { es_predeterminado: 'DESC', id: 'ASC' },
    });
    return metodos.map((m) => this.aResponse(m));
  }

  async findPredeterminado(usuarioId: number): Promise<MetodoPagoResponseDto> {
    const metodo = await this.repo.findOneBy({
      usuario_id: usuarioId,
      activo: true,
      es_predeterminado: true,
    });
    if (!metodo)
      throw new NotFoundException(
        'No tienes un método de pago predeterminado.',
      );
    return this.aResponse(metodo);
  }

  async findOne(usuarioId: number, id: number): Promise<MetodoPagoResponseDto> {
    return this.aResponse(await this.obtenerEntidad(usuarioId, id));
  }

  async create(
    usuarioId: number,
    dto: CreateMetodoPagoDto,
  ): Promise<MetodoPagoResponseDto> {
    const token = this.pasarela.leerToken(dto.tokenPasarela, usuarioId);

    return this.dataSource.transaction(async (manager) => {
      const repo = manager.getRepository(MetodosPago);

      if (
        await repo.existsBy({
          usuario_id: usuarioId,
          token_referencia: token.jti,
        })
      )
        throw new ConflictException('Este token ya fue utilizado.');

      const existentes = await repo.countBy({
        usuario_id: usuarioId,
        activo: true,
      });
      const predeterminado = existentes === 0 || dto.esPredeterminado === true;
      if (predeterminado) await this.quitarPredeterminado(manager, usuarioId);

      const metodo = await repo.save(
        repo.create({
          usuario_id: usuarioId,
          alias: dto.alias ?? null,
          proveedor_pago: PROVEEDOR_SIMULADO,
          token_referencia: token.jti,
          marca: token.marca,
          ultimos_cuatro: token.ultimosCuatro,
          vencimiento_mes: token.mes,
          vencimiento_anio: token.anio,
          titular: token.titular,
          es_predeterminado: predeterminado,
          activo: true,
        }),
      );
      return this.aResponse(metodo);
    });
  }

  async update(
    usuarioId: number,
    id: number,
    dto: UpdateMetodoPagoDto,
  ): Promise<MetodoPagoResponseDto> {
    return this.dataSource.transaction(async (manager) => {
      const metodo = await this.obtenerEntidad(usuarioId, id, manager);

      if (dto.esPredeterminado === false && metodo.es_predeterminado)
        throw new BadRequestException(
          'Debe existir un método de pago predeterminado: marca otro como predeterminado en lugar de desmarcar este.',
        );
      if (dto.esPredeterminado === true && !metodo.es_predeterminado) {
        await this.quitarPredeterminado(manager, usuarioId, id);
        metodo.es_predeterminado = true;
      }
      if (dto.alias !== undefined) metodo.alias = dto.alias;

      return this.aResponse(
        await manager.getRepository(MetodosPago).save(metodo),
      );
    });
  }

  async updatePredeterminado(
    usuarioId: number,
    dto: UpdateMetodoPagoDto,
  ): Promise<MetodoPagoResponseDto> {
    const actual = await this.findPredeterminado(usuarioId);
    return this.update(usuarioId, actual.id, dto);
  }

  /**
   * Elimina el método. Si ya tiene pagos asociados no puede borrarse (clave
   * foránea): se archiva y deja de mostrarse. Devuelve el método eliminado.
   */
  async remove(usuarioId: number, id: number): Promise<MetodoPagoResponseDto> {
    return this.dataSource.transaction(async (manager) => {
      const repo = manager.getRepository(MetodosPago);
      const metodo = await this.obtenerEntidad(usuarioId, id, manager);
      await repo.findOneOrFail({
        where: { id, usuario_id: usuarioId },
        lock: { mode: 'pessimistic_write' },
      });
      if (
        await manager.findOne(SuscripcionUsuario, {
          where: { metodo_pago_id: id, estado: In(['ACTIVA', 'PAUSADA']) },
          lock: { mode: 'pessimistic_read' },
        })
      )
        throw new ConflictException(
          'Cambia primero los datos de tu suscripción vigente.',
        );
      const respuesta = this.aResponse(metodo);

      const usado = await manager
        .getRepository(Pago)
        .existsBy({ metodo_pago_id: id });
      if (usado) {
        metodo.activo = false;
        metodo.es_predeterminado = false;
        await repo.save(metodo);
      } else {
        await repo.remove(metodo);
      }

      if (respuesta.esPredeterminado) {
        const reemplazo = await repo.findOne({
          where: { usuario_id: usuarioId, activo: true },
          order: { id: 'DESC' },
        });
        if (reemplazo) {
          reemplazo.es_predeterminado = true;
          await repo.save(reemplazo);
        }
      }
      return respuesta;
    });
  }
}
