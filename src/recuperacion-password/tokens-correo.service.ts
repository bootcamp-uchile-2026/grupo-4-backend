import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { DataSource, IsNull } from 'typeorm';
import { createHash, randomUUID } from 'node:crypto';
import * as argon2 from 'argon2';
import { Usuario } from '../usuarios/entities/usuario.entity';
import { TokenRecuperacion } from './entities/token-recuperacion.entity';
import { CorreoService } from './correo.service';

import type { MensajeResponseDto } from './dto/mensaje-response.dto';
import type { EstadoVerificacionResponseDto } from '../verificacion-correo/dto/estado-verificacion-response.dto';
type Finalidad = TokenRecuperacion['finalidad'];
const hash = (dato: string) => createHash('sha256').update(dato).digest('hex');
const huella = (u: Usuario) => hash(JSON.stringify([u.email, u.password_hash]));

@Injectable()
export class TokensCorreoService {
  private readonly logger = new Logger(TokensCorreoService.name);
  constructor(
    private readonly db: DataSource,
    private readonly correo: CorreoService,
  ) {}

  async estado(id: number): Promise<EstadoVerificacionResponseDto> {
    const u = await this.db.getRepository(Usuario).findOneBy({ id });
    if (!u) throw new NotFoundException('Usuario no encontrado.');
    return { email: u.email, verificado: u.email_verificado };
  }

  solicitar(destino: string | number): MensajeResponseDto {
    this.correo.comprobarConfiguracion();
    // El tiempo de respuesta pública no depende de la búsqueda ni del servidor SMTP.
    setImmediate(() => {
      void this.emitir(destino).catch(() =>
        this.logger.error('No se pudo procesar el correo de cuenta.'),
      );
    });
    return {
      mensaje:
        'Si corresponde, enviaremos las instrucciones al correo registrado.',
    };
  }

  private async emitir(destino: string | number) {
    const finalidad: Finalidad =
      typeof destino === 'string' ? 'recuperacion' : 'verificacion';
    const token = randomUUID();
    const pendiente = await this.db.transaction(async (manager) => {
      const u = await manager.findOne(Usuario, {
        where:
          typeof destino === 'string' ? { email: destino } : { id: destino },
        lock: { mode: 'pessimistic_write' },
      });
      if (!u || (finalidad === 'verificacion' && u.email_verificado)) return;
      const repo = manager.getRepository(TokenRecuperacion);
      await repo.update(
        { usuario_id: u.id, finalidad, usado_en: IsNull() },
        { usado_en: new Date() },
      );
      const fila = await repo.save(
        repo.create({
          usuario_id: u.id,
          finalidad,
          token_hash: hash(token),
          huella: huella(u),
          expira_en: new Date(
            Date.now() + (finalidad === 'recuperacion' ? 15 : 1440) * 60000,
          ),
        }),
      );
      return { id: fila.id, email: u.email };
    });
    if (!pendiente) return;
    try {
      await this.correo.enviar(pendiente.email, finalidad, token);
    } catch {
      await this.db
        .getRepository(TokenRecuperacion)
        .update({ id: pendiente.id }, { usado_en: new Date() });
      this.logger.error('No se pudo enviar el correo de cuenta.');
    }
  }

  async confirmar(
    token: string,
    nuevaPassword?: string,
  ): Promise<MensajeResponseDto> {
    const finalidad: Finalidad =
      nuevaPassword === undefined ? 'verificacion' : 'recuperacion';
    const criterio = { token_hash: hash(token), finalidad, usado_en: IsNull() };
    const invalido = () =>
      new BadRequestException(
        'El código es inválido, expiró o ya fue utilizado.',
      );
    const registro = await this.db
      .getRepository(TokenRecuperacion)
      .findOneBy(criterio);
    if (!registro) throw invalido();
    return this.db.transaction(async (manager) => {
      // Bloquear primero la cuenta, igual que al emitir un código nuevo.
      const lock = { mode: 'pessimistic_write' as const };
      const u = await manager.findOne(Usuario, {
        where: { id: registro.usuario_id },
        lock,
      });
      const actual = await manager.findOne(TokenRecuperacion, {
        where: { ...criterio, id: registro.id },
        lock,
      });
      if (
        !u ||
        !actual ||
        actual.expira_en <= new Date() ||
        actual.huella !== huella(u)
      )
        throw invalido();
      if (nuevaPassword !== undefined) {
        u.password_hash = await argon2.hash(nuevaPassword, {
          type: argon2.argon2id,
        });
      } else {
        u.email_verificado = true;
      }
      await manager.save(u);
      await manager.update(TokenRecuperacion, actual.id, {
        usado_en: new Date(),
      });
      return {
        mensaje:
          nuevaPassword === undefined
            ? 'Correo verificado correctamente.'
            : 'Contraseña actualizada correctamente.',
      };
    });
  }
}
