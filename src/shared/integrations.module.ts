import { Module } from '@nestjs/common';
import { UserModule } from '../modules/user/user.module';
import { ReminderJob } from './jobs/sendReminderEmail';
import * as cloudinary from './utils/cloudinary/cloudinary.service';
import { createPaymobService } from './utils/paymob/paymob.config';
import { PaymobService } from './utils/paymob/paymob.service';
import { sendEmail } from './utils/send-email/send.email';
import { template } from './utils/send-email/generate.HTML';
import { RealtimeService } from './utils/socketio/socket.io.server';
import * as stripe from './utils/stripe/stripe.service';

export const STRIPE = Symbol('Stripe');
export const CLOUDINARY = Symbol('Cloudinary');
export const MAIL = Symbol('Mail');
export type StripePayments = typeof stripe;
export type CloudinaryStorage = typeof cloudinary;
export type Mail = { sendEmail: typeof sendEmail; template: typeof template };

@Module({
  imports: [UserModule],
  providers: [
    { provide: STRIPE, useValue: stripe },
    { provide: CLOUDINARY, useValue: cloudinary },
    { provide: MAIL, useValue: { sendEmail, template } },
    { provide: PaymobService, useFactory: createPaymobService },
    RealtimeService, ReminderJob,
  ],
  exports: [STRIPE, CLOUDINARY, MAIL, PaymobService, RealtimeService],
})
export class IntegrationsModule {}
