export interface AppConfig {
  port: number;
  corsOrigin: string | boolean;
}

export const loadConfiguration = (): AppConfig => ({
  port: parseInt(process.env.PORT ?? '3000', 10),
  corsOrigin: process.env.CORS_ORIGIN ?? true,
});
