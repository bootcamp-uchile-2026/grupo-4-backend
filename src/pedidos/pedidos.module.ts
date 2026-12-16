import { TypeOrmModule } from '@nestjs/typeorm';
import { Module } from '@nestjs/common';
import { AutenticacionModule } from '../autenticacion/autenticacion.module';
import { EstadoPedidosModule } from '../estado-pedidos/estado-pedidos.module';
import { MetodosEntregaModule } from '../metodos-entrega/metodos-entrega.module';
import { Pedido } from './entities/pedido.entity';
import { PedidoItem } from './entities/pedido-item.entity';
import { Pago } from './entities/pago.entity';
import { PedidosService } from './pedidos.service';
import { PedidosController } from './pedidos.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([Pago, PedidoItem, Pedido]),
    AutenticacionModule,
    MetodosEntregaModule,
    EstadoPedidosModule,
  ],
  controllers: [PedidosController],
  providers: [PedidosService],
  exports: [PedidosService],
})
export class PedidosModule {}
