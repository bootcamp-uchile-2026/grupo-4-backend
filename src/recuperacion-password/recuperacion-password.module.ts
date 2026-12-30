import { CorreoService } from './correo.service';
import { TokensCorreoService } from './tokens-correo.service';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Usuario } from '../usuarios/entities/usuario.entity';
import { TokenRecuperacion } from './entities/token-recuperacion.entity';
import { RecuperacionPasswordController } from './recuperacion-password.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Usuario, TokenRecuperacion])],
  controllers: [RecuperacionPasswordController],
  providers: [CorreoService, TokensCorreoService],
  exports: [TokensCorreoService],
})
export class RecuperacionPasswordModule {}
