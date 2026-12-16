import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AutenticacionModule } from '../autenticacion/autenticacion.module';
import { Pedido } from '../pedidos/entities/pedido.entity';
import { ConfirmacionCompraService } from './confirmacion-compra.service';
import { ConfirmacionCompraController } from './confirmacion-compra.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Pedido]), AutenticacionModule],
  controllers: [ConfirmacionCompraController],
  providers: [ConfirmacionCompraService],
  exports: [ConfirmacionCompraService],
})
export class ConfirmacionCompraModule {}
