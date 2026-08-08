import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { TypeOrmModule } from '@nestjs/typeorm';
import type { StringValue } from 'ms';
import { UsersModule } from '../users/users.module';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { RefreshToken } from './entities/refresh-token.entity';
import { JwtKeysService } from './jwt-keys.service';
import { JwtStrategy } from './strategies/jwt.strategy';
import { WellKnownController } from './well-known.controller';

@Module({
  imports: [
    UsersModule,
    PassportModule.register({ defaultStrategy: 'jwt' }),
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        privateKey: configService.getOrThrow<string>('jwt.privateKey'),
        publicKey: configService.getOrThrow<string>('jwt.publicKey'),
        signOptions: {
          algorithm: 'RS256',
          expiresIn: configService.get<string>(
            'jwt.accessExpiresIn',
            '15m',
          ) as StringValue,
          keyid: configService.getOrThrow<string>('jwt.keyId'),
          issuer: configService.get<string>('jwt.issuer'),
        },
        verifyOptions: {
          algorithms: ['RS256'],
          issuer: configService.get<string>('jwt.issuer'),
        },
      }),
    }),
    TypeOrmModule.forFeature([RefreshToken]),
  ],
  controllers: [AuthController, WellKnownController],
  providers: [AuthService, JwtStrategy, JwtKeysService],
  exports: [AuthService, JwtModule, JwtKeysService],
})
export class AuthModule {}
