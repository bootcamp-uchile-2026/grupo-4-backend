import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { AutenticacionService } from './autenticacion.service';
import { LoginAutenticacionDto } from './dto/login-autenticacion.dto';
import { Throttle } from '@nestjs/throttler';

@ApiTags('Autenticación')
@Controller('autenticacion')
export class AutenticacionController {
  constructor(private readonly autenticacionService: AutenticacionService) {}

  @Post('login')
  @HttpCode(200)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @ApiOperation({ summary: 'Iniciar sesión' })
  @ApiResponse({
    status: 200,
    description: 'Inicio de sesión correcto. Devuelve un JWT.',
    schema: {
      type: 'object',
      required: ['access_token'],
      properties: { access_token: { type: 'string', format: 'JWT' } },
    },
  })
  @ApiResponse({
    status: 400,
    description: 'Datos de inicio de sesión no válidos.',
  })
  @ApiResponse({
    status: 401,
    description: 'Credenciales incorrectas.',
  })
  login(@Body() dto: LoginAutenticacionDto) {
    return this.autenticacionService.login(dto);
  }
}
