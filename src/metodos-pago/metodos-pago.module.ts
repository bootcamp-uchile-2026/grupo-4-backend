import { TypeOrmModule } from '@nestjs/typeorm';
import { Module } from '@nestjs/common';
import { AutenticacionModule } from '../autenticacion/autenticacion.module';
import { Pago } from '../pedidos/entities/pago.entity';
import { TarjetasModule } from '../tarjetas/tarjetas.module';
import { MetodosPago } from './entities/metodos-pago.entity';
import { MetodosPagoService } from './metodos-pago.service';
import { MetodosPagoController } from './metodos-pago.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([MetodosPago, Pago]),
    AutenticacionModule,
    TarjetasModule,
  ],
  controllers: [MetodosPagoController],
  providers: [MetodosPagoService],
  exports: [MetodosPagoService],
})
export class MetodosPagoModule {}
