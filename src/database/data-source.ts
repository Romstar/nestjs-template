import 'reflect-metadata';
import { config as loadEnv } from 'dotenv';
import { DataSource } from 'typeorm';
import { buildDataSourceOptions } from '../config/typeorm.config';

loadEnv({ path: process.env.ENV_FILE ?? '.env' });

export default new DataSource(buildDataSourceOptions());
