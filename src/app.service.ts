import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  estado(): { servicio: string; estado: string } {
    return { servicio: 'La Sobremesa API', estado: 'ok' };
  }
}
