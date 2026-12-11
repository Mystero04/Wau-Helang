import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveServerPort } from './serverConfig';

test('prefers --port CLI flag over environment variables', () => {
  assert.equal(
    resolveServerPort(['node', 'server.ts', '--port', '3000'], {
      PORT: '8080',
      NGINX_PORT: '8080',
    }),
    3000
  );
  assert.equal(
    resolveServerPort(['node', 'server.ts', '--port=4123'], {
      PORT: '8080',
      NGINX_PORT: '8080',
    }),
    4123
  );
});

test('skips PORT when it collides with NGINX_PORT and falls back to DEFAULT_APP_PORT or 3000', () => {
  assert.equal(
    resolveServerPort(['node', 'server.ts'], {
      PORT: '8080',
      NGINX_PORT: '8080',
      DEFAULT_APP_PORT: '3000',
    }),
    3000
  );
  assert.equal(
    resolveServerPort(['node', 'server.ts'], {
      PORT: '8080',
      NGINX_PORT: '8080',
    }),
    3000
  );
});

test('uses PORT when explicitly set and distinct from NGINX_PORT', () => {
  assert.equal(
    resolveServerPort(['node', 'server.ts'], {
      PORT: '3099',
      NGINX_PORT: '8080',
      DEFAULT_APP_PORT: '3000',
    }),
    3099
  );
});
