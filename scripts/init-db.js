const { Pool } = require('pg')
const fs = require('fs')
const path = require('path')

async function initDB() {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL })

  try {
    const schema = fs.readFileSync(
      path.join(__dirname, '..', 'db', 'schema.sql'),
      'utf-8'
    )
    await pool.query(schema)
    console.log('✅ Database schema created successfully')
  } catch (err) {
    console.error('❌ Error creating schema:', err.message)
    process.exit(1)
  } finally {
    await pool.end()
  }
}

initDB()
