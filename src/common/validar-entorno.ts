export function validarEntorno(env: Record<string, unknown>) {
  for (const clave of [
    'DB_HOST',
    'DB_USER',
    'DB_PASSWORD',
    'DB_NAME',
    'JWT_SECRET',
  ]) {
    const valor = env[clave];
    if (typeof valor !== 'string' || !valor.trim()) {
      throw new Error('Falta la variable de entorno ' + clave);
    }
  }
  for (const clave of ['PORT', 'DB_PORT', 'SMTP_PORT']) {
    const valor = env[clave];
    if (valor === undefined) continue;
    if (
      typeof valor !== 'string' ||
      !/^\d+$/.test(valor) ||
      Number(valor) < 1 ||
      Number(valor) > 65535
    ) {
      throw new Error('Puerto no válido en ' + clave);
    }
  }
  const origenes = (
    typeof env.CORS_ORIGINS === 'string' ? env.CORS_ORIGINS : ''
  )
    .split(',')
    .map((v) => v.trim());
  if (env.NODE_ENV === 'production') {
    for (const origen of origenes) {
      if (
        !URL.canParse(origen) ||
        !/^https?:\/\//.test(origen) ||
        new URL(origen).origin !== origen
      ) {
        throw new Error(
          'CORS_ORIGINS requiere orígenes HTTP o HTTPS explícitos, sin rutas ni comodines.',
        );
      }
      if (origen.includes('*'))
        throw new Error('CORS_ORIGINS no permite comodines en producción.');
    }
  }
  return env;
}
