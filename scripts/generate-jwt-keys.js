#!/usr/bin/env node
const { generateKeyPairSync, createHash } = require('crypto');
const { mkdirSync, writeFileSync } = require('fs');
const { resolve } = require('path');

const outDir = resolve(process.cwd(), 'keys');
mkdirSync(outDir, { recursive: true });

const { privateKey, publicKey } = generateKeyPairSync('rsa', {
  modulusLength: 2048,
  publicKeyEncoding: { type: 'spki', format: 'pem' },
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
});

const privatePath = resolve(outDir, 'private.pem');
const publicPath = resolve(outDir, 'public.pem');
writeFileSync(privatePath, privateKey, { mode: 0o600 });
writeFileSync(publicPath, publicKey);

const keyId = createHash('sha256').update(publicKey).digest('hex').slice(0, 16);

console.log(`Wrote ${privatePath}`);
console.log(`Wrote ${publicPath}`);
console.log(`Suggested JWT_KEY_ID=${keyId}`);
console.log('Set JWT_PRIVATE_KEY_PATH=./keys/private.pem');
console.log('Set JWT_PUBLIC_KEY_PATH=./keys/public.pem');
