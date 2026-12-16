import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AutenticacionModule } from '../autenticacion/autenticacion.module';
import { PedidoItem } from '../pedidos/entities/pedido-item.entity';
import { Pedido } from '../pedidos/entities/pedido.entity';
import { PedidosModule } from '../pedidos/pedidos.module';
import { DetallePedidosService } from './detalle-pedidos.service';
import { DetallePedidosController } from './detalle-pedidos.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([Pedido, PedidoItem]),
    AutenticacionModule,
    PedidosModule,
  ],
  controllers: [DetallePedidosController],
  providers: [DetallePedidosService],
})
export class DetallePedidosModule {}
