import { Module } from '@nestjs/common';
import { AutenticacionModule } from '../autenticacion/autenticacion.module';
import { CarritoModule } from '../carrito/carrito.module';
import { ConfirmacionCompraModule } from '../confirmacion-compra/confirmacion-compra.module';
import { DatosFacturacionModule } from '../datos-facturacion/datos-facturacion.module';
import { DespachosModule } from '../despachos/despachos.module';
import { EstadoPedidosModule } from '../estado-pedidos/estado-pedidos.module';
import { MetodosEntregaModule } from '../metodos-entrega/metodos-entrega.module';
import { PedidosModule } from '../pedidos/pedidos.module';
import { TarjetasModule } from '../tarjetas/tarjetas.module';
import { CheckoutService } from './checkout.service';
import { CheckoutController } from './checkout.controller';

@Module({
  imports: [
    AutenticacionModule,
    CarritoModule,
    PedidosModule,
    EstadoPedidosModule,
    DespachosModule,
    DatosFacturacionModule,
    MetodosEntregaModule,
    TarjetasModule,
    ConfirmacionCompraModule,
  ],
  controllers: [CheckoutController],
  providers: [CheckoutService],
})
export class CheckoutModule {}
