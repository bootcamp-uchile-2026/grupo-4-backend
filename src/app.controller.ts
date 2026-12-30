import { ApiOkResponse, ApiOperation } from '@nestjs/swagger';
import { Controller, Get } from '@nestjs/common';
import { AppService } from './app.service';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  @ApiOperation({ summary: 'Consultar si la API responde' })
  @ApiOkResponse({
    schema: {
      type: 'object',
      required: ['servicio', 'estado'],
      properties: {
        servicio: { type: 'string', example: 'La Sobremesa API' },
        estado: { type: 'string', example: 'ok' },
      },
    },
  })
  estado(): { servicio: string; estado: string } {
    return this.appService.estado();
  }
}
