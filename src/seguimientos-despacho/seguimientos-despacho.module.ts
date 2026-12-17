import { TypeOrmModule } from '@nestjs/typeorm';
import { SeguimientoDespacho } from './entities/seguimiento-despacho.entity';
import { Module } from '@nestjs/common';
import { AutenticacionModule } from '../autenticacion/autenticacion.module';
import { DespachosModule } from '../despachos/despachos.module';
import {
  SeguimientosDespachoController,
  AvancesDespachoController,
} from './seguimientos-despacho.controller';
import { SeguimientosDespachoService } from './seguimientos-despacho.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([SeguimientoDespacho]),
    AutenticacionModule,
    DespachosModule,
  ],
  controllers: [SeguimientosDespachoController, AvancesDespachoController],
  providers: [SeguimientosDespachoService],
})
export class SeguimientosDespachoModule {}
