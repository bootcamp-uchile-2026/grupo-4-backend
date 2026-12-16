import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsPositive, ValidateNested } from 'class-validator';
import { DatosFacturacionCheckoutDto } from '../../datos-facturacion/dto/datos-facturacion-checkout.dto';

export class CreateCheckoutDto {
  @ApiProperty({
    example: 1,
    minimum: 1,
    description:
      'Dirección de despacho (de GET /datos-despacho o /direcciones). Debe ser del usuario.',
  })
  @Type(() => Number)
  @IsInt({ message: 'direccionId debe ser un número entero' })
  @IsPositive({ message: 'direccionId debe ser mayor que 0' })
  direccionId: number;

  @ApiProperty({
    example: 1,
    minimum: 1,
    description: 'Método de entrega (de GET /metodos-entrega)',
  })
  @Type(() => Number)
  @IsInt({ message: 'metodoEntregaId debe ser un número entero' })
  @IsPositive({ message: 'metodoEntregaId debe ser mayor que 0' })
  metodoEntregaId: number;

  @ApiProperty({
    example: 1,
    minimum: 1,
    description:
      'Método de pago guardado (de GET /metodos-pago). Debe ser del usuario.',
  })
  @Type(() => Number)
  @IsInt({ message: 'metodoPagoId debe ser un número entero' })
  @IsPositive({ message: 'metodoPagoId debe ser mayor que 0' })
  metodoPagoId: number;

  @ApiPropertyOptional({
    type: () => DatosFacturacionCheckoutDto,
    description: 'Datos de facturación, si el cliente solicita factura',
  })
  @IsOptional()
  @ValidateNested()
  @Type(() => DatosFacturacionCheckoutDto)
  datosFacturacion?: DatosFacturacionCheckoutDto;
}
