import {createLogger, format, transports} from 'winston';

export const augmentConsole = (meta: any): void => {
  let conf: any = {};
  try {
    conf = JSON.parse(process.env.FIREBASE_CONFIG ?? '{}');
  } catch (e) {
    console.error('Error parsing FIREBASE_CONFIG, assuming dev', e);
  }
  if (conf.locationId || process.env.USE_WINSTON_LOGGER) {
    console.log(`Using winston logger ${conf.locationId} ${process.env.USE_WINSTON_LOGGER}`);
    const logger = createLogger({
      level: 'info',
      defaultMeta: meta,
      transports: [new transports.Console()],
      format: format.combine(
        format.timestamp({
          format: 'YYYY-MM-DD HH:mm:ss',
        }),
        format.splat(),
        format.json(),
        format.colorize()
      ),
    });
    const join = (args: any[]): string =>
      args
        .map(arg => {
          if (arg instanceof Error) {
            return arg.toString() + '\n' + arg.stack;
          }
          return arg;
        })
        .join(' ');
    console.log = (...args: any[]): void => {
      logger.info(join(args));
    };

    console.error = (...args: any[]): void => {
      logger.error(join(args));
    };

    console.warn = (...args: any[]): void => {
      logger.warn(join(args));
    };
  } else {
    console.log(`Using default console ${conf.locationId} ${process.env.USE_WINSTON_LOGGER}`);
  }
};
