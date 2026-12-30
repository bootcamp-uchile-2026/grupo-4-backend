import { PartialType, PickType } from '@nestjs/swagger';
import { CreateProveedorDto } from './create-proveedor.dto';

export class UpdateProveedorDto extends PartialType(
  PickType(CreateProveedorDto, [
    'nombre',
    'descripcion',
    'email',
    'telefono',
    'origen',
    'comuna',
    'region',
  ] as const),
  { skipNullProperties: false },
) {}
