import {
  Column,
  Entity,
  PrimaryGeneratedColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Pedido } from '../../pedidos/entities/pedido.entity';
import { ZonaDespacho } from '../../zonas-despacho/entities/zona-despacho.entity';
import { EstadoDespacho } from '../enums/estado-despacho.enum';

@Entity('despachos')
export class Despacho {
  @PrimaryGeneratedColumn({ type: 'int', unsigned: true })
  id!: number;

  @Column({ type: 'int', unsigned: true, nullable: false, unique: true })
  pedido_id!: number;

  @Column({ type: 'int', unsigned: true, nullable: true })
  zona_id?: number | null;

  @Column({ type: 'varchar', length: 40, nullable: false })
  estado!: EstadoDespacho;

  @Column({ type: 'varchar', length: 120, nullable: true })
  codigo_seguimiento?: string | null;

  /** Fecha prometida al cliente (YYYY-MM-DD). */
  @Column({ type: 'date', nullable: true })
  fecha_estimada_entrega?: string | null;

  @ManyToOne(() => Pedido, { nullable: false, onDelete: 'NO ACTION' })
  @JoinColumn({ name: 'pedido_id', referencedColumnName: 'id' })
  rel_pedido!: Pedido;

  @ManyToOne(() => ZonaDespacho, { nullable: true, onDelete: 'NO ACTION' })
  @JoinColumn({ name: 'zona_id', referencedColumnName: 'id' })
  rel_zona?: ZonaDespacho | null;
}
