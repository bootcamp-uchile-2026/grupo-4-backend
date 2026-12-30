import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean, IsOptional } from 'class-validator';

export class ZonaDespachoQueryDto {
  @ApiPropertyOptional({
    example: true,
    description: 'Filtra por zonas activas (true) o deshabilitadas (false)',
  })
  @IsOptional({ message: 'activa es opcional' })
  @Transform(({ value }: { value: unknown }) =>
    value === 'true' ? true : value === 'false' ? false : value,
  )
  @IsBoolean({ message: 'activa debe ser true o false' })
  activa?: boolean;
}
