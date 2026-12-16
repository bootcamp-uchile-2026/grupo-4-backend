import { OmitType } from '@nestjs/swagger';
import { CreateDatosFacturacionDto } from './create-datos-facturacion.dto';

/** Datos de facturación enviados dentro del checkout (el pedido aún no existe). */
export class DatosFacturacionCheckoutDto extends OmitType(
  CreateDatosFacturacionDto,
  ['pedidoId'] as const,
) {}
