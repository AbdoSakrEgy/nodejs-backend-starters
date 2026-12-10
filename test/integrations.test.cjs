const test = require('node:test');
const assert = require('node:assert/strict');
const { createServer } = require('node:http');
const { createHmac, randomBytes } = require('node:crypto');
const { Readable, Writable } = require('node:stream');
Object.assign(process.env, {
  NODE_ENV: 'test', APP_NAME: 'sample', STRIPE_SECRET_KEY: 'sk_test_fixture',
  STRIPE_WEBHOOK_SECRET: 'whsec_fixture', CRYPTO_SECRET_KEY: randomBytes(32).toString('hex'),
  CLOUDINARY_CLOUD_NAME: 'fixture', CLOUDINARY_API_KEY: 'fixture', CLOUDINARY_API_SECRET: 'fixture',
  SMTP_HOST: 'localhost', SMTP_USER: '', SMTP_PASS: '', GOOGLE_APP_PASSWORD: '', SENDER_EMAIL: 'sender@example.test',
});

test('Stripe operations and signed webhook verification', async t => {
  const service = require('../dist/shared/utils/stripe/stripe.service');
  const sdk = require('../dist/shared/utils/stripe/stripe.config').getStripeClient();
  const echo = (resource, method) => t.mock.method(resource, method, async (...args) => args);
  echo(sdk.checkout.sessions, 'create');
  echo(sdk.checkout.sessions, 'retrieve');
  assert.equal((await service.createCheckoutSession({ line_items: [] }))[0].mode, 'payment');
  assert.equal((await service.createSubscriptionCheckout({ line_items: [] }))[0].mode, 'subscription');
  assert.deepEqual(await service.getCheckoutSession('session'), ['session']);
  t.mock.method(sdk.paymentIntents, 'create', async () => ({ client_secret: 'client' }));
  t.mock.method(sdk.paymentIntents, 'retrieve', async id => ({ id, status: 'succeeded' }));
  assert.equal(await service.createPaymentIntent({ amount: 100, currency: 'usd' }), 'client');
  echo(sdk.customers, 'create');
  echo(sdk.subscriptions, 'update');
  echo(sdk.refunds, 'create');
  echo(sdk.coupons, 'create');
  assert.equal((await service.createCustomer('buyer@example.test'))[0].email, 'buyer@example.test');
  assert.deepEqual(await service.cancelSubscription('sub'), ['sub', { cancel_at_period_end: true }]);
  assert.deepEqual(await service.refund('pi', 50), [{ payment_intent: 'pi', amount: 50 }]);
  assert.deepEqual(await service.createCoupon({ percent_off: 5 }), [{ percent_off: 5 }]);
  const payload = JSON.stringify({ id: 'evt_fixture', object: 'event', type: 'checkout.session.completed', data: { object: { id: 'cs_fixture' } } });
  const signature = sdk.webhooks.generateTestHeaderString({ payload, secret: process.env.STRIPE_WEBHOOK_SECRET });
  const event = service.constructWebhookEvent(Buffer.from(payload), signature);
  assert.equal(event.id, 'evt_fixture');
  await service.handleWebhookEvent(event);
  assert.throws(() => service.constructWebhookEvent(Buffer.from(payload + ' '), signature));
});

test('Paymob intentions, links, transactions, refund, void and HMAC', async t => {
  const { PaymobService } = require('../dist/shared/utils/paymob/paymob.service');
  const calls = [];
  const server = createServer(async (req, res) => {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    calls.push({ path: req.url, auth: req.headers.authorization, body: JSON.parse(Buffer.concat(chunks).toString() || '{}') });
    res.setHeader('content-type', 'application/json');
    res.end(JSON.stringify({ token: 'fixture-token', id: '1', client_secret: 'fixture' }));
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const baseUrl = 'http://127.0.0.1:' + server.address().port;
  const service = new PaymobService({ baseUrl, apiKey: 'api', secretKey: 'secret', publicKey: 'public', integrationId: '123', hmacSecret: 'fixture-signature' });
  assert.equal((await service.createIntention({ amount: 350 })).client_secret, 'fixture');
  assert.equal(new URL(service.getCheckoutUrl('fixture')).searchParams.get('publicKey'), 'public');
  await service.refund(321, 15);
  await service.void(321);
  await service.getTransaction(321);
  await service.createQuickLink({ amountCents: 35, customerName: 'Name', customerEmail: 'x@example.test', customerMobile: '123', referenceId: 'ref' });
  assert.deepEqual(calls.map(c => c.path), ['/v1/intention/', '/api/auth/tokens', '/api/acceptance/void_refund/refund', '/api/acceptance/void_refund/void', '/api/acceptance/transactions/321', '/api/ecommerce/payment-links']);
  assert.equal(calls[0].auth, 'Token secret');
  assert.equal(calls[2].body.auth_token, 'fixture-token');
  assert.deepEqual(calls[5].body.integration_id, [123]);
  const callback = { obj: { amount_cents: 350, id: 321, success: true } };
  const signature = createHmac('sha512', 'fixture-signature').update('350321true').digest('hex');
  assert.ok(service.verifyCallback(callback, signature));
  assert.equal(service.verifyCallback(callback, 'invalid'), false);
});

test('Cloudinary SDK calls and streaming', async t => {
  const cloud = require('../dist/shared/utils/cloudinary/cloudinary.service');
  const sdk = require('cloudinary').v2;
  const result = { public_id: 'fixture', secure_url: 'https://res.cloudinary.com/fixture' };
  const uploads = t.mock.method(sdk.uploader, 'upload', async () => result);
  assert.deepEqual(await cloud.uploadManyFiles({ fileLocationArr: ['a', 'b'], storagePathOnCloudinary: 'files' }), [result, result]);
  assert.equal(uploads.mock.calls[0].arguments[1].folder, 'sample/files');
  const operations = [
    [sdk.uploader, 'destroy', cloud.destroySingleFile, { public_id: 'one' }, 'one'],
    [sdk.api, 'delete_resources', cloud.destroyManyFiles, { public_ids: ['one'] }, ['one']],
    [sdk.api, 'delete_resources_by_prefix', cloud.deleteByPrefix, { storagePathOnCloudinary: 'files' }, 'sample/files'],
    [sdk.api, 'delete_folder', cloud.deleteFolder, { storagePathOnCloudinary: 'files' }, 'sample/files'],
  ];
  for (const [object, method, run, arg, expected] of operations) {
    const call = t.mock.method(object, method, async () => ({}));
    await run(arg);
    assert.deepEqual(call.mock.calls[0].arguments[0], expected);
  }
  t.mock.method(sdk.uploader, 'upload_stream', (_options, complete) => new Writable({
    write(_chunk, _enc, cb) { cb(); },
    final(cb) { complete(null, result); cb(); },
  }));
  assert.deepEqual(await cloud.uploadStreamSingleFile({ fileLocation: __filename }), result);
  t.mock.method(require('axios'), 'get', async () => ({ data: Readable.from(['fixture']), headers: { 'content-type': 'text/plain' } }));
  const file = await cloud.getCloudinaryStream(result.secure_url);
  assert.equal(file.contentType, 'text/plain');
  assert.equal(await require('node:stream/consumers').text(file.stream), 'fixture');
});

test('email composition, upload limits, OTP, encryption and query helpers', async t => {
  const mailer = require('nodemailer');
  const realTransport = mailer.createTransport({ streamTransport: true, buffer: true });
  let message;
  t.mock.method(mailer, 'createTransport', () => ({
    async sendMail(input) {
      message = (await realTransport.sendMail(input)).message.toString();
      return { accepted: [input.to] };
    }, close() { realTransport.close(); },
  }));
  const { sendEmail } = require('../dist/shared/utils/send-email/send.email');
  const { template } = require('../dist/shared/utils/send-email/generate.HTML');
  const html = template({ otpCode: '4321', receiverName: 'Test', subject: 'Verify' });
  const result = await sendEmail({ to: 'recipient@example.test', subject: 'Verify', html });
  assert.ok(result.isEmailSended);
  assert.match(message, /recipient@example.test/);
  assert.match(message, /4321/);
  const { uploadOptions } = require('../dist/middlewares/multer.upload');
  const options = uploadOptions({ storeIn: 'memory' });
  assert.ok(options.limits.fileSize > 0);
  options.fileFilter({}, { mimetype: 'image/png' }, (error, accepted) => { assert.equal(error, null); assert.ok(accepted); });
  const { hashData, compareData } = require('../dist/shared/utils/bcrypt');
  const prefix = 'a'.repeat(72);
  const hash = await hashData(prefix + 'A');
  assert.ok(await compareData(prefix + 'A', hash));
  assert.equal(await compareData(prefix + 'B', hash), false);
  const { encrypt, decrypt } = require('../dist/shared/utils/crypto');
  assert.equal(decrypt(encrypt('test value')), 'test value');
  assert.match(require('../dist/shared/utils/generate.otp').generateOtp(6), /^\d{6}$/);
  const { QueryBuilder } = require('../dist/shared/utils/query/query-builder');
  const query = new QueryBuilder({ query: { page: '2', limit: '10', 'price[gte]': '5', search: 'shirt', sort: '-price' } });
  assert.deepEqual(query.filter({ allowedFields: ['price'], operators: { price: ['gte'] } }), { price: { gte: 5 } });
  assert.deepEqual(query.pagination(), { take: 10, skip: 10 });
  assert.deepEqual(query.sort(), [{ price: 'desc' }]);
  assert.deepEqual(query.search(['name']), { OR: [{ name: { contains: 'shirt' } }] });
});
