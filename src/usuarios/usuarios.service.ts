import type { UsuarioResponseDto } from './dto/usuarios-response.dto';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Not, QueryFailedError } from 'typeorm';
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
    @InjectRepository(Usuario)
    private readonly repo: Repository<Usuario>,

    @InjectRepository(Rol)
    private readonly rolesRepo: Repository<Rol>,
  ) {}

  private publicUser(u: Usuario): UsuarioResponseDto {
    return {
      id: u.id,
      nombre: u.nombre,
      apellido: u.apellido,
      email: u.email,
      telefono: u.telefono ?? null,
      rut: u.rut ?? null,
      fechaNacimiento: u.fecha_nacimiento ?? null,
      rol: u.rol.nombre,
    };
  }

  private async guardar(usuario: Usuario): Promise<Usuario> {
    try {
      return await this.repo.save(usuario);
    } catch (error) {
      if (
        error instanceof QueryFailedError &&
        'code' in error &&
        error.code === 'ER_DUP_ENTRY' &&
        error.message.includes('uq_usuarios_rut')
      ) {
        throw new ConflictException('Ya existe un usuario con ese RUT.');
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
      throw new ConflictException('Ya existe un usuario con ese email.');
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
      throw new ConflictException('Ya existe un usuario con ese email.');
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
    return (
      await this.repo.find({
        relations: { rol: true },
      })
    ).map((u) => this.publicUser(u));
  }

  async findOne(id: number): Promise<UsuarioResponseDto> {
    return this.publicUser(await this.buscar(id));
  }

  async updateMe(
    id: number,
    dto: UpdateMiPerfilDto,
  ): Promise<UsuarioResponseDto> {
    const usuario = await this.buscar(id);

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

    return this.publicUser(await this.guardar(usuario));
  }

  async update(id: number, dto: UpdateUsuarioDto): Promise<UsuarioResponseDto> {
    const u = await this.buscar(id);

    if (
      dto.email &&
      (await this.repo.existsBy({
        email: dto.email,
        id: Not(id),
      }))
    ) {
      throw new ConflictException('Ya existe un usuario con ese email.');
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

    return this.publicUser(await this.guardar(u));
  }

  async asignarRol(
    id: number,
    nombreRol: RolUsuario,
  ): Promise<UsuarioResponseDto> {
    const usuario = await this.buscar(id);

    const rol = await this.rolesRepo.findOneBy({
      nombre: nombreRol,
    });

    if (!rol) {
      throw new NotFoundException('Rol no encontrado.');
    }

    usuario.rol = rol;
    usuario.rol_id = rol.id;

    return this.publicUser(await this.guardar(usuario));
  }

  async remove(id: number): Promise<void> {
    await this.repo.remove(await this.buscar(id));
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
