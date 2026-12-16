import { PartialType } from '@nestjs/swagger';
import { DatosFacturacionCheckoutDto } from './datos-facturacion-checkout.dto';

/** Todos los campos son opcionales; el pedido no puede cambiarse. */
export class UpdateDatosFacturacionDto extends PartialType(
  DatosFacturacionCheckoutDto,
) {}
