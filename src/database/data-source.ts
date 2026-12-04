import { DataSource } from 'typeorm';
import { dbOptions } from '../config/database.config';

// Used by the TypeORM CLI (npm run migration:run, etc.)
export default new DataSource(dbOptions);
