import { registerDecorator, ValidationOptions } from 'class-validator';
import { rutValido } from './rut.util';

/** Valida que el texto sea un RUT chileno con dígito verificador correcto. */
export function IsRutChileno(options?: ValidationOptions) {
  return (objeto: object, propiedad: string) =>
    registerDecorator({
      name: 'isRutChileno',
      target: objeto.constructor,
      propertyName: propiedad,
      options: {
        message: 'El RUT no es válido (revisa el dígito verificador)',
        ...options,
      },
      validator: {
        validate: (valor: unknown) =>
          typeof valor === 'string' && rutValido(valor),
      },
    });
}
