import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { ArchivosModule } from '../archivos/archivos.module';
import { Proveedor } from '../proveedores/entities/proveedor.entity';
import { Usuario } from './entities/usuario.entity';
import { Rol } from '../roles/entities/rol.entity';
import { UsuariosService } from './usuarios.service';
import { UsuariosController } from './usuarios.controller';
import { AutenticacionModule } from '../autenticacion/autenticacion.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Usuario, Rol, Proveedor]),
    ArchivosModule,
    AutenticacionModule,
  ],
  controllers: [UsuariosController],
  providers: [UsuariosService],
  exports: [UsuariosService],
})
export class UsuariosModule {}
