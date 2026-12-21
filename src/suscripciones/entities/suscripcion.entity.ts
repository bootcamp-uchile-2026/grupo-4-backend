import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('suscripciones')
export class Suscripcion {
  @Column({ type: 'int', unsigned: true, nullable: true })
  productos_mes!: number | null;

  @Column({ type: 'tinyint', unsigned: true, default: 0 })
  regalos_kit!: number;

  @Column({ type: 'tinyint', unsigned: true, default: 1 })
  max_entregas!: number;

  @Column({ type: 'int', unsigned: true, default: 0 })
  tope_despacho_extra!: number;

  @PrimaryGeneratedColumn({ type: 'int', unsigned: true })
  id!: number;

  @Column({ type: 'varchar', length: 150, nullable: false })
  nombre!: string;

  @Column({ type: 'text', nullable: true })
  descripcion?: string | null;

  @Column({ type: 'decimal', precision: 12, scale: 2, nullable: false })
  precio!: string;

  @Column({ type: 'boolean', nullable: false, default: true })
  activa!: boolean;
}
