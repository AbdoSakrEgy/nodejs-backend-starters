/**
 * Centralized environment configuration.
 * Read settings on demand, after ConfigModule has loaded .env.
 */
export const env = {
  // Shared
  get NODE_ENV() {
    return process.env["NODE_ENV"] ?? "development";
  },
  get PORT() {
    return parseInt(process.env["PORT"] ?? "5000", 10);
  },
  get APP_NAME() {
    return process.env["APP_NAME"] ?? "";
  },

  get isDevelopment() {
    return this.NODE_ENV === "development";
  },
  get isProduction() {
    return this.NODE_ENV === "production";
  },
  get isTest() {
    return this.NODE_ENV === "test";
  },

  // JWT
  get JWT_ACCESS_SECRET() {
    return process.env["JWT_ACCESS_SECRET"] ?? "";
  },
  get JWT_REFRESH_SECRET() {
    return process.env["JWT_REFRESH_SECRET"] ?? "";
  },
  get JWT_ACCESS_EXPIRES_IN() {
    return process.env["JWT_ACCESS_EXPIRES_IN"] ?? "15m";
  },
  get JWT_REFRESH_EXPIRES_IN() {
    return process.env["JWT_REFRESH_EXPIRES_IN"] ?? "7d";
  },

  // Encryption
  get CRYPTO_SECRET_KEY() {
    return process.env["CRYPTO_SECRET_KEY"] ?? "";
  },

  // Email
  get SMTP_HOST() {
    return process.env["SMTP_HOST"] ?? "";
  },
  get SMTP_PORT() {
    return parseInt(process.env["SMTP_PORT"] ?? "587", 10);
  },
  get SMTP_USER() {
    return process.env["SMTP_USER"] ?? "";
  },
  get SMTP_PASS() {
    return process.env["SMTP_PASS"] ?? "";
  },

  // Redis
  get REDIS_URL() {
    return process.env["REDIS_URL"] ?? "";
  },

  // Cloudinary
  get CLOUDINARY_CLOUD_NAME() {
    return process.env["CLOUDINARY_CLOUD_NAME"] ?? "";
  },
  get CLOUDINARY_API_KEY() {
    return process.env["CLOUDINARY_API_KEY"] ?? "";
  },
  get CLOUDINARY_API_SECRET() {
    return process.env["CLOUDINARY_API_SECRET"] ?? "";
  },

  // AWS
  get AWS_ACCESS_KEY_ID() {
    return process.env["AWS_ACCESS_KEY_ID"] ?? "";
  },
  get AWS_SECRET_ACCESS_KEY() {
    return process.env["AWS_SECRET_ACCESS_KEY"] ?? "";
  },
  get AWS_REGION() {
    return process.env["AWS_REGION"] ?? "us-east-1";
  },
  get AWS_S3_BUCKET() {
    return process.env["AWS_S3_BUCKET"] ?? "";
  },

  // stripe.ts / stipe.service.ts
  get STRIPE_SECRET_KEY() {
    return process.env["STRIPE_SECRET_KEY"] ?? "";
  },
  get STRIPE_WEBHOOK_SECRET() {
    return process.env["STRIPE_WEBHOOK_SECRET"] ?? "";
  },
  get STRIPE_SUCCESS_URL() {
    return process.env["STRIPE_SUCCESS_URL"] ?? "";
  },
  get STRIPE_CANCEL_URL() {
    return process.env["STRIPE_CANCEL_URL"] ?? "";
  },

  // paymob.config.ts / paymob.service.ts
  get PAYMOB_SECRET_KEY() {
    return process.env["PAYMOB_SECRET_KEY"] ?? "";
  },
  get PAYMOB_PUBLIC_KEY() {
    return process.env["PAYMOB_PUBLIC_KEY"] ?? "";
  },
  get PAYMOB_API_KEY() {
    return process.env["PAYMOB_API_KEY"] ?? "";
  },
  get PAYMOB_INTEGRATION_ID() {
    return process.env["PAYMOB_INTEGRATION_ID"] ?? "";
  },
  get PAYMOB_HMAC_SECRET() {
    return process.env["PAYMOB_HMAC_SECRET"] ?? "";
  },
  get PAYMOB_BASE_URL() {
    return process.env["PAYMOB_BASE_URL"] ?? "https://accept.paymob.com";
  },
  get PAYMOB_AUTH_TOKEN_TTL_MS() {
    return parseInt(process.env["PAYMOB_AUTH_TOKEN_TTL_MS"] ?? "3300000", 10);
  },

  // Firebase
  get FIREBASE_PROJECT_ID() {
    return process.env["FIREBASE_PROJECT_ID"] ?? "";
  },

  // Rate Limiting
  get RATE_LIMIT_WINDOW_MS() {
    return parseInt(process.env["RATE_LIMIT_WINDOW_MS"] ?? "900000", 10);
  },
  get RATE_LIMIT_MAX_REQUESTS() {
    return parseInt(process.env["RATE_LIMIT_MAX_REQUESTS"] ?? "100", 10);
  },

  // CORS
  get CORS_ORIGIN() {
    return process.env["CORS_ORIGIN"] ?? "http://localhost:3000";
  },

  // cloudinary.config.ts
  get CLOUD_NAME() {
    return process.env["CLOUD_NAME"] ?? "";
  },
  get API_KEY() {
    return process.env["API_KEY"] ?? "";
  },
  get API_SECRET() {
    return process.env["API_SECRET"] ?? "";
  },

  // cloudinary.config.ts
  get HOST_EMAIL() {
    return process.env["HOST_EMAIL"] ?? "";
  },
  get SENDER_EMAIL() {
    return process.env["SENDER_EMAIL"] ?? "";
  },
  get GOOGLE_APP_PASSWORD() {
    return process.env["GOOGLE_APP_PASSWORD"] ?? "";
  },

  // multer.upload.ts
  get MULTER_MAX_FILE_SIZE_MB() {
    return parseInt(process.env["MAX_FILE_SIZE_MB"] ?? "200", 10);
  },

  // bcrypt.ts
  get SALT() {
    return process.env["SALT"] ?? "12";
  },
} as const;
