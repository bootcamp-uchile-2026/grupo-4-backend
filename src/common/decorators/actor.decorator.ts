import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { AuthenticatedRequest } from '../../autenticacion/guards/auth.guard';
import { RolUsuario } from '../../usuarios/enums/rol-usuario.enum';

/** Usuario autenticado que ejecuta una operación. */
export interface Actor {
  id: number;
  esAdmin: boolean;
}

/**
 * Roles que habilitan cualquier endpoint autenticado. Declararlos en `@Roles`
 * obliga a `RolesGuard` a releer el rol desde la base de datos, de modo que
 * `esAdmin` nunca depende de un rol desactualizado dentro del JWT.
 */
export const TODOS_LOS_ROLES = [
  RolUsuario.CLIENTE,
  RolUsuario.ADMIN,
  RolUsuario.PROVEEDOR,
];

/** Inyecta el usuario autenticado (`@ActorActual() actor: Actor`). */
export const ActorActual = createParamDecorator(
  (_data: unknown, context: ExecutionContext): Actor => {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    return {
      id: request.user!.sub,
      esAdmin: request.user?.role === RolUsuario.ADMIN,
    };
  },
);
