import 'dotenv/config';
import { join } from 'path';
import { DataSourceOptions } from 'typeorm';

// One config used by BOTH the Nest app and the TypeORM CLI (migrations/seed)
export const dbOptions: DataSourceOptions = {
  type: 'postgres',
  host: process.env.DB_HOST ?? 'localhost',
  port: Number(process.env.DB_PORT ?? 5432),
  username: process.env.DB_USERNAME,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_DATABASE ?? process.env.DB_NAME,
  entities: [join(__dirname, '..', '**', '*.entity.{ts,js}')],
  migrations: [join(__dirname, '..', 'database', 'migrations', '*.{ts,js}')],
  synchronize: false, // schema is controlled ONLY by migrations
  logging: ['error', 'warn', 'migration'],
};
