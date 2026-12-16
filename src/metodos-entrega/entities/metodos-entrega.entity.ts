import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';
import { TipoEntrega } from '../enum/tipos-entrega.enum';

@Entity('metodos_entrega')
export class MetodosEntrega {
  @PrimaryGeneratedColumn({ type: 'int', unsigned: true })
  id!: number;

  @Column({ type: 'varchar', length: 120, nullable: false, unique: true })
  nombre!: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  descripcion?: string | null;

  /** DOMICILIO o RETIRO_EN_TIENDA. */
  @Column({
    type: 'varchar',
    length: 30,
    nullable: false,
    default: 'DOMICILIO',
  })
  tipo!: TipoEntrega;

  /** Costo del envío. La columna se llama `precio` por el esquema original. */
  @Column({
    type: 'decimal',
    precision: 12,
    scale: 2,
    nullable: false,
    default: 0,
  })
  precio!: string;

  @Column({ type: 'decimal', precision: 12, scale: 2, nullable: true })
  costo_gratis_desde?: string | null;

  @Column({ type: 'smallint', unsigned: true, nullable: false, default: 1 })
  dias_estimados_min!: number;

  @Column({ type: 'smallint', unsigned: true, nullable: false, default: 3 })
  dias_estimados_max!: number;

  /** Tipos de conservación que puede transportar. null = todos. */
  @Column({ type: 'simple-json', nullable: true })
  tipos_conservacion?: string[] | null;

  /** Comunas con cobertura. null = todo el país. */
  @Column({ type: 'simple-json', nullable: true })
  comunas_cobertura?: string[] | null;

  @Column({ type: 'boolean', nullable: false, default: true })
  activo!: boolean;
}
