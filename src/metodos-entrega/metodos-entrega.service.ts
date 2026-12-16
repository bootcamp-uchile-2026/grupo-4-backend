import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, In, Repository } from 'typeorm';
import type { Actor } from '../common/decorators/actor.decorator';
import {
  aCentavos,
  centavosADecimal,
  centavosAPesos,
  precioUnitarioVigenteCentavos,
} from '../common/utils/dinero.util';
import { normalizarTexto } from '../common/utils/texto.util';
import { Pedido } from '../pedidos/entities/pedido.entity';
import { Producto } from '../productos/entities/producto.entity';
import { TipoConservacion } from '../productos/enums/tipo-conservacion.enum';
import { TiempoEntrega } from 'src/tiempos-entrega/entities/tiempo-entrega.entity';
import { TiemposEntregaService } from '../tiempos-entrega/tiempos-entrega.service';
import { ZonaDespacho } from '../zonas-despacho/entities/zona-despacho.entity';
import { ZonasDespachoService } from '../zonas-despacho/zonas-despacho.service';
import { CotizarEntregaDto } from './dto/cotizar-entrega.dto';
import { CreateMetodosEntregaDto } from './dto/create-metodos-entrega.dto';
import { MetodosEntregaQueryDto } from './dto/query-metodos-entrega.dto';
import {
  CotizacionEntregaResponseDto,
  MetodoEntregaCotizadoDto,
} from './dto/response-cotizar-entrega.dto';
import { MetodoEntregaResponseDto } from './dto/response-metodos-entrega.dto';
import { UpdateMetodosEntregaDto } from './dto/update-metodos-entrega.dto';
import { MetodosEntrega } from './entities/metodos-entrega.entity';
import { TipoEntrega } from './enum/tipos-entrega.enum';

/** Producto con la cantidad que se quiere despachar. */
export interface LineaCotizacion {
  producto: Producto;
  cantidad: number;
}

/** Resultado de evaluar un método de entrega para un conjunto de productos. */
export interface EvaluacionEntrega {
  metodo: MetodosEntrega;
  zona: ZonaDespacho | null;
  costoCentavos: number;
  gratis: boolean;
  diasMin: number;
  diasMax: number;
  disponible: boolean;
  motivoNoDisponible: string | null;
}

@Injectable()
export class MetodosEntregaService {
  constructor(
    @InjectRepository(MetodosEntrega)
    private readonly repo: Repository<MetodosEntrega>,
    @InjectRepository(Producto)
    private readonly productos: Repository<Producto>,
    @InjectRepository(Pedido)
    private readonly pedidos: Repository<Pedido>,
    private readonly zonas: ZonasDespachoService,
    private readonly tiempos: TiemposEntregaService,
  ) {}

  // ---------------------------------------------------------------- mapeo

  private aResponse(m: MetodosEntrega): MetodoEntregaResponseDto {
    return {
      id: m.id,
      nombre: m.nombre,
      descripcion: m.descripcion ?? null,
      tipo: m.tipo,
      costo: Number(m.precio),
      costoGratisDesde:
        m.costo_gratis_desde == null ? null : Number(m.costo_gratis_desde),
      diasEstimadosMin: m.dias_estimados_min,
      diasEstimadosMax: m.dias_estimados_max,
      tiposConservacionPermitidos: (m.tipos_conservacion ??
        Object.values(TipoConservacion)) as TipoConservacion[],
      comunasCobertura: m.comunas_cobertura ?? null,
      activo: m.activo,
    };
  }

  private async buscar(id: number): Promise<MetodosEntrega> {
    const metodo = await this.repo.findOneBy({ id });
    if (!metodo)
      throw new NotFoundException('Método de entrega no encontrado.');
    return metodo;
  }

  private validarDias(min: number, max: number): void {
    if (max < min)
      throw new BadRequestException(
        'diasEstimadosMax no puede ser menor que diasEstimadosMin.',
      );
  }

  // ----------------------------------------------------------------- CRUD

  async create(
    dto: CreateMetodosEntregaDto,
  ): Promise<MetodoEntregaResponseDto> {
    if (await this.repo.existsBy({ nombre: dto.nombre }))
      throw new ConflictException(
        'Ya existe un método de entrega con ese nombre.',
      );
    this.validarDias(dto.diasEstimadosMin, dto.diasEstimadosMax);

    const metodo = await this.repo.save(
      this.repo.create({
        nombre: dto.nombre,
        descripcion: dto.descripcion ?? null,
        tipo: dto.tipo,
        precio: centavosADecimal(aCentavos(dto.costo)),
        costo_gratis_desde:
          dto.costoGratisDesde == null
            ? null
            : centavosADecimal(aCentavos(dto.costoGratisDesde)),
        dias_estimados_min: dto.diasEstimadosMin,
        dias_estimados_max: dto.diasEstimadosMax,
        tipos_conservacion: dto.tiposConservacionPermitidos,
        comunas_cobertura: dto.comunasCobertura ?? null,
        activo: dto.activo ?? true,
      }),
    );
    return this.aResponse(metodo);
  }

  async findAll(
    query: MetodosEntregaQueryDto,
    actor: Actor,
  ): Promise<MetodoEntregaResponseDto[]> {
    if (query.incluirInactivos && !actor.esAdmin)
      throw new ForbiddenException(
        'Solo un administrador puede incluir métodos inactivos.',
      );
    const metodos = await this.repo.find({
      where: query.incluirInactivos ? {} : { activo: true },
      order: { id: 'ASC' },
    });
    return metodos.map((m) => this.aResponse(m));
  }

  async findOne(id: number, actor: Actor): Promise<MetodoEntregaResponseDto> {
    const metodo = await this.buscar(id);
    if (!metodo.activo && !actor.esAdmin)
      throw new NotFoundException('Método de entrega no encontrado.');
    return this.aResponse(metodo);
  }

  async update(
    id: number,
    dto: UpdateMetodosEntregaDto,
  ): Promise<MetodoEntregaResponseDto> {
    const metodo = await this.buscar(id);

    if (dto.nombre !== undefined && dto.nombre !== metodo.nombre) {
      if (await this.repo.existsBy({ nombre: dto.nombre }))
        throw new ConflictException(
          'Ya existe un método de entrega con ese nombre.',
        );
      metodo.nombre = dto.nombre;
    }
    if (dto.descripcion !== undefined) metodo.descripcion = dto.descripcion;
    if (dto.tipo !== undefined) metodo.tipo = dto.tipo;
    if (dto.costo !== undefined)
      metodo.precio = centavosADecimal(aCentavos(dto.costo));
    if (dto.costoGratisDesde !== undefined)
      metodo.costo_gratis_desde =
        dto.costoGratisDesde == null
          ? null
          : centavosADecimal(aCentavos(dto.costoGratisDesde));
    if (dto.diasEstimadosMin !== undefined)
      metodo.dias_estimados_min = dto.diasEstimadosMin;
    if (dto.diasEstimadosMax !== undefined)
      metodo.dias_estimados_max = dto.diasEstimadosMax;
    if (dto.tiposConservacionPermitidos !== undefined)
      metodo.tipos_conservacion = dto.tiposConservacionPermitidos;
    if (dto.comunasCobertura !== undefined)
      metodo.comunas_cobertura = dto.comunasCobertura;
    if (dto.activo !== undefined) metodo.activo = dto.activo;

    this.validarDias(metodo.dias_estimados_min, metodo.dias_estimados_max);
    return this.aResponse(await this.repo.save(metodo));
  }

  async remove(id: number): Promise<{ mensaje: string }> {
    const metodo = await this.buscar(id);
    if (await this.pedidos.existsBy({ metodo_entrega_id: id }))
      throw new ConflictException(
        'El método de entrega está asociado a pedidos; desactívalo (activo: false) en lugar de eliminarlo.',
      );
    await this.repo.remove(metodo);
    return { mensaje: 'Método de entrega eliminado correctamente.' };
  }

  // ------------------------------------------------------------ evaluación

  /**
   * Evalúa si un método sirve para los productos y la comuna indicados y
   * calcula costo y plazo. El plazo de la zona de destino (si está definido)
   * prevalece sobre el del método.
   */
  evaluar(
    metodo: MetodosEntrega,
    contexto: {
      tiposConservacion: string[];
      subtotalCentavos: number;
      comuna?: string | null;
      zona: ZonaDespacho | null;
      tiempoZona: TiempoEntrega | null;
    },
  ): EvaluacionEntrega {
    let motivo: string | null = null;
    const esDomicilio = metodo.tipo === TipoEntrega.DOMICILIO;

    if (!metodo.activo) {
      motivo = 'El método de entrega no está disponible.';
    } else if (esDomicilio && !contexto.comuna?.trim()) {
      motivo = 'Indica la comuna de despacho.';
    } else if (
      esDomicilio &&
      metodo.comunas_cobertura?.length &&
      !metodo.comunas_cobertura.some(
        (c) => normalizarTexto(c) === normalizarTexto(contexto.comuna ?? ''),
      )
    ) {
      motivo = `Sin cobertura en ${contexto.comuna}.`;
    } else if (metodo.tipos_conservacion) {
      const permitidos = metodo.tipos_conservacion;
      const noSoportados = [...new Set(contexto.tiposConservacion)].filter(
        (t) => !permitidos.includes(t),
      );
      if (noSoportados.length)
        motivo = `No transporta productos con conservación: ${noSoportados.join(', ')}.`;
    }

    const base = aCentavos(metodo.precio);
    const gratis =
      metodo.costo_gratis_desde != null &&
      contexto.subtotalCentavos >= aCentavos(metodo.costo_gratis_desde);

    const usaZona = esDomicilio && contexto.tiempoZona;
    return {
      metodo,
      zona: contexto.zona,
      costoCentavos: gratis ? 0 : base,
      gratis,
      diasMin: usaZona
        ? contexto.tiempoZona!.dias_minimo
        : metodo.dias_estimados_min,
      diasMax: usaZona
        ? contexto.tiempoZona!.dias_maximo
        : metodo.dias_estimados_max,
      disponible: motivo === null,
      motivoNoDisponible: motivo,
    };
  }

  aCotizado(e: EvaluacionEntrega): MetodoEntregaCotizadoDto {
    return {
      id: e.metodo.id,
      nombre: e.metodo.nombre,
      tipo: e.metodo.tipo,
      costo: centavosAPesos(e.costoCentavos),
      gratis: e.gratis,
      diasEstimadosMin: e.diasMin,
      diasEstimadosMax: e.diasMax,
      disponible: e.disponible,
      motivoNoDisponible: e.motivoNoDisponible,
    };
  }

  private async contextoDeLineas(
    lineas: LineaCotizacion[],
    comuna: string | null | undefined,
    manager?: EntityManager,
  ) {
    const zona = await this.zonas.resolverPorComuna(comuna, manager);
    const tiempoZona = zona
      ? await this.tiempos.buscarPorZona(zona.id, manager)
      : null;
    return {
      tiposConservacion: lineas.map(
        (l) => l.producto.tipo_conservacion ?? TipoConservacion.AMBIENTE,
      ),
      subtotalCentavos: lineas.reduce(
        (suma, l) =>
          suma +
          precioUnitarioVigenteCentavos(
            l.producto.precio,
            l.producto.descuento,
          ) *
            l.cantidad,
        0,
      ),
      comuna,
      zona,
      tiempoZona,
    };
  }

  /** Cotiza todos los métodos activos para los productos indicados. */
  async cotizar(dto: CotizarEntregaDto): Promise<CotizacionEntregaResponseDto> {
    const cantidades = new Map<number, number>();
    for (const item of dto.items)
      cantidades.set(
        item.productoId,
        (cantidades.get(item.productoId) ?? 0) + item.cantidad,
      );

    const productos = await this.productos.findBy({
      id: In([...cantidades.keys()]),
    });
    const faltantes = [...cantidades.keys()].filter(
      (id) => !productos.some((p) => p.id === id),
    );
    if (faltantes.length)
      throw new NotFoundException(
        `Productos no encontrados: ${faltantes.join(', ')}.`,
      );

    const lineas = productos.map((producto) => ({
      producto,
      cantidad: cantidades.get(producto.id)!,
    }));
    const contexto = await this.contextoDeLineas(lineas, dto.comuna);
    const metodos = await this.repo.find({
      where: { activo: true },
      order: { id: 'ASC' },
    });

    return {
      subtotalProductos: centavosAPesos(contexto.subtotalCentavos),
      metodos: metodos.map((m) => this.aCotizado(this.evaluar(m, contexto))),
    };
  }

  /**
   * Evalúa un método concreto (sin lanzar si no está disponible para los
   * productos o la comuna: devuelve `disponible: false` y el motivo). Lanza
   * 404 si el método no existe o está inactivo.
   */
  async evaluarMetodo(
    manager: EntityManager,
    metodoId: number,
    lineas: LineaCotizacion[],
    comuna: string | null | undefined,
  ): Promise<EvaluacionEntrega> {
    const metodo = await manager
      .getRepository(MetodosEntrega)
      .findOneBy({ id: metodoId });
    if (!metodo || !metodo.activo)
      throw new NotFoundException('Método de entrega no encontrado.');

    const contexto = await this.contextoDeLineas(lineas, comuna, manager);
    return this.evaluar(metodo, contexto);
  }

  /**
   * Igual que `evaluarMetodo`, pero lanza 422 si el método no sirve para esos
   * productos / esa comuna. Es la validación previa a crear un pedido.
   */
  async evaluarParaPedido(
    manager: EntityManager,
    metodoId: number,
    lineas: LineaCotizacion[],
    comuna: string | null | undefined,
  ): Promise<EvaluacionEntrega> {
    const evaluacion = await this.evaluarMetodo(
      manager,
      metodoId,
      lineas,
      comuna,
    );
    if (!evaluacion.disponible)
      throw new UnprocessableEntityException(
        `El método de entrega "${evaluacion.metodo.nombre}" no está disponible: ${evaluacion.motivoNoDisponible}`,
      );
    return evaluacion;
  }
}
