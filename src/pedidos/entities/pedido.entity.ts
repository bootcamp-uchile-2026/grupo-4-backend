import {
  Column,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Usuario } from '../../usuarios/entities/usuario.entity';
import { Direccion } from '../../direcciones/entities/direccion.entity';
import { MetodosEntrega } from '../../metodos-entrega/entities/metodos-entrega.entity';
import type { EstadoPedidoDb } from '../enums/estado-pedido.enum';

@Entity('pedidos')
@Index('uq_pedido_beneficio', ['usuario_id', 'mes_beneficio'], { unique: true })
export class Pedido {
  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0 })
  descuento_despacho!: string;
  @Column({ type: 'char', length: 7, nullable: true })
  mes_beneficio!: string | null;

  @PrimaryGeneratedColumn({ type: 'int', unsigned: true })
  id!: number;

  @Column({ type: 'int', unsigned: true, nullable: false })
  usuario_id!: number;

  @Column({ type: 'int', unsigned: true, nullable: false })
  direccion_id!: number;

  @Column({ type: 'int', unsigned: true, nullable: true })
  metodo_entrega_id?: number | null;

  @Column({
    type: 'enum',
    enum: [
      'PENDING',
      'CONFIRMED',
      'PREPARING',
      'SHIPPED',
      'DELIVERED',
      'CANCELLED',
    ],
    nullable: false,
    default: 'PENDING',
  })
  estado!: EstadoPedidoDb;

  /** Total del pedido: subtotal de ítems + costo de envío. */
  @Column({
    type: 'decimal',
    precision: 12,
    scale: 2,
    nullable: false,
    default: 0,
  })
  total!: string;

  @Column({
    type: 'decimal',
    precision: 12,
    scale: 2,
    nullable: false,
    default: 0,
  })
  costo_envio!: string;

  @Column({
    type: 'timestamp',
    nullable: false,
    default: () => 'CURRENT_TIMESTAMP',
  })
  creado_en!: Date;

  @ManyToOne(() => Usuario, { nullable: false, onDelete: 'NO ACTION' })
  @JoinColumn({ name: 'usuario_id', referencedColumnName: 'id' })
  rel_usuario!: Usuario;

  @ManyToOne(() => Direccion, { nullable: false, onDelete: 'NO ACTION' })
  @JoinColumn({ name: 'direccion_id', referencedColumnName: 'id' })
  rel_direccion!: Direccion;

  @ManyToOne(() => MetodosEntrega, { nullable: true, onDelete: 'NO ACTION' })
  @JoinColumn({ name: 'metodo_entrega_id', referencedColumnName: 'id' })
  rel_metodo_entrega?: MetodosEntrega | null;
}
