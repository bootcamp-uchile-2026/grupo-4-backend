import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('zonas_despacho')
export class ZonaDespacho {
  @PrimaryGeneratedColumn({ type: 'int', unsigned: true })
  id!: number;

  @Column({ type: 'varchar', length: 120, nullable: false, unique: true })
  nombre!: string;

  /** Comunas que cubre la zona (se usa para resolver la zona de un pedido). */
  @Column({ type: 'simple-json', nullable: true })
  comunas?: string[] | null;

  @Column({ type: 'boolean', nullable: false, default: true })
  activa!: boolean;
}
