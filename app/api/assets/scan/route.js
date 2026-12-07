import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import pool from '@/lib/db'

export async function GET(request) {
  const session = await getServerSession(authOptions)
  if (!session) {
    return NextResponse.json({ error: 'Silakan masuk terlebih dahulu' }, { status: 401 })
  }

  const { searchParams } = new URL(request.url)
  const token = searchParams.get('token')

  if (!token) {
    return NextResponse.json({ error: 'Token required' }, { status: 400 })
  }

  const result = await pool.query(
    `SELECT a.id, a.asset_code, a.name, a.condition, a.is_available,
            c.name AS category_name, l.name AS location_name
     FROM assets a
     LEFT JOIN categories c ON a.category_id = c.id
     LEFT JOIN locations l ON a.location_id = l.id
     WHERE a.qr_token = $1`,
    [token]
  )

  if (result.rows.length === 0) {
    return NextResponse.json({ error: 'Aset tidak ditemukan' }, { status: 404 })
  }

  return NextResponse.json(result.rows[0])
}
