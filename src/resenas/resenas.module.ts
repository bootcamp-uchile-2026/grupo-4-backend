import { AutenticacionModule } from '../autenticacion/autenticacion.module';
import { PedidoItem } from '../pedidos/entities/pedido-item.entity';
import { Producto } from '../productos/entities/producto.entity';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Resena } from './entities/resena.entity';
import { Module } from '@nestjs/common';
import { ResenasService } from './resenas.service';
import { ResenasController } from './resenas.controller';

@Module({
  imports: [
    AutenticacionModule,
    TypeOrmModule.forFeature([Resena, Producto, PedidoItem]),
  ],
  controllers: [ResenasController],
  providers: [ResenasService],
})
export class ResenasModule {}
