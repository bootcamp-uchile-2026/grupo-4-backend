import { Module } from '@nestjs/common';
import { AutenticacionModule } from '../autenticacion/autenticacion.module';
import { RecuperacionPasswordModule } from '../recuperacion-password/recuperacion-password.module';
import { VerificacionCorreoController } from './verificacion-correo.controller';

@Module({
  imports: [AutenticacionModule, RecuperacionPasswordModule],
  controllers: [VerificacionCorreoController],
})
export class VerificacionCorreoModule {}
