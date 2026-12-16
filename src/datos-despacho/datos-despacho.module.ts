import { Module } from '@nestjs/common';
import { AutenticacionModule } from '../autenticacion/autenticacion.module';
import { DireccionesModule } from '../direcciones/direcciones.module';
import { DatosDespachoService } from './datos-despacho.service';
import { DatosDespachoController } from './datos-despacho.controller';

@Module({
  imports: [DireccionesModule, AutenticacionModule],
  controllers: [DatosDespachoController],
  providers: [DatosDespachoService],
})
export class DatosDespachoModule {}
