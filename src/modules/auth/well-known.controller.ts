import { Controller, Get, Header } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { Public } from '../../common/decorators/public.decorator';
import { JwtKeysService } from './jwt-keys.service';
import type { JwksResponse } from './jwt-keys.util';

@ApiExcludeController()
@Controller('.well-known')
export class WellKnownController {
  constructor(private readonly jwtKeysService: JwtKeysService) {}

  @Public()
  @Get('jwks.json')
  @Header('Cache-Control', 'public, max-age=600')
  @Header('Content-Type', 'application/json')
  getJwks(): JwksResponse {
    return this.jwtKeysService.getJwks();
  }
}
