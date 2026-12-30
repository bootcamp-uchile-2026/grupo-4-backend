import { TypeOrmModule } from '@nestjs/typeorm';
import { Module } from '@nestjs/common';
import { AutenticacionModule } from '../autenticacion/autenticacion.module';
import { Pedido } from '../pedidos/entities/pedido.entity';
import { HistorialEstadoPedido } from './entities/historial-estado-pedido.entity';
import { EstadoPedidosService } from './estado-pedidos.service';
import { EstadoPedidosController } from './estado-pedidos.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([HistorialEstadoPedido, Pedido]),
    AutenticacionModule,
  ],
  controllers: [EstadoPedidosController],
  providers: [EstadoPedidosService],
  exports: [EstadoPedidosService],
})
export class EstadoPedidosModule {}
