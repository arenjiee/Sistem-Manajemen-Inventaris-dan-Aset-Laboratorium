const { Pool } = require('pg')
const fs = require('fs')
const path = require('path')

async function seedDB() {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL })

  try {
    const seed = fs.readFileSync(
      path.join(__dirname, '..', 'db', 'seed.sql'),
      'utf-8'
    )
    await pool.query(seed)
    console.log('✅ Database seeded successfully')
  } catch (err) {
    console.error('❌ Error seeding database:', err.message)
    process.exit(1)
  } finally {
    await pool.end()
  }
}

seedDB()
