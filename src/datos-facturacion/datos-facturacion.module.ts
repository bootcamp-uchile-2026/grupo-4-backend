import { TypeOrmModule } from '@nestjs/typeorm';
import { DatosFacturacion } from './entities/datos-facturacion.entity';
import { Module } from '@nestjs/common';
import { AutenticacionModule } from '../autenticacion/autenticacion.module';
import { Pedido } from '../pedidos/entities/pedido.entity';
import { DatosFacturacionService } from './datos-facturacion.service';
import { DatosFacturacionController } from './datos-facturacion.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([DatosFacturacion, Pedido]),
    AutenticacionModule,
  ],
  controllers: [DatosFacturacionController],
  providers: [DatosFacturacionService],
  exports: [DatosFacturacionService],
})
export class DatosFacturacionModule {}
