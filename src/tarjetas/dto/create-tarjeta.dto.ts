import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString, Matches, MaxLength } from 'class-validator';

export class CreateTarjetaDto {
  @ApiProperty({
    description:
      'Número de tarjeta de pago. Se valida y se descarta: nunca se almacena. En la pasarela simulada, las tarjetas terminadas en 0002 son rechazadas al pagar.',
    pattern: '^[\\s-]*(?:\\d[\\s-]*){13,19}$',
    example: '4242424242424242',
  })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.replace(/[\s-]/g, '') : value,
  )
  @IsString()
  @Matches(/^\d{13,19}$/, {
    message: 'El número de tarjeta debe contener entre 13 y 19 dígitos',
  })
  numero: string;

  @ApiProperty({
    description: 'Fecha de vencimiento en formato MM/AA',
    pattern: '^(0[1-9]|1[0-2])/\\d{2}$',
    example: '12/35',
  })
  @IsString()
  @Matches(/^(0[1-9]|1[0-2])\/\d{2}$/, {
    message: 'El vencimiento debe tener el formato MM/AA',
  })
  vencimiento: string;

  @ApiProperty({
    description:
      'Código de seguridad de la tarjeta. Se valida y se descarta: nunca se almacena.',
    pattern: '^\\d{3,4}$',
    writeOnly: true,
    example: '123',
  })
  @IsString()
  @Matches(/^\d{3,4}$/, {
    message: 'El CVV debe contener 3 o 4 dígitos',
  })
  cvv: string;

  @ApiProperty({
    description: 'Nombre del titular de la tarjeta',
    example: 'Juan Perez',
    maxLength: 60,
  })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @IsNotEmpty({ message: 'El nombre del titular no puede estar vacío' })
  @MaxLength(60, {
    message: 'El nombre del titular no puede superar 60 caracteres',
  })
  nombre: string;
}
