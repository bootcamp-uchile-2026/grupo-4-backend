import { Column, Entity, PrimaryColumn, JoinColumn, ManyToOne } from 'typeorm';
import { Producto } from './producto.entity';
abstract class ElementoFicha {
  @PrimaryColumn({ type: 'int', unsigned: true }) producto_id!: number;
  @PrimaryColumn({ type: 'smallint', unsigned: true }) posicion!: number;
  @ManyToOne(() => Producto, { onDelete: 'CASCADE', nullable: false })
  @JoinColumn({ name: 'producto_id' })
  producto!: Producto;
}
@Entity('producto_perfil_sensorial')
export class AtributoSensorial extends ElementoFicha {
  @Column({ length: 80 }) nombre!: string;
  @Column({ type: 'tinyint', unsigned: true }) nivel!: number;
  @Column({ length: 180 }) texto!: string;
}
@Entity('producto_acompanamientos')
export class Acompanamiento extends ElementoFicha {
  @Column({ length: 120 }) nombre!: string;
}
