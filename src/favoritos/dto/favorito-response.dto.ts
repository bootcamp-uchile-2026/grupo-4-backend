import { ApiProperty } from '@nestjs/swagger';

export class FavoritoResponseDto {
  @ApiProperty({ example: 8, minimum: 1 })
  productoId: number;
}
