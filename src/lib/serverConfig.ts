export interface ServerEnv {
  PORT?: string;
  NGINX_PORT?: string;
  DEFAULT_APP_PORT?: string;
}

export function resolveServerPort(
  argv: string[] = process.argv,
  env: ServerEnv = process.env
): number {
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--port' && argv[i + 1]) {
      const parsed = Number(argv[i + 1]);
      if (Number.isInteger(parsed) && parsed > 0 && parsed <= 65535) {
        return parsed;
      }
    } else if (arg.startsWith('--port=')) {
      const parsed = Number(arg.slice('--port='.length));
      if (Number.isInteger(parsed) && parsed > 0 && parsed <= 65535) {
        return parsed;
      }
    }
  }

  const envPort = Number(env.PORT);
  const nginxPort = Number(env.NGINX_PORT);
  if (
    Number.isInteger(envPort) &&
    envPort > 0 &&
    envPort <= 65535 &&
    envPort !== nginxPort
  ) {
    return envPort;
  }

  const defaultAppPort = Number(env.DEFAULT_APP_PORT);
  if (
    Number.isInteger(defaultAppPort) &&
    defaultAppPort > 0 &&
    defaultAppPort <= 65535 &&
    defaultAppPort !== nginxPort
  ) {
    return defaultAppPort;
  }

  return 3000;
}
