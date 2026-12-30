import { PartialType, PickType } from '@nestjs/swagger';
import { CreateResenaDto } from './create-resena.dto';

export class UpdateResenaDto extends PartialType(
  PickType(CreateResenaDto, ['titulo', 'detalle', 'estrellas'] as const),
  { skipNullProperties: false },
) {}
