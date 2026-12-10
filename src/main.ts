import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { NestExpressApplication } from "@nestjs/platform-express";
import helmet from "helmet";
import { AppModule } from "./app.module";
import { env } from "./config/env";
import { createRequestLimiter } from "./middlewares/limit.requests";
import { logRequests } from "./middlewares/log.requests";

async function bootstrap() {
  if (
    !env.JWT_ACCESS_SECRET ||
    !env.JWT_REFRESH_SECRET ||
    env.JWT_ACCESS_SECRET === env.JWT_REFRESH_SECRET
  ) {
    throw new Error(
      "Set distinct JWT_ACCESS_SECRET and JWT_REFRESH_SECRET in .env",
    );
  }
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    rawBody: true,
  });
  app.setGlobalPrefix("api/v1");
  app.use(helmet());
  app.enableCors({
    origin: env.CORS_ORIGIN,
    credentials: true,
    maxAge: 86400,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  });
  app.useBodyParser("json", { limit: "10mb" });
  app.useBodyParser("urlencoded", { extended: true, limit: "10mb" });
  app.use(createRequestLimiter(), logRequests);
  app.enableShutdownHooks();

  await app.listen(process.env.PORT ?? 5000, () => {
    console.log("Server is running on port", process.env.PORT);
    console.log("==================================");
  });
}

bootstrap().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
