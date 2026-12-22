import { Body, Controller, HttpCode, Patch, Post } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { SolicitarRecuperacionDto } from './dto/solicitar-recuperacion.dto';
import { ConfirmarRecuperacionDto } from './dto/confirmar-recuperacion.dto';
import { MensajeResponseDto } from './dto/mensaje-response.dto';
import { TokensCorreoService } from './tokens-correo.service';

@ApiTags('Recuperación de contraseña')
@Controller('recuperaciones-contrasena')
export class RecuperacionPasswordController {
  constructor(private readonly tokens: TokensCorreoService) {}

  @Post()
  @Throttle({ default: { limit: 3, ttl: 60000 } })
  @HttpCode(202)
  @ApiOperation({
    summary: 'Solicitar por correo un código válido por 15 minutos',
  })
  @ApiResponse({
    status: 202,
    type: MensajeResponseDto,
    description: 'Respuesta uniforme para cualquier correo válido.',
  })
  @ApiResponse({ status: 403, description: 'Envío de correo deshabilitado.' })
  @ApiResponse({ status: 400, description: 'Correo no válido.' })
  solicitar(@Body() dto: SolicitarRecuperacionDto) {
    return this.tokens.solicitar(dto.email);
  }

  @Patch()
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @HttpCode(200)
  @ApiOperation({ summary: 'Restablecer la contraseña con el código recibido' })
  @ApiResponse({ status: 200, type: MensajeResponseDto })
  @ApiResponse({ status: 400, description: 'Código o contraseña no válidos.' })
  confirmar(@Body() dto: ConfirmarRecuperacionDto) {
    return this.tokens.confirmar(dto.token, dto.nuevaPassword);
  }
}
