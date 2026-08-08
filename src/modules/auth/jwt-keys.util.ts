import { createHash, createPrivateKey, createPublicKey } from 'crypto';
import { readFileSync } from 'fs';
import { resolve } from 'path';

export interface RsaJwtKeyMaterial {
  privateKeyPem: string;
  publicKeyPem: string;
  keyId: string;
}

export interface JwkRsaPublicKey {
  kty: 'RSA';
  use: 'sig';
  alg: 'RS256';
  kid: string;
  n: string;
  e: string;
}

export interface JwksResponse {
  keys: JwkRsaPublicKey[];
}

const normalizePem = (value: string): string =>
  value.replace(/\\n/g, '\n').trim();

const readPem = (inline?: string, filePath?: string): string | undefined => {
  if (inline && inline.trim().length > 0) {
    return normalizePem(inline);
  }

  if (filePath && filePath.trim().length > 0) {
    return normalizePem(readFileSync(resolve(filePath), 'utf8'));
  }

  return undefined;
};

export const loadRsaJwtKeys = (): RsaJwtKeyMaterial => {
  const privateKeyPem = readPem(
    process.env.JWT_PRIVATE_KEY,
    process.env.JWT_PRIVATE_KEY_PATH,
  );
  const publicKeyPem = readPem(
    process.env.JWT_PUBLIC_KEY,
    process.env.JWT_PUBLIC_KEY_PATH,
  );

  if (!privateKeyPem) {
    throw new Error(
      'JWT private key is required. Set JWT_PRIVATE_KEY or JWT_PRIVATE_KEY_PATH.',
    );
  }

  if (!publicKeyPem) {
    throw new Error(
      'JWT public key is required. Set JWT_PUBLIC_KEY or JWT_PUBLIC_KEY_PATH.',
    );
  }

  // Validate key material early at boot.
  createPrivateKey(privateKeyPem);
  createPublicKey(publicKeyPem);

  const keyId =
    process.env.JWT_KEY_ID?.trim() ||
    createHash('sha256').update(publicKeyPem).digest('hex').slice(0, 16);

  return { privateKeyPem, publicKeyPem, keyId };
};

export const buildJwks = (publicKeyPem: string, keyId: string): JwksResponse => {
  const jwk = createPublicKey(publicKeyPem).export({ format: 'jwk' }) as {
    kty?: string;
    n?: string;
    e?: string;
  };

  if (jwk.kty !== 'RSA' || !jwk.n || !jwk.e) {
    throw new Error('JWT public key must be an RSA key');
  }

  return {
    keys: [
      {
        kty: 'RSA',
        use: 'sig',
        alg: 'RS256',
        kid: keyId,
        n: jwk.n,
        e: jwk.e,
      },
    ],
  };
};
