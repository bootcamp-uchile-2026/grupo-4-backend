import { AutenticacionModule } from '../autenticacion/autenticacion.module';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Producto } from '../productos/entities/producto.entity';
import { StockService } from './stock.service';
import { StockProductoController } from './stock.controller';

@Module({
  imports: [AutenticacionModule, TypeOrmModule.forFeature([Producto])],
  controllers: [StockProductoController],
  providers: [StockService],
})
export class StockModule {}
