import {
  Column,
  Entity,
  PrimaryGeneratedColumn,
  OneToOne,
  JoinColumn,
} from 'typeorm';
import { ZonaDespacho } from '../../zonas-despacho/entities/zona-despacho.entity';

@Entity('tiempos_entrega')
export class TiempoEntrega {
  @PrimaryGeneratedColumn({ type: 'int', unsigned: true })
  id!: number;

  @Column({ type: 'int', unsigned: true, nullable: false, unique: true })
  zona_id!: number;

  @Column({ type: 'smallint', unsigned: true, nullable: false })
  dias_minimo!: number;

  @Column({ type: 'smallint', unsigned: true, nullable: false })
  dias_maximo!: number;

  @OneToOne(() => ZonaDespacho, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'zona_id', referencedColumnName: 'id' })
  rel_zona!: ZonaDespacho;
}
