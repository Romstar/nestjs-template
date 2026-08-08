import {
  Injectable,
  UnauthorizedException,
  ForbiddenException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { createHash, randomUUID } from 'crypto';
import { Response } from 'express';
import { Repository, IsNull, MoreThan } from 'typeorm';
import { UsersService } from '../users/users.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { RefreshToken } from './entities/refresh-token.entity';
import { User } from '../users/entities/user.entity';
import { JwtPayload } from './strategies/jwt.strategy';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    @InjectRepository(RefreshToken)
    private readonly refreshTokenRepository: Repository<RefreshToken>,
  ) {}

  async register(dto: RegisterDto) {
    const user = await this.usersService.create(dto);
    return this.toPublicUser(user);
  }

  async login(
    dto: LoginDto,
    meta: { userAgent?: string; ipAddress?: string },
    res: Response,
  ) {
    const user = await this.usersService.findByEmail(dto.email);

    if (!user || !(await this.usersService.validatePassword(user, dto.password))) {
      throw new UnauthorizedException('Invalid email or password');
    }

    if (!user.isActive) {
      throw new ForbiddenException('User account is inactive');
    }

    return this.issueSession(user, meta, res);
  }

  async refresh(
    rawRefreshToken: string | undefined,
    meta: { userAgent?: string; ipAddress?: string },
    res: Response,
  ) {
    if (!rawRefreshToken) {
      throw new UnauthorizedException('Refresh token is missing');
    }

    const tokenHash = this.hashToken(rawRefreshToken);
    const stored = await this.refreshTokenRepository.findOne({
      where: {
        tokenHash,
        revokedAt: IsNull(),
        expiresAt: MoreThan(new Date()),
      },
      relations: ['user'],
    });

    if (!stored || !stored.user) {
      throw new UnauthorizedException('Refresh token is invalid or expired');
    }

    if (!stored.user.isActive) {
      throw new ForbiddenException('User account is inactive');
    }

    stored.revokedAt = new Date();
    await this.refreshTokenRepository.save(stored);

    return this.issueSession(stored.user, meta, res);
  }

  async logout(rawRefreshToken: string | undefined, res: Response) {
    if (rawRefreshToken) {
      const tokenHash = this.hashToken(rawRefreshToken);
      const stored = await this.refreshTokenRepository.findOne({
        where: { tokenHash, revokedAt: IsNull() },
      });

      if (stored) {
        stored.revokedAt = new Date();
        await this.refreshTokenRepository.save(stored);
      }
    }

    this.clearRefreshCookie(res);
    return { message: 'Logged out' };
  }

  private async issueSession(
    user: User,
    meta: { userAgent?: string; ipAddress?: string },
    res: Response,
  ) {
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
    };

    const accessToken = await this.jwtService.signAsync(payload, {
      algorithm: 'RS256',
      privateKey: this.configService.getOrThrow<string>('jwt.privateKey'),
      keyid: this.configService.getOrThrow<string>('jwt.keyId'),
      issuer: this.configService.get<string>('jwt.issuer'),
      expiresIn: this.configService.get<string>(
        'jwt.accessExpiresIn',
        '15m',
      ) as `${number}${'s' | 'm' | 'h' | 'd'}`,
    });

    const rawRefreshToken = randomUUID() + '.' + randomUUID();
    const refreshExpiresIn = this.configService.get<string>(
      'jwt.refreshExpiresIn',
      '7d',
    );
    const expiresAt = this.addDuration(new Date(), refreshExpiresIn);

    const refreshToken = this.refreshTokenRepository.create({
      userId: user.id,
      tokenHash: this.hashToken(rawRefreshToken),
      expiresAt,
      revokedAt: null,
      replacedByTokenId: null,
      userAgent: meta.userAgent ?? null,
      ipAddress: meta.ipAddress ?? null,
    });

    await this.refreshTokenRepository.save(refreshToken);
    this.setRefreshCookie(res, rawRefreshToken, expiresAt);

    return {
      accessToken,
      tokenType: 'Bearer',
      expiresIn: this.configService.get<string>('jwt.accessExpiresIn', '15m'),
      user: this.toPublicUser(user),
    };
  }

  private setRefreshCookie(
    res: Response,
    token: string,
    expiresAt: Date,
  ): void {
    const cookieName = this.configService.getOrThrow<string>(
      'jwt.refreshCookieName',
    );

    res.cookie(cookieName, token, {
      httpOnly: true,
      secure: this.configService.get<boolean>('cookie.secure', false),
      sameSite: this.configService.get<'strict' | 'lax' | 'none'>(
        'cookie.sameSite',
        'lax',
      ),
      expires: expiresAt,
      path: '/',
    });
  }

  private clearRefreshCookie(res: Response): void {
    const cookieName = this.configService.getOrThrow<string>(
      'jwt.refreshCookieName',
    );

    res.clearCookie(cookieName, {
      httpOnly: true,
      secure: this.configService.get<boolean>('cookie.secure', false),
      sameSite: this.configService.get<'strict' | 'lax' | 'none'>(
        'cookie.sameSite',
        'lax',
      ),
      path: '/',
    });
  }

  private hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  private addDuration(from: Date, duration: string): Date {
    const match = /^(\d+)([smhd])$/.exec(duration);
    if (!match) {
      return new Date(from.getTime() + 7 * 24 * 60 * 60 * 1000);
    }

    const amount = parseInt(match[1], 10);
    const unit = match[2];
    const multipliers: Record<string, number> = {
      s: 1000,
      m: 60 * 1000,
      h: 60 * 60 * 1000,
      d: 24 * 60 * 60 * 1000,
    };

    return new Date(from.getTime() + amount * multipliers[unit]);
  }

  private toPublicUser(user: User) {
    return {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
    };
  }
}
