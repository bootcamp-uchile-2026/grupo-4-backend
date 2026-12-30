import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AutenticacionModule } from '../autenticacion/autenticacion.module';
import { ZonaDespacho } from './entities/zona-despacho.entity';
import { ZonasDespachoController } from './zonas-despacho.controller';
import { ZonasDespachoService } from './zonas-despacho.service';

@Module({
  imports: [TypeOrmModule.forFeature([ZonaDespacho]), AutenticacionModule],
  controllers: [ZonasDespachoController],
  providers: [ZonasDespachoService],
  exports: [ZonasDespachoService],
})
export class ZonasDespachoModule {}
