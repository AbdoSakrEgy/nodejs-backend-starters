const test = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { randomBytes, randomUUID } = require('node:crypto');
const { spawn } = require('node:child_process');
const { resolve } = require('node:path');
const { createConnection } = require('mongoose');
const { io } = require('socket.io-client');

async function waitForServer(server) {
  const { createInterface } = require('node:readline');
  const lines = createInterface({ input: server.stdout });
  const onExit = () => lines.close();
  server.once('exit', onExit);
  const timeout = setTimeout(() => lines.close(), 10000);
  try {
    for await (const line of lines) {
      if (line.startsWith('Server is running at ')) {
        const { port } = new URL(line.slice('Server is running at '.length));
        return 'http://127.0.0.1:' + port;
      }
    }
    throw new Error('Application did not report a listening port');
  } finally {
    clearTimeout(timeout);
    server.off('exit', onExit);
    lines.close();
    server.stdout.resume();
  }
}

async function stopServer(server) {
  if (!server?.pid || server.exitCode !== null || server.signalCode !== null) return;
  const stopped = once(server, 'exit');
  server.kill();
  await stopped;
}

test('HTTP, access control, Socket.IO and persistence across restarts', { timeout: 30000 }, async t => {
  const database = 'nest_test_' + randomBytes(12).toString('hex');
  const testUri = process.env.MONGOOSE_TEST_URI || 'mongodb://127.0.0.1:27017';
  const uriParts = /^(mongodb(?:\+srv)?:\/\/[^/?]+)(?:\/[^?]*)?(\?.*)?$/.exec(testUri);
  assert.ok(uriParts, 'MONGOOSE_TEST_URI must be a MongoDB connection string');
  const uri = uriParts[1] + '/' + database + (uriParts[2] || '');
  const environment = {
    ...process.env, NODE_ENV: 'test', PORT: '0', MONGOOSE_URI: uri,
    SALT: '4', RATE_LIMIT_MAX_REQUESTS: '100',
    JWT_ACCESS_SECRET: randomBytes(32).toString('hex'), JWT_REFRESH_SECRET: randomBytes(32).toString('hex'),
  };
  const connection = await createConnection(uri, { serverSelectionTimeoutMS: 5000 }).asPromise();
  let server;
  async function startServer() {
    server = spawn(process.execPath, [resolve(__dirname, '../dist/main.js')], {
      env: environment, stdio: ['ignore', 'pipe', 'inherit'],
    });
    return waitForServer(server);
  }
  const sockets = [];
  t.after(async () => {
    for (const socket of sockets) socket.close();
    try {
      await stopServer(server);
      assert.equal(connection.name, database);
      await connection.dropDatabase();
    } finally {
      await connection.close();
    }
  });
  let base = await startServer();

  async function request(method, path, status, body, token) {
    const res = await fetch(base + '/api/v1/' + path, {
      method, headers: { 'content-type': 'application/json', ...(token && { authorization: 'Bearer ' + token }) },
      body: JSON.stringify(body),
    });
    const result = await res.json();
    assert.equal(res.status, status, method + ' ' + path + ' ' + result.message);
    assert.equal(result.success, status < 400);
    return result;
  }
  const greeting = await fetch(base + '/api/v1');
  assert.equal(greeting.status, 200);
  assert.equal(await greeting.text(), 'Hello World!');
  await request('GET', 'health', 200);
  await request('GET', 'missing', 404);
  await request('GET', 'users', 401);
  const invalid = await request('POST', 'auth/register', 422, {});
  assert.ok(invalid.errors.some(error => error.field === 'email' && error.source === 'body'));
  const creds = { name: 'Test User', email: 'Person@example.com', password: 'example-password' };
  const { data: account } = await request('POST', 'auth/register', 201, creds);
  assert.equal(account.user.email, 'person@example.com');
  assert.deepEqual(Object.keys(account.user).sort(), ['email', 'id', 'name', 'role']);
  await request('POST', 'auth/register', 409, creds);
  await request('POST', 'auth/login', 401, { ...creds, password: 'wrong' });
  await request('POST', 'auth/login', 200, creds);
  const refreshed = await request('POST', 'auth/refresh-token', 200, { refreshToken: account.refreshToken });
  const token = refreshed.data.accessToken;
  await request('POST', 'auth/refresh-token', 401, { refreshToken: token });
  await request('GET', 'users', 401, undefined, account.refreshToken);
  await request('GET', 'users', 200, undefined, token);
  await request('GET', 'users/' + account.user.id, 200, undefined, token);
  await request('GET', 'users/missing', 404, undefined, token);
  await request('POST', 'users', 403, creds, token);
  await request('DELETE', 'users/' + account.user.id, 403, undefined, token);
  await request('PATCH', 'users/' + account.user.id, 200, { name: 'Updated name' }, token);
  const admin = {
    _id: randomUUID(), name: 'Admin', email: 'admin@example.com', role: 'admin', active: true,
    passwordHash: await require('bcrypt').hash(creds.password, 4),
  };
  await connection.collection('users').insertOne(admin);
  const { data: adminLogin } = await request('POST', 'auth/login', 200, { ...creds, email: admin.email });
  const { data: created } = await request('POST', 'users', 201, { ...creds, email: 'new@example.com' }, adminLogin.accessToken);
  await request('PATCH', 'users/' + created.id, 403, { name: 'Other user' }, token);
  await request('DELETE', 'users/' + created.id, 200, undefined, adminLogin.accessToken);
  await request('GET', 'users/' + created.id, 404, undefined, token);

  function socketFor(accessToken) {
    const socket = io(base, { auth: { accessToken }, transports: ['websocket'], autoConnect: false, reconnection: false });
    sockets.push(socket);
    return socket;
  }
  const denied = socketFor('');
  const rejection = once(denied, 'connect_error');
  denied.connect();
  assert.match((await rejection)[0].message, /unauthorized/i);
  const first = socketFor('Bearer ' + token);
  const connected = once(first, 'connect');
  first.connect();
  await connected;
  const second = socketFor('Bearer ' + adminLogin.accessToken);
  const online = once(first, 'user:online');
  second.connect();
  assert.equal((await online)[0].userId, admin._id);
  const ack = await first.timeout(2000).emitWithAck('chat:sendMessage', {});
  assert.equal(ack.message, 'fake event triggered');
  const offline = once(first, 'user:offline');
  second.close();
  assert.equal((await offline)[0].userId, admin._id);
  first.close();

  for (let i = 0; i < 4; i++) await request('POST', 'auth/login', 401, { ...creds, password: 'wrong' });
  await request('POST', 'auth/login', 429, creds);
  await stopServer(server);
  base = await startServer();
  assert.equal((await request('GET', 'users/' + account.user.id, 200, undefined, token)).data.name, 'Updated name');
});
