import type { SuscripcionResponseDTO } from './dto/suscripcion-response.dto';
import {
  ConflictException,
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Not, In } from 'typeorm';
import { CreateSuscripcionDto } from './dto/create-suscripcion.dto';
import { UpdateSuscripcionDto } from './dto/update-suscripcion.dto';
import { Suscripcion } from './entities/suscripcion.entity';
import { SuscripcionProducto } from './entities/suscripcion-producto.entity';
import { Producto } from '../productos/entities/producto.entity';
@Injectable()
export class SuscripcionesService {
  constructor(
    @InjectRepository(Suscripcion)
    private readonly repo: Repository<Suscripcion>,
    @InjectRepository(SuscripcionProducto)
    private readonly items: Repository<SuscripcionProducto>,
  ) {}
  async response(
    s: Suscripcion,
    manager = this.repo.manager,
  ): Promise<SuscripcionResponseDTO> {
    const links = await manager.findBy(SuscripcionProducto, {
      suscripcion_id: s.id,
    });
    return this.formatear(
      s,
      links.map((x) => x.producto_id),
      links.reduce((total, x) => total + x.cantidad, 0),
    );
  }
  private formatear(
    s: Suscripcion,
    productosId: number[],
    unidades: number,
  ): SuscripcionResponseDTO {
    return {
      id: s.id,
      nombre: s.nombre,
      descripcion: s.descripcion ?? '',
      precio: Number(s.precio),
      activa: s.activa,
      productosId,
      productosMes: s.productos_mes ?? unidades,
      regalosKit: s.regalos_kit,
      maxEntregas: s.max_entregas,
      topeDespachoExtra: s.tope_despacho_extra,
    };
  }
  async create(dto: CreateSuscripcionDto): Promise<SuscripcionResponseDTO> {
    if (await this.repo.existsBy({ nombre: dto.nombre }))
      throw new ConflictException('Ya existe una suscripción con ese nombre.');
    const plan = this.repo.create({
      nombre: dto.nombre,
      descripcion: dto.descripcion,
      precio: String(dto.precio),
      activa: true,
    });
    this.asignarReglas(plan, dto);
    return this.guardar(plan, dto.productosId);
  }
  private asignarReglas(s: Suscripcion, dto: UpdateSuscripcionDto) {
    if (dto.productosMes !== undefined) s.productos_mes = dto.productosMes;
    if (dto.regalosKit !== undefined) s.regalos_kit = dto.regalosKit;
    if (dto.maxEntregas !== undefined) s.max_entregas = dto.maxEntregas;
    if (dto.topeDespachoExtra !== undefined)
      s.tope_despacho_extra = dto.topeDespachoExtra;
  }
  private async guardar(plan: Suscripcion, ids?: number[]) {
    const guardado = await this.repo.manager.transaction(async (manager) => {
      if (ids !== undefined) {
        const cantidad = await manager.countBy(Producto, { id: In(ids) });
        if (cantidad !== ids.length)
          throw new BadRequestException('Uno o más productos no existen.');
      }
      const resultado = await manager.save(Suscripcion, plan);
      if (ids !== undefined) {
        await manager.delete(SuscripcionProducto, {
          suscripcion_id: resultado.id,
        });
        await manager.insert(
          SuscripcionProducto,
          ids.map((producto_id) => ({
            suscripcion_id: resultado.id,
            producto_id,
          })),
        );
      }
      return resultado;
    });
    return this.response(guardado);
  }
  async findAll(activa?: boolean): Promise<SuscripcionResponseDTO[]> {
    const all = await this.repo.find({
      where: activa === undefined ? {} : { activa },
    });
    if (!all.length) return [];
    const enlaces = await this.items.findBy({
      suscripcion_id: In(all.map((s) => s.id)),
    });
    const unidades = new Map<number, number>();
    const porPlan = new Map<number, number[]>();
    for (const enlace of enlaces) {
      unidades.set(
        enlace.suscripcion_id,
        (unidades.get(enlace.suscripcion_id) ?? 0) + enlace.cantidad,
      );
      const ids = porPlan.get(enlace.suscripcion_id) ?? [];
      ids.push(enlace.producto_id);
      porPlan.set(enlace.suscripcion_id, ids);
    }
    return all.map((s) =>
      this.formatear(s, porPlan.get(s.id) ?? [], unidades.get(s.id) ?? 0),
    );
  }
  private async buscar(id: number) {
    const s = await this.repo.findOneBy({ id });
    if (!s) throw new NotFoundException('Suscripción no encontrada.');
    return s;
  }
  async findOne(id: number): Promise<SuscripcionResponseDTO> {
    return this.response(await this.buscar(id));
  }
  async update(
    id: number,
    dto: UpdateSuscripcionDto,
  ): Promise<SuscripcionResponseDTO> {
    const s = await this.buscar(id);
    if (dto.nombre !== undefined) {
      if (await this.repo.existsBy({ nombre: dto.nombre, id: Not(id) }))
        throw new ConflictException(
          'Ya existe una suscripción con ese nombre.',
        );
      s.nombre = dto.nombre;
    }
    if (dto.descripcion !== undefined) s.descripcion = dto.descripcion;
    if (dto.precio !== undefined) s.precio = String(dto.precio);
    if (dto.activa !== undefined) s.activa = dto.activa;
    this.asignarReglas(s, dto);
    return this.guardar(s, dto.productosId);
  }
  async remove(id: number): Promise<void> {
    const s = await this.buscar(id);
    s.activa = false;
    await this.repo.save(s);
  }
}
