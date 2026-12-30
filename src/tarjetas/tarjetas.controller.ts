import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { AuthGuard } from '../autenticacion/guards/auth.guard';
import { ActorActual } from '../common/decorators/actor.decorator';
import type { Actor } from '../common/decorators/actor.decorator';
import { TarjetasService } from './tarjetas.service';
import { CreateTarjetaDto } from './dto/create-tarjeta.dto';
import { TarjetaResponseDto } from './dto/tarjeta-response.dto';

@ApiTags('Tarjetas')
@ApiBearerAuth()
@UseGuards(AuthGuard)
@Controller('tarjetas')
export class TarjetasController {
  constructor(private readonly tarjetasService: TarjetasService) {}

  @Post()
  @ApiOperation({
    summary: 'Procesar una tarjeta en la pasarela simulada',
    description:
      'Valida la tarjeta (Luhn, vencimiento, CVV), descarta el número completo y el CVV, y devuelve un token temporal (15 min). Para guardar la tarjeta, envía ese token a POST /metodos-pago. Las tarjetas terminadas en 0002 se rechazan al pagar.',
  })
  @ApiResponse({
    status: 201,
    description: 'Tarjeta procesada en modo simulación',
    type: TarjetaResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Tarjeta inválida, vencida o datos incorrectos.',
  })
  @ApiResponse({ status: 401, description: 'No autenticado.' })
  create(
    @Body() createTarjetaDto: CreateTarjetaDto,
    @ActorActual() actor: Actor,
  ): TarjetaResponseDto {
    return this.tarjetasService.create(actor.id, createTarjetaDto);
  }
}
