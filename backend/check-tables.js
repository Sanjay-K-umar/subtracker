const { Pool } = require('pg');
const pool = new Pool({
  connectionString: 'postgres://postgres.gzvqhgnsafqccduibosh:E0KkQ3YhdpREn2o9@aws-1-us-east-1.pooler.supabase.com:5432/postgres',
  ssl: { rejectUnauthorized: false }
});

pool.query("SELECT table_name FROM information_schema.tables WHERE table_schema='public'")
  .then(r => { console.log(r.rows.map(x => x.table_name)); pool.end(); })
  .catch(e => { console.error(e.message); pool.end(); });
