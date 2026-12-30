import { SuscripcionUsuario } from './entities/suscripcion-usuario.entity';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Suscripcion } from './entities/suscripcion.entity';
import { SuscripcionProducto } from './entities/suscripcion-producto.entity';
import { AutenticacionModule } from '../autenticacion/autenticacion.module';
import { Module } from '@nestjs/common';
import { SuscripcionesService } from './suscripciones.service';
import { SuscripcionesController } from './suscripciones.controller';

import { MiSuscripcionController } from './mi-suscripcion.controller';
import { MiSuscripcionService } from './mi-suscripcion.service';

@Module({
  imports: [
    AutenticacionModule,
    TypeOrmModule.forFeature([
      SuscripcionProducto,
      SuscripcionUsuario,
      Suscripcion,
    ]),
  ],
  controllers: [SuscripcionesController, MiSuscripcionController],
  providers: [SuscripcionesService, MiSuscripcionService],
})
export class SuscripcionesModule {}
