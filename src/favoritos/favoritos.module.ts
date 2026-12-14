import { AutenticacionModule } from '../autenticacion/autenticacion.module';
import { Producto } from '../productos/entities/producto.entity';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Favorito } from './entities/favorito.entity';
import { Module } from '@nestjs/common';
import { FavoritosService } from './favoritos.service';
import { FavoritosController } from './favoritos.controller';

@Module({
  imports: [
    AutenticacionModule,
    TypeOrmModule.forFeature([Favorito, Producto]),
  ],
  controllers: [FavoritosController],
  providers: [FavoritosService],
})
export class FavoritosModule {}
