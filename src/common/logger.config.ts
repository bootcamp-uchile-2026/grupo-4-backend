import type { Request, Response } from 'express';
import type { Params } from 'nestjs-pino';
import { stdTimeFunctions } from 'pino';

// Solo indicamos la presencia de campos conocidos. Nunca copiamos valores del cliente.
function cuerpoSeguro(body: unknown) {
  if (!body || typeof body !== 'object') return undefined;
  const campos = [
    'email',
    'password',
    'passwordActual',
    'confirmarPassword',
    'token',
    'codigo',
    'rut',
    'telefono',
    'productoId',
    'cantidad',
    'tarjeta',
    'cvv',
  ];
  return Object.fromEntries(
    campos
      .filter((campo) => Object.hasOwn(body, campo))
      .map((campo) => [campo, '***']),
  );
}

function resultado(
  req: Request,
  res: Response,
  datos: { responseTime: number },
) {
  // La plantilla de Express excluye parámetros reales y la cadena de consulta.
  const ruta = (req.route as { path?: unknown } | undefined)?.path;
  return {
    method: req.method,
    ruta: typeof ruta === 'string' ? ruta : 'sin ruta',
    statusCode: res.statusCode,
    responseTime: datos.responseTime,
  };
}

export const loggerConfig: Params<Request, Response> = {
  pinoHttp: {
    timestamp: stdTimeFunctions.isoTime,
    quietReqLogger: true,
    quietResLogger: true,
    customAttributeKeys: { reqId: 'requestId' },
    customReceivedMessage: () => 'Petición recibida',
    customReceivedObject: (req) => ({
      method: req.method,
      body: cuerpoSeguro(req.body),
    }),
    customSuccessObject: resultado,
    customErrorObject: (req, res, _error, datos: { responseTime: number }) =>
      resultado(req, res, datos),
    customSuccessMessage: () => 'Petición finalizada',
    customErrorMessage: () => 'Error interno',
    customLogLevel: (_req, res, err) => {
      if (err || res.statusCode >= 500) return 'error';
      return res.statusCode >= 400 ? 'warn' : 'info';
    },
    transport: {
      targets: [
        { target: 'pino/file', options: { destination: 1 } },
        {
          target: 'pino-roll',
          options: {
            file: './logs/api',
            frequency: 'daily',
            dateFormat: 'yyyy-MM-dd',
            size: '10m',
            mkdir: true,
          },
        },
      ],
    },
  },
};
