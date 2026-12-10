import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { AppController } from './app.controller';
import { AppService } from './app.service';

test('AppController returns the application greeting', () => {
  const controller = new AppController(new AppService());
  assert.equal(controller.getHello(), 'Hello World!');
});
