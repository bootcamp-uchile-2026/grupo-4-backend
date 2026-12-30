import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, Repository } from 'typeorm';
import type { Actor } from 'src/common/decorators/actor.decorator';
import { Pedido } from '../pedidos/entities/pedido.entity';
import { buscarPedidoAccesible } from 'src/pedidos/pedido-acceso.helper';
import { CreateDatosFacturacionDto } from './dto/create-datos-facturacion.dto';
import { DatosFacturacionCheckoutDto } from './dto/datos-facturacion-checkout.dto';
import { DatosFacturacionResponseDto } from './dto/datos-facturacion-response.dto';
import { UpdateDatosFacturacionDto } from './dto/update-datos-facturacion.dto';
import { DatosFacturacion } from './entities/datos-facturacion.entity';
import { formatearRut, normalizarRut } from './validators/rut.util';

/** Estados de pedido en los que ya no se pueden tocar los datos de facturación. */
const ESTADOS_BLOQUEADOS = ['SHIPPED', 'DELIVERED', 'CANCELLED'];

@Injectable()
export class DatosFacturacionService {
  constructor(
    @InjectRepository(DatosFacturacion)
    private readonly repo: Repository<DatosFacturacion>,
    @InjectRepository(Pedido)
    private readonly pedidos: Repository<Pedido>,
    private readonly dataSource: DataSource,
  ) {}

  private aResponse(d: DatosFacturacion): DatosFacturacionResponseDto {
    return {
      id: d.id,
      pedidoId: d.pedido_id,
      nombreCompleto: d.razon_social ?? '',
      rut: d.rut ? formatearRut(d.rut) : '',
      giro: d.giro ?? null,
      direccion: d.direccion ?? '',
    };
  }

  private validarEditable(pedido: Pedido): void {
    if (ESTADOS_BLOQUEADOS.includes(pedido.estado))
      throw new ConflictException(
        'Los datos de facturación ya no pueden modificarse: el pedido fue despachado, entregado o cancelado.',
      );
  }

  /** Guarda los datos de facturación de un pedido dentro de una transacción. */
  async crearParaPedido(
    manager: EntityManager,
    pedidoId: number,
    dto: DatosFacturacionCheckoutDto,
  ): Promise<DatosFacturacion> {
    const repo = manager.getRepository(DatosFacturacion);
    return repo.save(
      repo.create({
        pedido_id: pedidoId,
        razon_social: dto.nombreCompleto,
        rut: normalizarRut(dto.rut),
        giro: dto.giro ?? null,
        direccion: dto.direccion,
      }),
    );
  }

  async create(
    dto: CreateDatosFacturacionDto,
    actor: Actor,
  ): Promise<DatosFacturacionResponseDto> {
    return this.dataSource.transaction(async (manager) => {
      const pedido = await buscarPedidoAccesible(manager, dto.pedidoId, actor, {
        bloquear: true,
      });
      this.validarEditable(pedido);
      if (await manager.existsBy(DatosFacturacion, { pedido_id: pedido.id }))
        throw new ConflictException(
          'El pedido ya tiene datos de facturación; actualízalos en lugar de crearlos.',
        );
      return this.aResponse(
        await this.crearParaPedido(manager, pedido.id, dto),
      );
    });
  }

  async findByPedido(
    pedidoId: number,
    actor: Actor,
  ): Promise<DatosFacturacionResponseDto> {
    await buscarPedidoAccesible(this.pedidos, pedidoId, actor);
    const datos = await this.repo.findOneBy({ pedido_id: pedidoId });
    if (!datos)
      throw new NotFoundException('El pedido no tiene datos de facturación.');
    return this.aResponse(datos);
  }

  async update(
    pedidoId: number,
    dto: UpdateDatosFacturacionDto,
    actor: Actor,
  ): Promise<DatosFacturacionResponseDto> {
    return this.dataSource.transaction(async (manager) => {
      const pedido = await buscarPedidoAccesible(manager, pedidoId, actor, {
        bloquear: true,
      });
      this.validarEditable(pedido);
      const datos = await manager.findOneBy(DatosFacturacion, {
        pedido_id: pedidoId,
      });
      if (!datos)
        throw new NotFoundException('El pedido no tiene datos de facturación.');

      if (dto.nombreCompleto !== undefined)
        datos.razon_social = dto.nombreCompleto;
      if (dto.rut !== undefined) datos.rut = normalizarRut(dto.rut);
      if (dto.giro !== undefined) datos.giro = dto.giro;
      if (dto.direccion !== undefined) datos.direccion = dto.direccion;
      return this.aResponse(await manager.save(datos));
    });
  }
}
