import {
  Column,
  Entity,
  PrimaryGeneratedColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Usuario } from '../../usuarios/entities/usuario.entity';
import { Suscripcion } from './suscripcion.entity';

@Entity('suscripciones_usuarios')
export class SuscripcionUsuario {
  @PrimaryGeneratedColumn({ type: 'int', unsigned: true })
  id!: number;

  @Column({ type: 'int', unsigned: true, nullable: false })
  usuario_id!: number;

  @Column({ type: 'int', unsigned: true, nullable: false })
  suscripcion_id!: number;

  @Column({
    type: 'timestamp',
    nullable: false,
    default: () => 'CURRENT_TIMESTAMP',
  })
  fecha_inicio!: Date;

  @Column({ type: 'varchar', length: 30, nullable: false, default: 'ACTIVA' })
  estado!: string;

  @Column({ type: 'int', unsigned: true, nullable: true }) direccion_id!:
    number | null;
  @Column({ type: 'int', unsigned: true, nullable: true }) metodo_pago_id!:
    number | null;
  @Column({ type: 'varchar', length: 12, nullable: true }) estilo_kit!:
    string | null;
  @Column({ type: 'json', nullable: true }) regalos!: string[] | null;
  @Column({ type: 'json', nullable: true }) dias_entrega!: number[] | null;
  @Column({ type: 'date', nullable: true }) pausa_hasta!: string | null;
  @ManyToOne(() => Usuario, { nullable: false, onDelete: 'NO ACTION' })
  @JoinColumn({ name: 'usuario_id', referencedColumnName: 'id' })
  rel_usuario!: Usuario;

  @ManyToOne(() => Suscripcion, { nullable: false, onDelete: 'NO ACTION' })
  @JoinColumn({ name: 'suscripcion_id', referencedColumnName: 'id' })
  rel_suscripcion!: Suscripcion;
}
