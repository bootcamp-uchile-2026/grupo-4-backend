import { Module } from '@nestjs/common';
import { AutenticacionModule } from '../autenticacion/autenticacion.module';
import { PasarelaSimuladaService } from './pasarela-simulada.service';
import { TarjetasService } from './tarjetas.service';
import { TarjetasController } from './tarjetas.controller';

@Module({
  imports: [AutenticacionModule],
  controllers: [TarjetasController],
  providers: [TarjetasService, PasarelaSimuladaService],
  exports: [PasarelaSimuladaService],
})
export class TarjetasModule {}
