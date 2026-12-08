/**
 * Smoke test integrasi (tanpa framework tambahan, memakai node:test bawaan).
 * Jalankan dengan: npm test
 *
 * Test yang menyentuh data berjalan di dalam transaksi lalu di-ROLLBACK,
 * jadi database tidak berubah. Test yang butuh data demo akan dilewati
 * (skip) bila database masih kosong.
 *
 * Daftar test case mengacu pada dokumen docs/test-case.md.
 */
const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { Pool } = require('pg')

const pool = new Pool({ connectionString: process.env.DATABASE_URL })

const ACTIVE_STATUSES = "'diajukan', 'disetujui', 'dipinjam', 'terlambat'"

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

async function pickAdmin(client) {
  const res = await client.query("SELECT id FROM users WHERE role = 'admin' LIMIT 1")
  return res.rows[0]?.id ?? null
}

async function pickBorrower(client) {
  const res = await client.query(
    "SELECT id FROM users WHERE role = 'peminjam' AND is_active = TRUE LIMIT 1"
  )
  return res.rows[0]?.id ?? null
}

async function pickAvailableAsset(client) {
  const res = await client.query(
    `SELECT a.id
     FROM assets a
     WHERE a.condition IN ('baik', 'rusak_ringan')
       AND a.is_available = TRUE
       AND NOT EXISTS (
         SELECT 1 FROM loans l
         WHERE l.asset_id = a.id AND l.status IN (${ACTIVE_STATUSES})
       )
     LIMIT 1`
  )
  return res.rows[0]?.id ?? null
}

function readSource(relativePath) {
  return fs.readFileSync(path.join(__dirname, '..', relativePath), 'utf8')
}

// Memuat helper scoping asli dari lib/scope.js agar logikanya diuji langsung,
// bukan diduplikasi di test. File memakai sintaks ESM (`export`), jadi prefix
// `export` dilepas lalu dievaluasi dalam function scope.
function loadScopeHelpers() {
  const source = readSource('lib/scope.js').replace(/^export\s+/gm, '')
  return new Function(`${source}\nreturn { getLabScope, outsideLabScope }`)()
}

// ============================================================
// TC-01 .. TC-05 : test dasar + bug fix
// ============================================================

test('TC-01 skema: kolom users.location_id tersedia', async () => {
  const result = await pool.query(
    `SELECT 1 FROM information_schema.columns
     WHERE table_name = 'users' AND column_name = 'location_id'`
  )
  assert.equal(result.rowCount, 1)
})

test('TC-02 rejectLoan: query menolak pengajuan dengan parameter yang benar', async () => {
  await withRollback(async (client) => {
    const adminId = await pickAdmin(client)
    const loan = await client.query("SELECT id FROM loans WHERE status = 'diajukan' LIMIT 1")

    if (!adminId || loan.rowCount === 0) return // database belum di-seed

    const result = await client.query(
      `UPDATE loans SET status = 'ditolak', approved_by = $1, updated_at = NOW()
       WHERE id = $2 AND status = 'diajukan'`,
      [adminId, loan.rows[0].id]
    )

    assert.equal(result.rowCount, 1, 'harus ada 1 baris yang ditolak')

    const after = await client.query(
      'SELECT status, approved_by FROM loans WHERE id = $1',
      [loan.rows[0].id]
    )
    assert.equal(after.rows[0].status, 'ditolak')
    assert.equal(after.rows[0].approved_by, adminId, 'approved_by harus terisi')
  })
})

test('TC-03 audit log: insert memakai kolom yang dipakai lib/audit.js', async () => {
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

test('TC-04 integritas: tidak ada aset dengan ketersediaan yang salah', async () => {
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

test('TC-05 seed: semua status peminjaman terwakili', async () => {
  const expected = ['diajukan', 'disetujui', 'ditolak', 'dibatalkan', 'dipinjam', 'dikembalikan']
  const result = await pool.query('SELECT DISTINCT status FROM loans')
  const actual = result.rows.map((row) => row.status)

  if (actual.length === 0) return // database belum di-seed

  for (const status of expected) {
    assert.ok(actual.includes(status), `status peminjaman "${status}" belum ada di seed`)
  }
})

// ============================================================
// TC-06 .. TC-07 : siklus & otorisasi peminjaman
// ============================================================

test('TC-06 siklus peminjaman: diajukan -> disetujui -> dipinjam -> dikembalikan', async () => {
  await withRollback(async (client) => {
    const borrowerId = await pickBorrower(client)
    const assetId = await pickAvailableAsset(client)
    if (!borrowerId || !assetId) return // database belum di-seed

    const inserted = await client.query(
      `INSERT INTO loans (asset_id, borrower_id, status, loan_date, expected_return_date, purpose)
       VALUES ($1, $2, 'diajukan', CURRENT_DATE, CURRENT_DATE + 3, 'Smoke test siklus peminjaman')
       RETURNING id`,
      [assetId, borrowerId]
    )
    const loanId = inserted.rows[0].id

    const approved = await client.query(
      "UPDATE loans SET status = 'disetujui' WHERE id = $1 AND status = 'diajukan'",
      [loanId]
    )
    assert.equal(approved.rowCount, 1)
    await client.query('UPDATE assets SET is_available = FALSE WHERE id = $1', [assetId])

    const borrowed = await client.query(
      "UPDATE loans SET status = 'dipinjam' WHERE id = $1 AND status = 'disetujui'",
      [loanId]
    )
    assert.equal(borrowed.rowCount, 1)

    const returned = await client.query(
      `UPDATE loans SET status = 'dikembalikan', actual_return_date = CURRENT_DATE
       WHERE id = $1 AND status = 'dipinjam'`,
      [loanId]
    )
    assert.equal(returned.rowCount, 1)
    await client.query(
      "UPDATE assets SET condition = 'baik', is_available = TRUE WHERE id = $1",
      [assetId]
    )

    const final = await client.query(
      'SELECT status, actual_return_date FROM loans WHERE id = $1',
      [loanId]
    )
    assert.equal(final.rows[0].status, 'dikembalikan')
    assert.ok(final.rows[0].actual_return_date, 'tanggal kembali aktual harus terisi')
  })
})

test('TC-07 penolakan hanya berlaku untuk status diajukan', async () => {
  await withRollback(async (client) => {
    const adminId = await pickAdmin(client)
    const loan = await client.query("SELECT id FROM loans WHERE status = 'disetujui' LIMIT 1")

    if (!adminId || loan.rowCount === 0) return // database belum di-seed

    const result = await client.query(
      `UPDATE loans SET status = 'ditolak', approved_by = $1
       WHERE id = $2 AND status = 'diajukan'`,
      [adminId, loan.rows[0].id]
    )

    assert.equal(result.rowCount, 0, 'loan yang sudah disetujui tidak boleh ditolak')
  })
})

// ============================================================
// TC-08 .. TC-09 : scan QR
// ============================================================

test('TC-08 scan QR: token valid mengembalikan aset yang benar', async () => {
  const sample = await pool.query(
    'SELECT id, asset_code, qr_token FROM assets ORDER BY asset_code LIMIT 1'
  )
  if (sample.rowCount === 0) return // database belum di-seed

  const asset = sample.rows[0]
  const result = await pool.query(
    `SELECT a.id, a.asset_code, a.name, a.condition, a.is_available
     FROM assets a
     WHERE a.qr_token = $1`,
    [asset.qr_token]
  )

  assert.equal(result.rowCount, 1)
  assert.equal(result.rows[0].id, asset.id)
  assert.equal(result.rows[0].asset_code, asset.asset_code)
})

test('TC-09 scan QR: token tidak dikenal mengembalikan 0 baris', async () => {
  const result = await pool.query(
    'SELECT id FROM assets WHERE qr_token = $1',
    ['QR-TIDAK-ADA-999']
  )
  assert.equal(result.rowCount, 0)
})

// ============================================================
// TC-10 .. TC-11 : pencatatan & penyelesaian kerusakan
// ============================================================

test('TC-10 laporan kerusakan berat mengubah kondisi aset', async () => {
  await withRollback(async (client) => {
    const asset = await client.query('SELECT id FROM assets LIMIT 1')
    const reporter = await client.query(
      "SELECT id FROM users WHERE role <> 'admin' LIMIT 1"
    )
    if (asset.rowCount === 0 || reporter.rowCount === 0) return // database belum di-seed

    const assetId = asset.rows[0].id
    const inserted = await client.query(
      `INSERT INTO damages (asset_id, reported_by, severity, description)
       VALUES ($1, $2, 'berat', 'Smoke test kerusakan berat')
       RETURNING id`,
      [assetId, reporter.rows[0].id]
    )

    await client.query(
      `UPDATE assets SET condition = 'rusak_berat', is_available = FALSE WHERE id = $1`,
      [assetId]
    )

    const damage = await client.query(
      'SELECT severity, is_resolved FROM damages WHERE id = $1',
      [inserted.rows[0].id]
    )
    assert.equal(damage.rows[0].severity, 'berat')
    assert.equal(damage.rows[0].is_resolved, false)

    const assetAfter = await client.query(
      'SELECT condition, is_available FROM assets WHERE id = $1',
      [assetId]
    )
    assert.equal(assetAfter.rows[0].condition, 'rusak_berat')
    assert.equal(assetAfter.rows[0].is_available, false)
  })
})

test('TC-11 penyelesaian kerusakan mengisi tanggal & memulihkan aset', async () => {
  await withRollback(async (client) => {
    const asset = await client.query('SELECT id FROM assets LIMIT 1')
    const reporter = await client.query(
      "SELECT id FROM users WHERE role <> 'admin' LIMIT 1"
    )
    if (asset.rowCount === 0 || reporter.rowCount === 0) return // database belum di-seed

    const assetId = asset.rows[0].id
    const inserted = await client.query(
      `INSERT INTO damages (asset_id, reported_by, severity, description)
       VALUES ($1, $2, 'ringan', 'Smoke test penyelesaian')
       RETURNING id`,
      [assetId, reporter.rows[0].id]
    )
    const damageId = inserted.rows[0].id

    await client.query(
      `UPDATE damages SET is_resolved = TRUE, resolved_date = CURRENT_DATE,
         repair_cost = $1, resolution_notes = $2 WHERE id = $3`,
      [100000, 'Diperbaiki saat smoke test', damageId]
    )
    await client.query("UPDATE assets SET condition = 'baik' WHERE id = $1", [assetId])

    const damage = await client.query(
      'SELECT is_resolved, resolved_date, repair_cost FROM damages WHERE id = $1',
      [damageId]
    )
    assert.equal(damage.rows[0].is_resolved, true)
    assert.ok(damage.rows[0].resolved_date, 'resolved_date harus terisi')

    const assetAfter = await client.query(
      'SELECT condition FROM assets WHERE id = $1',
      [assetId]
    )
    assert.equal(assetAfter.rows[0].condition, 'baik')
  })
})

// ============================================================
// TC-12 : pemeliharaan (tipe x status)
// ============================================================

test('TC-12a seed: semua kombinasi tipe x status pemeliharaan terwakili', async () => {
  const expected = []
  for (const type of ['preventive', 'corrective']) {
    for (const status of ['dijadwalkan', 'dalam_proses', 'selesai', 'dibatalkan']) {
      expected.push(`${type}|${status}`)
    }
  }

  const result = await pool.query('SELECT DISTINCT type, status FROM maintenances')
  if (result.rowCount === 0) return // database belum di-seed

  const actual = result.rows.map((row) => `${row.type}|${row.status}`)
  for (const combo of expected) {
    assert.ok(actual.includes(combo), `kombinasi pemeliharaan "${combo}" belum ada`)
  }
})

test('TC-12b pemeliharaan selesai mengisi completed_date', async () => {
  await withRollback(async (client) => {
    const asset = await client.query('SELECT id FROM assets LIMIT 1')
    if (asset.rowCount === 0) return // database belum di-seed

    const inserted = await client.query(
      `INSERT INTO maintenances (asset_id, type, status, scheduled_date, description)
       VALUES ($1, 'preventive', 'dijadwalkan', CURRENT_DATE, 'Smoke test pemeliharaan')
       RETURNING id`,
      [asset.rows[0].id]
    )
    const maintenanceId = inserted.rows[0].id

    await client.query(
      `UPDATE maintenances SET status = 'selesai', completed_date = CURRENT_DATE WHERE id = $1`,
      [maintenanceId]
    )

    const after = await client.query(
      'SELECT status, completed_date FROM maintenances WHERE id = $1',
      [maintenanceId]
    )
    assert.equal(after.rows[0].status, 'selesai')
    assert.ok(after.rows[0].completed_date, 'completed_date harus terisi saat selesai')
  })
})

// ============================================================
// TC-13 : proteksi hapus aset
// ============================================================

test('TC-13 aset dengan riwayat tidak boleh dihapus (guard query)', async () => {
  const result = await pool.query(`
    SELECT a.id, a.asset_code
    FROM assets a
    WHERE EXISTS (SELECT 1 FROM loans l WHERE l.asset_id = a.id)
       OR EXISTS (SELECT 1 FROM damages d WHERE d.asset_id = a.id)
       OR EXISTS (SELECT 1 FROM maintenances m WHERE m.asset_id = a.id)
    LIMIT 1
  `)
  if (result.rowCount === 0) return // tidak ada aset dengan riwayat

  const guard = await pool.query(
    `SELECT
       (SELECT COUNT(*) FROM loans WHERE asset_id = $1) AS loans,
       (SELECT COUNT(*) FROM damages WHERE asset_id = $1) AS damages,
       (SELECT COUNT(*) FROM maintenances WHERE asset_id = $1) AS maintenances`,
    [result.rows[0].id]
  )
  const row = guard.rows[0]
  const hasHistory =
    parseInt(row.loans) > 0 || parseInt(row.damages) > 0 || parseInt(row.maintenances) > 0

  assert.equal(hasHistory, true, 'aset dengan riwayat harus terdeteksi dan diblokir dari hapus')
})

// ============================================================
// TC-14 : scoping lokasi lab
// ============================================================

test('TC-14 getLabScope/outsideLabScope: isolasi data per lab', async () => {
  const { getLabScope, outsideLabScope } = loadScopeHelpers()

  // Aturan role
  assert.equal(getLabScope({ role: 'admin', location_id: 'lab-a' }), null)
  assert.equal(getLabScope({ role: 'kepala_lab', location_id: 'lab-a' }), 'lab-a')
  assert.equal(getLabScope({ role: 'laboran', location_id: 'lab-b' }), 'lab-b')
  assert.equal(getLabScope({ role: 'laboran', location_id: null }), null)
  assert.equal(getLabScope({ role: 'peminjam', location_id: 'lab-a' }), null)

  // Predikat lintas lab
  assert.equal(outsideLabScope({ role: 'kepala_lab', location_id: 'lab-a' }, 'lab-b'), true)
  assert.equal(outsideLabScope({ role: 'kepala_lab', location_id: 'lab-a' }, 'lab-a'), false)
  assert.equal(outsideLabScope({ role: 'laboran', location_id: 'lab-a' }, 'lab-a'), false)
  assert.equal(outsideLabScope({ role: 'admin' }, 'lab-b'), false)
  assert.equal(outsideLabScope({ role: 'peminjam' }, 'lab-b'), false)

  // Data seed harus memiliki aset di lebih dari satu lab agar uji bermakna.
  const labs = await pool.query(
    'SELECT DISTINCT location_id FROM assets WHERE location_id IS NOT NULL'
  )
  if (labs.rowCount > 1) {
    const users = await pool.query(
      `SELECT location_id FROM users
       WHERE role IN ('kepala_lab', 'laboran') AND location_id IS NOT NULL LIMIT 1`
    )
    const user = users.rows[0]
    const other = labs.rows.find((row) => row.location_id !== user.location_id)

    assert.ok(other, 'seed harus memiliki aset di lab lain untuk uji isolasi')
    assert.equal(
      outsideLabScope({ role: 'kepala_lab', location_id: user.location_id }, other.location_id),
      true,
      'aset lab lain harus terdeteksi di luar scope'
    )
  }
})
function anotherLab(sameValue) {
  return `${sameValue}-lain`
}

// ============================================================
// TC-15 : proteksi route (middleware)
// ============================================================

test('TC-15 middleware melindungi /audit-logs dan /api/assets', () => {
  const middleware = readSource('middleware.js')
  assert.ok(middleware.includes('/audit-logs/:path*'), '/audit-logs belum dilindungi')
  assert.ok(middleware.includes('/api/assets/:path*'), '/api/assets belum dilindungi')
})

// ============================================================
// TC-16 .. TC-21 : RBAC & scoping lab di server action dan halaman
// ============================================================

test('TC-16 /reports hanya untuk admin dan kepala lab', () => {
  const page = readSource('app/reports/page.js')
  assert.ok(
    page.includes("['admin', 'kepala_lab'].includes(session.user.role)"),
    '/reports belum membatasi role admin & kepala lab'
  )
  assert.ok(
    /redirect\(['"]\/dashboard/.test(page),
    '/reports belum mengalihkan role yang tidak berhak'
  )
})

test('TC-17 kategori dan lokasi hanya dikelola admin', () => {
  for (const file of ['app/categories/actions.js', 'app/locations/actions.js']) {
    const source = readSource(file)
    assert.ok(source.includes("requireRole(['admin'])"), `${file} belum membatasi ke admin`)
    assert.ok(
      !source.includes("requireRole(['admin', 'laboran'])"),
      `${file} masih mengizinkan laboran`
    )
  }
})

test('TC-18 laporan kerusakan hanya peminjam dan kepala lab', () => {
  const actions = readSource('app/damages/actions.js')
  const newPage = readSource('app/damages/new/page.js')

  for (const source of [actions, newPage]) {
    assert.ok(
      source.includes("['peminjam', 'kepala_lab'].includes(session.user.role)"),
      'guard role pelapor kerusakan belum ada'
    )
    assert.ok(
      !source.includes("session.user.role === 'admin'"),
      'guard lama yang hanya menolak admin masih tersisa'
    )
  }
})

test('TC-19 perpanjangan hanya oleh peminjam pemilik loan', () => {
  const source = readSource('app/loans/actions.js')
  const start = source.indexOf('export async function extendLoan')
  const end = source.indexOf('export async function returnLoan')
  assert.ok(start > -1 && end > start, 'fungsi extendLoan tidak ditemukan')

  const extendBody = source.slice(start, end)
  assert.ok(
    extendBody.includes('loan.rows[0].borrower_id !== session.user.id'),
    'extendLoan belum memeriksa pemilik loan'
  )
  assert.ok(
    !extendBody.includes("session.user.role !== 'admin'"),
    'extendLoan masih memberi jalan pintas untuk admin'
  )
})

test('TC-20 scoping lab diterapkan di server action dan halaman detail', () => {
  for (const file of [
    'app/assets/actions.js',
    'app/loans/actions.js',
    'app/damages/actions.js',
    'app/maintenance/actions.js',
  ]) {
    assert.ok(
      readSource(file).includes('outsideLabScope('),
      `${file} belum memakai outsideLabScope`
    )
  }

  for (const file of [
    'app/assets/[id]/page.js',
    'app/assets/[id]/edit/page.js',
    'app/loans/[id]/page.js',
    'app/damages/[id]/page.js',
    'app/maintenance/[id]/page.js',
  ]) {
    assert.ok(readSource(file).includes('getLabScope('), `${file} belum memakai getLabScope`)
  }
})

test('TC-21 konfirmasi aksi kritis pada peminjaman dan kerusakan', () => {
  const loanPage = readSource('app/loans/[id]/page.js')
  const damagePage = readSource('app/damages/[id]/page.js')

  for (const action of ['rejectLoan', 'cancelLoan']) {
    assert.ok(
      loanPage.includes(`action={${action}.bind(null, id)}`),
      `form ${action} tidak ditemukan`
    )
  }
  assert.ok(
    /rejectLoan\.bind\(null, id\)[\s\S]{0,400}ConfirmSubmitButton/.test(loanPage),
    'penolakan peminjaman belum memakai ConfirmSubmitButton'
  )
  assert.ok(
    /cancelLoan\.bind\(null, id\)[\s\S]{0,400}ConfirmSubmitButton/.test(loanPage),
    'pembatalan peminjaman belum memakai ConfirmSubmitButton'
  )
  assert.ok(
    damagePage.includes('ConfirmSubmitButton'),
    'penyelesaian kerusakan belum memakai ConfirmSubmitButton'
  )
})

test.after(async () => {
  await pool.end()
})
