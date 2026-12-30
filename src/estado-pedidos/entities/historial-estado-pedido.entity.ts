import {
  Column,
  Entity,
  PrimaryGeneratedColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Pedido } from '../../pedidos/entities/pedido.entity';
import { Usuario } from '../../usuarios/entities/usuario.entity';

@Entity('historial_estados_pedido')
export class HistorialEstadoPedido {
  @PrimaryGeneratedColumn({ type: 'int', unsigned: true })
  id!: number;

  @Column({ type: 'int', unsigned: true, nullable: false })
  pedido_id!: number;

  /** Estado previo (código de BD). Es null en el registro de creación. */
  @Column({ type: 'varchar', length: 30, nullable: true })
  estado_anterior?: string | null;

  /** Estado nuevo (código de BD, p. ej. `CONFIRMED`). */
  @Column({ type: 'varchar', length: 30, nullable: false })
  estado!: string;

  @Column({ type: 'int', unsigned: true, nullable: true })
  usuario_id?: number | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  comentario?: string | null;

  @Column({
    type: 'timestamp',
    nullable: false,
    default: () => 'CURRENT_TIMESTAMP',
  })
  fecha!: Date;

  @ManyToOne(() => Pedido, { nullable: false, onDelete: 'NO ACTION' })
  @JoinColumn({ name: 'pedido_id', referencedColumnName: 'id' })
  rel_pedido!: Pedido;

  @ManyToOne(() => Usuario, { nullable: true, onDelete: 'NO ACTION' })
  @JoinColumn({ name: 'usuario_id', referencedColumnName: 'id' })
  rel_usuario?: Usuario | null;
}
