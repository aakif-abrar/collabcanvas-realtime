function required(name: string): string {
  const value = process.env[name];
  if (!value || !value.trim()) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

export const env = {
  nodeEnv: process.env.NODE_ENV ?? "development",
  port: Number(process.env.PORT ?? 4000),
  databaseUrl: required("DATABASE_URL"),
  jwtSecret: required("JWT_SECRET"),
  cookieName: process.env.COOKIE_NAME ?? "collabcanvas_session",
  cookieSecure: process.env.COOKIE_SECURE === "true",
  clientOrigin: process.env.CLIENT_ORIGIN ?? "http://localhost:5173",
};
