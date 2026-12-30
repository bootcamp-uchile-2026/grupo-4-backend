import { ForbiddenException, Injectable } from '@nestjs/common';
import { createTransport } from 'nodemailer';
import type { TokenRecuperacion } from './entities/token-recuperacion.entity';

@Injectable()
export class CorreoService {
  private readonly host = process.env.SMTP_HOST?.trim();
  private readonly port = Number(process.env.SMTP_PORT || 465);
  private readonly user = process.env.SMTP_USER?.trim();
  private readonly pass = process.env.SMTP_PASS;

  comprobarConfiguracion(): void {
    if (
      !this.host ||
      !this.user ||
      !this.pass ||
      !Number.isInteger(this.port) ||
      this.port < 1 ||
      this.port > 65535
    ) {
      throw new ForbiddenException('El servicio de correo está deshabilitado.');
    }
  }

  async enviar(
    email: string,
    finalidad: TokenRecuperacion['finalidad'],
    token: string,
  ): Promise<void> {
    this.comprobarConfiguracion();
    const smtp = createTransport({
      host: this.host,
      port: this.port,
      secure: this.port === 465,
      requireTLS: true,
      auth: { user: this.user, pass: this.pass },
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 15000,
    });
    const recuperar = finalidad === 'recuperacion';
    const accion = recuperar ? 'Restablecer contraseña' : 'Verificar correo';
    const url = recuperar
      ? process.env.RECUPERACION_URL
      : process.env.VERIFICACION_URL;
    let enlace = '';
    if (url) {
      const destino = new URL(url);
      if (
        destino.protocol !== 'https:' ||
        destino.username ||
        destino.password ||
        destino.hash
      ) {
        throw new Error('URL de correo no válida');
      }
      destino.hash = 'token=' + encodeURIComponent(token);
      enlace = destino.href + '\n\n';
    }
    await smtp.sendMail({
      from: { name: 'La Sobremesa', address: this.user! },
      to: { name: '', address: email },
      subject: 'La Sobremesa · ' + accion,
      text:
        accion +
        '\n\n' +
        enlace +
        'Código de un solo uso: ' +
        token +
        '\nVence en ' +
        (recuperar ? '15 minutos' : '24 horas') +
        '. No compartas el código. Si no lo solicitaste, ignora este mensaje.',
    });
  }
}
