import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { buildJwks, JwksResponse } from './jwt-keys.util';

@Injectable()
export class JwtKeysService {
  constructor(private readonly configService: ConfigService) {}

  getPrivateKey(): string {
    return this.configService.getOrThrow<string>('jwt.privateKey');
  }

  getPublicKey(): string {
    return this.configService.getOrThrow<string>('jwt.publicKey');
  }

  getKeyId(): string {
    return this.configService.getOrThrow<string>('jwt.keyId');
  }

  getJwks(): JwksResponse {
    return buildJwks(this.getPublicKey(), this.getKeyId());
  }
}
