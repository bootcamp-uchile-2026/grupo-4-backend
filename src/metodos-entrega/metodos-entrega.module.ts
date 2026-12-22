import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AutenticacionModule } from '../autenticacion/autenticacion.module';
import { Pedido } from '../pedidos/entities/pedido.entity';
import { Producto } from '../productos/entities/producto.entity';
import { TiemposEntregaModule } from '../tiempos-entrega/tiempos-entrega.module';
import { ZonasDespachoModule } from '../zonas-despacho/zonas-despacho.module';
import { MetodosEntrega } from './entities/metodos-entrega.entity';
import {
  ConsultaEntregaController,
  MetodosEntregaController,
} from './metodos-entrega.controller';
import { MetodosEntregaService } from './metodos-entrega.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([MetodosEntrega, Producto, Pedido]),
    AutenticacionModule,
    ZonasDespachoModule,
    TiemposEntregaModule,
  ],
  controllers: [ConsultaEntregaController, MetodosEntregaController],
  providers: [MetodosEntregaService],
  exports: [MetodosEntregaService],
})
export class MetodosEntregaModule {}
