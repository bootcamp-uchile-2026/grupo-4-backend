import { TypeOrmModule } from '@nestjs/typeorm';
import { Despacho } from './entities/despacho.entity';
import { Module } from '@nestjs/common';
import { AutenticacionModule } from '../autenticacion/autenticacion.module';
import { EstadoPedidosModule } from '../estado-pedidos/estado-pedidos.module';
import { ZonasDespachoModule } from '../zonas-despacho/zonas-despacho.module';
import { DespachosController } from './despachos.controller';
import { DespachosService } from './despachos.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([Despacho]),
    AutenticacionModule,
    EstadoPedidosModule,
    ZonasDespachoModule,
  ],
  controllers: [DespachosController],
  providers: [DespachosService],
  exports: [DespachosService],
})
export class DespachosModule {}
