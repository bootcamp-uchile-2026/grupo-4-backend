import {
  ValidatorConstraint,
  type ValidatorConstraintInterface,
} from 'class-validator';

export function normalizarRut(valor: unknown): unknown {
  if (typeof valor !== 'string') return valor;
  const rut = valor.trim().toUpperCase();
  if (
    !/^(?:[1-9]\d{0,7}|[1-9]\d?\.\d{3}\.\d{3}|[1-9]\d{0,2}\.\d{3})-?[\dK]$/.test(
      rut,
    )
  )
    return rut;
  const compacto = rut.replace(/[.-]/g, '');
  return compacto.slice(0, -1) + '-' + compacto.slice(-1);
}

@ValidatorConstraint({ name: 'rutValido', async: false })
export class RutValido implements ValidatorConstraintInterface {
  validate(valor: unknown): boolean {
    // @IsNotEmpty se encarga de los valores ausentes o vacíos.
    if (valor === undefined || valor === null || valor === '') return true;
    if (typeof valor !== 'string' || !/^[1-9]\d{0,7}-[\dK]$/.test(valor))
      return false;
    const [numero, verificador] = valor.split('-');
    let suma = 0;
    // Módulo 11 con factores de 2 a 7 desde la derecha.
    for (let i = 0; i < numero.length; i++) {
      suma += Number(numero[numero.length - 1 - i]) * (2 + (i % 6));
    }
    return '0K987654321'[suma % 11] === verificador;
  }
}

@ValidatorConstraint({ name: 'fechaNacimientoValida', async: false })
export class FechaNacimientoValida implements ValidatorConstraintInterface {
  validate(valor: unknown): boolean {
    // @IsNotEmpty se encarga de los valores ausentes o vacíos.
    if (valor === undefined || valor === null || valor === '') return true;
    if (typeof valor !== 'string' || !/^[1-9]\d{3}-\d{2}-\d{2}$/.test(valor))
      return false;
    const fecha = new Date(valor + 'T00:00:00Z');
    if (isNaN(fecha.getTime()) || fecha.toISOString().slice(0, 10) !== valor)
      return false;
    const hoy = new Intl.DateTimeFormat('sv-SE', {
      timeZone: 'America/Santiago',
    }).format(new Date());
    return valor <= hoy;
  }
}
