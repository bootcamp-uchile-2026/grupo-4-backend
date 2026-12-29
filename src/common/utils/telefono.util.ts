import { applyDecorators } from '@nestjs/common';
import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { Matches } from 'class-validator';

const formato = /^(?:\+56[ -]?)?(?:[2-9]|\([2-9]\d?\))(?:[ -]?\d)+$/;

function normalizarTelefono(valor: unknown, opcional: boolean): unknown {
  if (typeof valor !== 'string') return valor;
  const texto = valor.trim();
  if (opcional && texto === '') return null;
  if (texto.length > 20 || !formato.test(texto)) return valor;
  const numero = texto.replace(/[ ()-]/g, '');
  return numero.startsWith('+56') ? numero : '+56' + numero;
}

export function TelefonoChileno(opcional = false) {
  return applyDecorators(
    ApiProperty({
      type: String,
      required: !opcional,
      nullable: opcional,
      maxLength: 20,
      example: '+56987654321',
      description:
        'Nueve dígitos, con o sin +56. Admite espacios, guiones y paréntesis en el código de área. Se guarda con +56 y sin separadores.',
    }),
    Transform(({ value }) => normalizarTelefono(value, opcional)),
    Matches(/^\+56[2-9]\d{8}$/, {
      message:
        'telefono debe tener 9 dígitos chilenos, por ejemplo +56987654321 o 322234567',
    }),
  );
}
