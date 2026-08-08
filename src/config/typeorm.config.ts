import { ConfigService } from '@nestjs/config';
import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { DataSourceOptions } from 'typeorm';

export const buildTypeOrmOptions = (
  configService: ConfigService,
): TypeOrmModuleOptions => {
  const ssl = configService.get<boolean>('database.ssl');

  return {
    type: 'postgres',
    host: configService.get<string>('database.host'),
    port: configService.get<number>('database.port'),
    username: configService.get<string>('database.username'),
    password: configService.get<string>('database.password'),
    database: configService.get<string>('database.name'),
    autoLoadEntities: true,
    synchronize: false,
    logging: configService.get<boolean>('database.logging'),
    ssl: ssl ? { rejectUnauthorized: true } : false,
    migrationsRun: false,
    migrations: [__dirname + '/../database/migrations/*{.ts,.js}'],
  };
};

export const buildDataSourceOptions = (): DataSourceOptions => {
  const ssl = process.env.DATABASE_SSL === 'true';

  return {
    type: 'postgres',
    host: process.env.DATABASE_HOST,
    port: parseInt(process.env.DATABASE_PORT ?? '5432', 10),
    username: process.env.DATABASE_USER,
    password: process.env.DATABASE_PASSWORD,
    database: process.env.DATABASE_NAME,
    entities: [__dirname + '/../**/*.entity{.ts,.js}'],
    migrations: [__dirname + '/../database/migrations/*{.ts,.js}'],
    synchronize: false,
    logging: process.env.DATABASE_LOGGING === 'true',
    ssl: ssl ? { rejectUnauthorized: true } : false,
  };
};
