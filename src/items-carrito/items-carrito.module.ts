import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AutenticacionModule } from '../autenticacion/autenticacion.module';
import { CarritoModule } from '../carrito/carrito.module';
import { Carrito } from '../carrito/entities/carrito.entity';
import { CartItem } from '../carrito/entities/cart-item.entity';
import { Producto } from '../productos/entities/producto.entity';
import { ItemsCarritoService } from './items-carrito.service';
import { ItemsCarritoController } from './items-carrito.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([CartItem, Carrito, Producto]),
    AutenticacionModule,
    CarritoModule,
  ],
  controllers: [ItemsCarritoController],
  providers: [ItemsCarritoService],
})
export class ItemsCarritoModule {}
