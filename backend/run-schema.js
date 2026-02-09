const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');

async function runSchema() {
  const connStr = process.env.DATABASE_URL.replace(/[?&]sslmode=[^&]*/g, '');
  const pool = new Pool({ 
    connectionString: connStr,
    ssl: { rejectUnauthorized: false }
  });
  const schema = fs.readFileSync(path.join(__dirname, 'src', 'utils', 'schema.sql'), 'utf8');
  
  try {
    await pool.query(schema);
    console.log('Schema created successfully!');
  } catch (err) {
    console.error('Error running schema:', err.message);
  } finally {
    await pool.end();
  }
}

runSchema();
