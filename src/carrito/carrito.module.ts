import { TypeOrmModule } from '@nestjs/typeorm';
import { Module } from '@nestjs/common';
import { AutenticacionModule } from '../autenticacion/autenticacion.module';
import { Producto } from '../productos/entities/producto.entity';
import { Carrito } from './entities/carrito.entity';
import { CartItem } from './entities/cart-item.entity';
import { CarritoService } from './carrito.service';
import { CarritoController } from './carrito.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([Carrito, CartItem, Producto]),
    AutenticacionModule,
  ],
  controllers: [CarritoController],
  providers: [CarritoService],
  exports: [CarritoService],
})
export class CarritoModule {}
