import { TypeOrmModule } from '@nestjs/typeorm';
import { Module } from '@nestjs/common';
import { AutenticacionModule } from '../autenticacion/autenticacion.module';
import { Pedido } from '../pedidos/entities/pedido.entity';
import { Direccion } from './entities/direccion.entity';
import { DireccionesService } from './direcciones.service';
import { DireccionesController } from './direcciones.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Direccion, Pedido]), AutenticacionModule],
  controllers: [DireccionesController],
  providers: [DireccionesService],
  exports: [DireccionesService],
})
export class DireccionesModule {}
