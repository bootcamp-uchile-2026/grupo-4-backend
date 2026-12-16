import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AutenticacionModule } from '../autenticacion/autenticacion.module';
import { ZonaDespacho } from '../zonas-despacho/entities/zona-despacho.entity';
import { TiempoEntrega } from './entities/tiempo-entrega.entity';
import { TiemposEntregaController } from './tiempos-entrega.controller';
import { TiemposEntregaService } from './tiempos-entrega.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([TiempoEntrega, ZonaDespacho]),
    AutenticacionModule,
  ],
  controllers: [TiemposEntregaController],
  providers: [TiemposEntregaService],
  exports: [TiemposEntregaService],
})
export class TiemposEntregaModule {}
