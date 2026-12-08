/**
 * Smoke test integrasi (tanpa framework tambahan, memakai node:test bawaan).
 * Jalankan dengan: npm test
 *
 * Test yang menyentuh data berjalan di dalam transaksi lalu di-ROLLBACK,
 * jadi database tidak berubah.
 */
const { test } = require('node:test')
const assert = require('node:assert/strict')
const { Pool } = require('pg')

const pool = new Pool({ connectionString: process.env.DATABASE_URL })

async function withRollback(fn) {
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    await fn(client)
  } finally {
    await client.query('ROLLBACK').catch(() => {})
    client.release()
  }
}

test('skema: kolom users.location_id tersedia', async () => {
  const result = await pool.query(
    `SELECT 1 FROM information_schema.columns
     WHERE table_name = 'users' AND column_name = 'location_id'`
  )
  assert.equal(result.rowCount, 1)
})

test('rejectLoan: query menolak pengajuan dengan parameter yang benar', async () => {
  await withRollback(async (client) => {
    const admin = await client.query("SELECT id FROM users WHERE role = 'admin' LIMIT 1")
    const loan = await client.query("SELECT id FROM loans WHERE status = 'diajukan' LIMIT 1")

    // Tidak ada data demo -> lewati (fresh database)
    if (admin.rowCount === 0 || loan.rowCount === 0) return

    const result = await client.query(
      `UPDATE loans SET status = 'ditolak', approved_by = $1, updated_at = NOW()
       WHERE id = $2 AND status = 'diajukan'`,
      [admin.rows[0].id, loan.rows[0].id]
    )

    assert.equal(result.rowCount, 1, 'harus ada 1 baris yang ditolak')
  })
})

test('audit log: insert memakai kolom yang dipakai lib/audit.js', async () => {
  await withRollback(async (client) => {
    const result = await client.query(
      `INSERT INTO audit_logs (user_id, action, entity, entity_id, old_values, new_values, ip_address)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id`,
      [null, 'test', 'test', null, JSON.stringify({ a: 1 }), JSON.stringify({ b: 2 }), null]
    )
    assert.ok(result.rows[0].id, 'audit log harus mendapatkan id')
  })
})

test('integritas: tidak ada aset dengan status ketersediaan yang salah', async () => {
  const result = await pool.query(`
    SELECT a.asset_code
    FROM assets a
    WHERE (a.is_available = TRUE AND a.condition IN ('rusak_berat', 'hilang', 'dihapuskan'))
       OR (
         a.is_available = FALSE
         AND a.condition IN ('baik', 'rusak_ringan')
         AND NOT EXISTS (
           SELECT 1 FROM loans l
           WHERE l.asset_id = a.id
             AND l.status IN ('diajukan', 'disetujui', 'dipinjam', 'terlambat')
         )
       )
  `)
  assert.equal(result.rowCount, 0, 'ada aset dengan ketersediaan tidak konsisten')
})

test('seed: semua status peminjaman terwakili', async () => {
  const expected = ['diajukan', 'disetujui', 'ditolak', 'dibatalkan', 'dipinjam', 'dikembalikan']
  const result = await pool.query('SELECT DISTINCT status FROM loans')
  const actual = result.rows.map((row) => row.status)

  if (actual.length === 0) return // database belum di-seed

  for (const status of expected) {
    assert.ok(actual.includes(status), `status peminjaman "${status}" belum ada di seed`)
  }
})

test.after(async () => {
  await pool.end()
})
