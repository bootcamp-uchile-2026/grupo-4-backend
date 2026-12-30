import type { UsuarioResponseDto } from './dto/usuarios-response.dto';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ArchivosService } from '../archivos/archivos.service';
import { Proveedor } from '../proveedores/entities/proveedor.entity';
import { EntityManager, Repository, Not, QueryFailedError } from 'typeorm';
import * as argon2 from 'argon2';

import { CreateUsuarioDto } from './dto/create-usuario.dto';
import { UpdateUsuarioDto } from './dto/update-usuario.dto';
import { UpdateMiPerfilDto } from './dto/update-mi-perfil.dto';
import { CreateUsuarioAdminDto } from './dto/create-usuario-admin.dto';
import { Usuario } from './entities/usuario.entity';
import { Rol } from '../roles/entities/rol.entity';
import { RolUsuario } from './enums/rol-usuario.enum';

@Injectable()
export class UsuariosService {
  constructor(
    private readonly archivos: ArchivosService,
    @InjectRepository(Usuario)
    private readonly repo: Repository<Usuario>,

    @InjectRepository(Rol)
    private readonly rolesRepo: Repository<Rol>,
  ) {}

  private publicUser(
    u: Usuario,
    proveedorId: number | null = null,
  ): UsuarioResponseDto {
    return {
      id: u.id,
      proveedorId,
      imagen: u.imagen ?? null,
      nombre: u.nombre,
      apellido: u.apellido,
      email: u.email,
      telefono: u.telefono ?? null,
      rut: u.rut ?? null,
      fechaNacimiento: u.fecha_nacimiento ?? null,
      rol: u.rol.nombre,
    };
  }

  private async guardar(usuario: Usuario, repo = this.repo): Promise<Usuario> {
    try {
      return await repo.save(usuario);
    } catch (error) {
      if (
        error instanceof QueryFailedError &&
        'code' in error &&
        error.code === 'ER_DUP_ENTRY'
      ) {
        if (!error.message.includes('uq_usuarios_rut'))
          throw new ConflictException({
            campo: 'email',
            message: 'Ya existe un usuario con ese email.',
          });
        throw new ConflictException({
          campo: 'rut',
          message: 'Ya existe un usuario con ese RUT.',
        });
      }
      throw error;
    }
  }

  private async buscarRol(nombre: RolUsuario): Promise<Rol> {
    const rol = await this.rolesRepo.findOneBy({ nombre });

    if (!rol) {
      throw new BadRequestException(`El rol ${nombre} no está configurado.`);
    }

    return rol;
  }

  async create(dto: CreateUsuarioDto): Promise<UsuarioResponseDto> {
    if (await this.repo.existsBy({ email: dto.email })) {
      throw new ConflictException({
        campo: 'email',
        message: 'Ya existe un usuario con ese email.',
      });
    }

    const rol = await this.buscarRol(RolUsuario.CLIENTE);

    const u = await this.guardar(
      this.repo.create({
        nombre: dto.nombre,
        apellido: dto.apellido,
        email: dto.email,
        telefono: dto.telefono,
        rut: dto.rut,
        fecha_nacimiento: dto.fechaNacimiento,
        password_hash: await argon2.hash(dto.password, {
          type: argon2.argon2id,
        }),
        rol,
      }),
    );

    return this.publicUser(u);
  }

  async createAdmin(dto: CreateUsuarioAdminDto): Promise<UsuarioResponseDto> {
    if (await this.repo.existsBy({ email: dto.email })) {
      throw new ConflictException({
        campo: 'email',
        message: 'Ya existe un usuario con ese email.',
      });
    }

    const rol = await this.buscarRol(dto.rol);

    const usuario = this.repo.create({
      nombre: dto.nombre,
      apellido: dto.apellido,
      email: dto.email,
      telefono: dto.telefono,
      rut: dto.rut,
      fecha_nacimiento: dto.fechaNacimiento,
      password_hash: await argon2.hash(dto.password, {
        type: argon2.argon2id,
      }),
      rol,
    });

    return this.publicUser(await this.guardar(usuario));
  }

  async findAll(): Promise<UsuarioResponseDto[]> {
    const usuarios = await this.repo
      .createQueryBuilder('u')
      .innerJoinAndSelect('u.rol', 'rol')
      .leftJoinAndMapOne('u.proveedor', Proveedor, 'p', 'p.usuario_id=u.id')
      .select(['u', 'rol', 'p.id'])
      .getMany();
    return usuarios.map((u) => this.publicUser(u, u.proveedor?.id));
  }

  async findOne(id: number): Promise<UsuarioResponseDto> {
    const u = await this.buscar(id);
    const proveedor = await this.repo.manager.findOne(Proveedor, {
      where: { usuario_id: id },
      select: { id: true },
    });
    return this.publicUser(u, proveedor?.id);
  }

  private async limpiarFoto(ruta?: string | null) {
    if (!ruta) return;
    try {
      await this.archivos.eliminarImagen(ruta);
    } catch {
      Logger.warn(
        'No se pudo eliminar la foto anterior.',
        UsuariosService.name,
      );
    }
  }

  async subirFoto(
    id: number,
    imagen?: Express.Multer.File,
  ): Promise<UsuarioResponseDto> {
    if (!imagen) throw new BadRequestException('Adjunta una imagen.');
    const archivo = await this.archivos.guardarImagen(imagen, 'usuarios');
    await this.cambiarFoto(id, archivo.ruta);
    return this.findOne(id);
  }

  async cambiarFoto(id: number, ruta: string | null): Promise<void> {
    let anterior: string | null | undefined;
    try {
      anterior = await this.repo.manager.transaction(async (manager) => {
        const usuario = await this.bloquear(manager, id);
        await manager.update(Usuario, id, { imagen: ruta });
        return usuario.imagen;
      });
    } catch (error) {
      await this.limpiarFoto(ruta);
      throw error;
    }
    await this.limpiarFoto(anterior);
  }

  private async bloquear(manager: EntityManager, id: number) {
    const u = await manager.findOne(Usuario, {
      where: { id },
      lock: { mode: 'pessimistic_write' },
    });
    if (!u) throw new NotFoundException('Usuario no encontrado.');
    return u;
  }

  private async asociar(
    manager: EntityManager,
    u: Usuario,
    proveedorId: number | null,
  ) {
    if (proveedorId !== null) {
      if (u.rol.nombre !== RolUsuario.PROVEEDOR)
        throw new BadRequestException(
          'Solo una cuenta PROVEEDOR puede gestionar un productor.',
        );
      const destino = await manager.findOne(Proveedor, {
        where: { id: proveedorId },
        lock: { mode: 'pessimistic_write' },
      });
      if (!destino) throw new NotFoundException('Proveedor no encontrado.');
      if (destino.usuario_id === u.id) return;
      if (destino.usuario_id != null)
        throw new ConflictException(
          'El productor ya tiene otra cuenta asociada.',
        );
    }
    await manager.update(Proveedor, { usuario_id: u.id }, { usuario_id: null });
    if (proveedorId !== null)
      await manager.update(Proveedor, proveedorId, { usuario_id: u.id });
  }

  async updateMe(
    id: number,
    dto: UpdateMiPerfilDto,
  ): Promise<UsuarioResponseDto> {
    await this.repo.manager.transaction(async (manager) => {
      const usuario = await this.bloquear(manager, id);

      if (dto.passwordActual !== undefined && dto.password === undefined) {
        throw new BadRequestException('Falta la nueva contraseña.');
      }
      if (
        dto.password !== undefined &&
        (!dto.passwordActual ||
          !(await argon2.verify(usuario.password_hash, dto.passwordActual)))
      ) {
        throw new BadRequestException('La contraseña actual es incorrecta.');
      }

      if (dto.nombre !== undefined) {
        usuario.nombre = dto.nombre;
      }

      if (dto.apellido !== undefined) {
        usuario.apellido = dto.apellido;
      }

      if (dto.telefono !== undefined) {
        usuario.telefono = dto.telefono;
      }

      if (dto.rut !== undefined) usuario.rut = dto.rut;
      if (dto.fechaNacimiento !== undefined)
        usuario.fecha_nacimiento = dto.fechaNacimiento;

      if (dto.password !== undefined) {
        usuario.password_hash = await argon2.hash(dto.password, {
          type: argon2.argon2id,
        });
      }

      await this.guardar(usuario, manager.getRepository(Usuario));
    });
    return this.findOne(id);
  }

  async update(id: number, dto: UpdateUsuarioDto): Promise<UsuarioResponseDto> {
    await this.repo.manager.transaction(async (manager) => {
      const u = await this.bloquear(manager, id);
      u.rol = await manager.findOneByOrFail(Rol, { id: u.rol_id });

      if (
        dto.email &&
        (await manager.existsBy(Usuario, {
          email: dto.email,
          id: Not(id),
        }))
      ) {
        throw new ConflictException({
          campo: 'email',
          message: 'Ya existe un usuario con ese email.',
        });
      }

      if (dto.nombre !== undefined) {
        u.nombre = dto.nombre;
      }

      if (dto.apellido !== undefined) {
        u.apellido = dto.apellido;
      }

      if (dto.email !== undefined) {
        if (u.email !== dto.email) u.email_verificado = false;
        u.email = dto.email;
      }

      if (dto.telefono !== undefined) {
        u.telefono = dto.telefono;
      }

      if (dto.rut !== undefined) u.rut = dto.rut;
      if (dto.fechaNacimiento !== undefined)
        u.fecha_nacimiento = dto.fechaNacimiento;

      if (dto.password !== undefined) {
        u.password_hash = await argon2.hash(dto.password, {
          type: argon2.argon2id,
        });
      }

      if (dto.proveedorId !== undefined)
        await this.asociar(manager, u, dto.proveedorId);
      await this.guardar(u, manager.getRepository(Usuario));
    });
    return this.findOne(id);
  }

  async asignarRol(
    id: number,
    nombreRol: RolUsuario,
  ): Promise<UsuarioResponseDto> {
    await this.repo.manager.transaction(async (manager) => {
      await this.bloquear(manager, id);
      const rol = await manager.findOneBy(Rol, { nombre: nombreRol });
      if (!rol) throw new NotFoundException('Rol no encontrado.');
      if (
        nombreRol !== RolUsuario.PROVEEDOR &&
        (await manager.existsBy(Proveedor, { usuario_id: id }))
      )
        throw new ConflictException(
          'Desvincula al productor antes de cambiar el rol.',
        );
      await manager.update(Usuario, id, { rol_id: rol.id });
    });
    return this.findOne(id);
  }

  async remove(id: number): Promise<void> {
    const ruta = await this.repo.manager.transaction(async (manager) => {
      const usuario = await this.bloquear(manager, id);
      await manager.remove(usuario);
      return usuario.imagen;
    });
    await this.limpiarFoto(ruta);
  }

  private async buscar(id: number): Promise<Usuario> {
    const u = await this.repo.findOne({
      where: { id },
      relations: { rol: true },
    });

    if (!u) {
      throw new NotFoundException('Usuario no encontrado.');
    }

    return u;
  }

  async findByEmail(email: string): Promise<Usuario | null> {
    return this.repo.findOne({
      where: { email },
      relations: { rol: true },
    });
  }
}
