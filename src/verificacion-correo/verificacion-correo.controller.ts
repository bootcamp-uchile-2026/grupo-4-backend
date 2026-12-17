import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import {
  AuthGuard,
  type AuthenticatedRequest,
} from '../autenticacion/guards/auth.guard';
import { TokensCorreoService } from '../recuperacion-password/tokens-correo.service';
import { MensajeResponseDto } from '../recuperacion-password/dto/mensaje-response.dto';
import { ConfirmarVerificacionDto } from './dto/confirmar-verificacion.dto';
import { EstadoVerificacionResponseDto } from './dto/estado-verificacion-response.dto';

@ApiTags('Verificación de correo electrónico')
@Controller('verificacion-correo')
export class VerificacionCorreoController {
  constructor(private readonly tokens: TokensCorreoService) {}

  @UseGuards(AuthGuard)
  @ApiBearerAuth()
  @Post()
  @HttpCode(202)
  @Throttle({ default: { limit: 3, ttl: 60000 } })
  @ApiOperation({
    summary: 'Solicitar al correo de mi cuenta un código válido por 24 horas',
  })
  @ApiResponse({ status: 202, type: MensajeResponseDto })
  @ApiResponse({ status: 401, description: 'Se requiere sesión.' })
  @ApiResponse({ status: 403, description: 'Envío de correo deshabilitado.' })
  solicitar(@Req() req: AuthenticatedRequest) {
    return this.tokens.solicitar(req.user!.sub);
  }

  @Post('confirmar')
  @HttpCode(200)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @ApiOperation({ summary: 'Confirmar el correo con el código recibido' })
  @ApiResponse({ status: 200, type: MensajeResponseDto })
  @ApiResponse({ status: 400, description: 'Código no válido.' })
  confirmar(@Body() dto: ConfirmarVerificacionDto) {
    return this.tokens.confirmar(dto.token);
  }

  @UseGuards(AuthGuard)
  @ApiBearerAuth()
  @Get('estado')
  @ApiOperation({ summary: 'Consultar la verificación de mi propia cuenta' })
  @ApiResponse({ status: 200, type: EstadoVerificacionResponseDto })
  @ApiResponse({ status: 401, description: 'Se requiere sesión.' })
  estado(@Req() req: AuthenticatedRequest) {
    return this.tokens.estado(req.user!.sub);
  }
}
