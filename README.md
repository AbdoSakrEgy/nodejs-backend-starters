# NestJS Express Feature-Based Starter

This TypeScript backend runs Nest on Express. Each feature owns its controller, providers and validation schemas under `src/modules/`. The HTTP prefix, success envelopes and Socket.IO event names follow the Express starter.

## Run locally

Use Node.js 22.13 or newer and pnpm 11.4. From the project directory run:

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Create a local `.env` with distinct `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` values and set `CRYPTO_SECRET_KEY` for encryption. Keep those values across restarts. Open `http://localhost:5000/api/v1/health` to check the service.

| Command | Purpose |
| --- | --- |
| `pnpm typecheck` | Check TypeScript |
| `pnpm test` | Build and run the HTTP, database, Socket.IO and integration tests |
| `pnpm build` | Compile into `dist/` |
| `pnpm start` | Start the compiled server |

## HTTP API

Paths are relative to `/api/v1`. Send an access token as `Authorization: Bearer <accessToken>`. Auth responses include `accessToken` and `refreshToken` under `data`. Validation failures return 422 with an entry for each invalid field.

| Method and path | Access | Input |
| --- | --- | --- |
| `GET /` | Public | Application greeting |
| `GET /health` | Public | Process uptime, timestamp, environment and memory usage |
| `POST /auth/register` | Public | `name`, `email`, `password` |
| `POST /auth/login` | Public | `email`, `password` |
| `POST /auth/refresh-token` | Refresh token | `refreshToken` in the JSON body |
| `GET /users` | Signed in | Active users |
| `GET /users/:id` | Signed in | Public profile |
| `POST /users` | Admin or superadmin | `name`, `email`, `password`, optional `role` |
| `PATCH /users/:id` | Profile owner or admin/superadmin | Optional `name`, `email` |
| `DELETE /users/:id` | Admin or superadmin | Deactivates the account |

The Nest starter loads .env through ConfigModule and connects through MongooseModule. Set MONGOOSE_URI to your MongoDB connection string including the database name, for example mongodb://127.0.0.1:27017/nestjs-express-feature-based. The user schema lives in src/DB/models/user.model.ts. Passwords are hashed with bcrypt. Public registration assigns the user role. To provision the first administrator, register the account, then run db.users.updateOne({ email: "your-address@example.com" }, { $set: { role: "admin" } }) in that database.

## Shared services

Import `IntegrationsModule` in a consuming feature and inject the relevant provider. Provider tokens and their TypeScript types are exported from `src/shared/integrations.module.ts`.

| Provider | Capabilities | Configuration |
| --- | --- | --- |
| `STRIPE` | Checkout, subscriptions, payment intents, customers, coupons, refunds, webhook verification | `STRIPE_*` |
| `PaymobService` | Intentions, checkout URLs, payment links, transactions, voids, refunds, HMAC verification | `PAYMOB_*` |
| `CLOUDINARY` | Single, multiple and streaming uploads, deletion, streamed downloads | `CLOUDINARY_*`, `APP_NAME` |
| `MAIL` | SMTP delivery and HTML OTP email template | `SMTP_*`, `SENDER_EMAIL` |
| `RealtimeService` | User rooms, presence, connection counts and targeted emits | Socket.IO `auth.accessToken` contains the full `Bearer <token>` header value |

For example, inject the Stripe provider with `constructor(@Inject(STRIPE) private readonly payments: StripePayments) {}`. The Express project supplied payment helpers for other features to call. For a Stripe webhook controller, pass Nest's `req.rawBody` and the `stripe-signature` header to `constructWebhookEvent`. Raw body capture is enabled when the application is created in `main.ts`.

Socket.IO broadcasts `user:online` on the first connection and `user:offline` on the last disconnection. The original `chat:sendMessage` callback acknowledges receipt. The daily 02:00 reminder job logs its scheduled run. Chat delivery and reminder recipients are application-specific extension points.

Use `UploadFileInterceptor` with `@UseInterceptors` for multipart uploads. Filter, sort, search, pagination, OTP generation and AES helpers are under `src/shared/utils/`. The project also retains the original runtime packages for AWS, Firebase, Redis, Puppeteer and other available SDKs. The source supplied those packages without application endpoints.

Helmet, CORS, Pino request logging and global rate limiting are configured during startup. Registration and login share an additional 10-request limit per 15 minutes. Configure settings in `src/config/env.ts` through your local `.env` file. External provider credentials are optional at startup and required when using the corresponding service.

## Verification

The API tests use a separate MongoDB database with a random name. Run MongoDB locally or set MONGOOSE_TEST_URI to a test server. The tests drop their database after the run and use real local HTTP and Socket.IO connections. Integration tests exercise Stripe webhook signatures, a local Paymob HTTP fixture, Cloudinary SDK calls and email composition using a Nodemailer stream transport. They use synthetic credentials and do not charge a card, upload to a cloud account or deliver a message to a mailbox.
