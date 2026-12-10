import {
  MiddlewareConsumer,
  Module,
  NestModule,
  RequestMethod,
} from "@nestjs/common";
import { APP_FILTER } from "@nestjs/core";
import { ConfigModule } from "@nestjs/config";
import { MongooseModule } from "@nestjs/mongoose";
import { Connection } from "mongoose";
import { AppController } from "./app.controller";
import { AppService } from "./app.service";
import { ApiExceptionFilter } from "./shared/filters/api-exception.filter";
import { limitAuthRequests } from "./middlewares/limit.auth.requests";
import { AuthModule } from "./modules/auth/auth.module";
import { HealthModule } from "./modules/health/health.module";
import { UserModule } from "./modules/user/user.module";
import { IntegrationsModule } from "./shared/integrations.module";

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    MongooseModule.forRoot(process.env.MONGOOSE_URI as string, {
      onConnectionCreate: (connection: Connection) => {
        connection.on("connected", () => console.log("DB connected"));
        connection.on("open", () => console.log("DB open"));
        connection.on("disconnected", () => console.log("DB disconnected"));
        connection.on("reconnected", () => console.log("DB reconnected"));
        connection.on("disconnecting", () => console.log("DB disconnecting"));

        return connection;
      },
    }),
    AuthModule,
    HealthModule,
    UserModule,
    IntegrationsModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    { provide: APP_FILTER, useClass: ApiExceptionFilter },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer
      .apply(limitAuthRequests)
      .forRoutes(
        { path: "auth/login", method: RequestMethod.POST },
        { path: "auth/register", method: RequestMethod.POST },
      );
  }
}
