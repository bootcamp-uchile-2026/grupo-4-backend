import {
  Column,
  Entity,
  PrimaryGeneratedColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Usuario } from '../../usuarios/entities/usuario.entity';

@Entity('tokens_recuperacion')
export class TokenRecuperacion {
  @PrimaryGeneratedColumn({ type: 'int', unsigned: true })
  id!: number;

  @Column({ type: 'int', unsigned: true, nullable: false })
  usuario_id!: number;

  @Column({ type: 'varchar', length: 255, nullable: false })
  token_hash!: string;
  @Column({ type: 'varchar', length: 16, default: 'recuperacion' })
  finalidad!: 'recuperacion' | 'verificacion';
  @Column({ type: 'char', length: 64, nullable: true })
  huella!: string | null;

  @Column({ type: 'datetime', nullable: false })
  expira_en!: Date;

  @Column({ type: 'datetime', nullable: true })
  usado_en?: Date | null;

  @ManyToOne(() => Usuario, { nullable: false, onDelete: 'NO ACTION' })
  @JoinColumn({ name: 'usuario_id', referencedColumnName: 'id' })
  rel_usuario!: Usuario;
}
