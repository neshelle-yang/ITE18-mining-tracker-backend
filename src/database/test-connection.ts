import dataSource from './data-source';

(async () => {
  try {
    await dataSource.initialize();
    const r = await dataSource.query('SELECT current_database() AS db, version() AS v');
    console.log('Connected to:', r[0].db);
    console.log(r[0].v);
    await dataSource.destroy();
  } catch (e) {
    console.error('Connection FAILED:', (e as Error).message);
    process.exit(1);
  }
})();
