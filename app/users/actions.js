'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { hash } from 'bcryptjs'
import pool from '@/lib/db'
import { requireRole, formToObject, flash, errorMessage } from '@/lib/action-utils'
import { userCreateSchema, userUpdateSchema } from '@/lib/validation'
import { auditLog } from '@/lib/audit'

async function otherActiveAdminsCount(excludeId) {
  const result = await pool.query(
    `SELECT COUNT(*) FROM users WHERE role = 'admin' AND is_active = TRUE AND id <> $1`,
    [excludeId]
  )
  return parseInt(result.rows[0].count)
}

export async function createUser(formData) {
  const session = await requireRole(['admin'])

  const parsed = userCreateSchema.safeParse(formToObject(formData))
  if (!parsed.success) {
    redirect(flash('/users', 'error', errorMessage(parsed.error)))
  }

  const data = parsed.data
  let error = null
  let userId = null

  try {
    const passwordHash = await hash(data.password, 10)
    const result = await pool.query(
      'INSERT INTO users (name, email, password_hash, role, phone, location_id) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id',
      [data.name, data.email, passwordHash, data.role, data.phone ?? null, data.location_id ?? null]
    )
    userId = result.rows[0].id
  } catch (err) {
    error = errorMessage(err)
  }

  if (error) redirect(flash('/users', 'error', error))

  await auditLog({
    userId: session.user.id,
    action: 'user',
    entity: 'user',
    entityId: userId,
    newValues: {
      name: data.name,
      email: data.email,
      role: data.role,
      location_id: data.location_id ?? null,
    },
  })

  revalidatePath('/users')
  redirect(flash('/users', 'success', 'User berhasil ditambahkan.'))
}

export async function updateUser(id, formData) {
  const session = await requireRole(['admin'])

  const parsed = userUpdateSchema.safeParse(formToObject(formData))
  if (!parsed.success) {
    redirect(flash(`/users/${id}/edit`, 'error', errorMessage(parsed.error)))
  }

  const data = parsed.data
  let error = null
  let oldValues = null

  try {
    const target = await pool.query('SELECT * FROM users WHERE id = $1', [id])
    oldValues = target.rows[0]
      ? {
          name: target.rows[0].name,
          role: target.rows[0].role,
          location_id: target.rows[0].location_id,
        }
      : null

    if (!target.rows[0]) {
      error = 'User tidak ditemukan.'
    } else if (
      target.rows[0].role === 'admin' &&
      target.rows[0].is_active &&
      data.role !== 'admin' &&
      (await otherActiveAdminsCount(id)) === 0
    ) {
      error = 'Tidak dapat mengubah role admin terakhir yang aktif.'
    } else if (id === session.user.id && data.role !== 'admin') {
      error = 'Anda tidak dapat menurunkan role akun sendiri.'
    } else if (data.password) {
      const passwordHash = await hash(data.password, 10)
      await pool.query(
        'UPDATE users SET name = $1, role = $2, phone = $3, location_id = $4, password_hash = $5, updated_at = NOW() WHERE id = $6',
        [data.name, data.role, data.phone ?? null, data.location_id ?? null, passwordHash, id]
      )
    } else {
      await pool.query(
        'UPDATE users SET name = $1, role = $2, phone = $3, location_id = $4, updated_at = NOW() WHERE id = $5',
        [data.name, data.role, data.phone ?? null, data.location_id ?? null, id]
      )
    }
  } catch (err) {
    error = errorMessage(err)
  }

  if (error) redirect(flash(`/users/${id}/edit`, 'error', error))

  await auditLog({
    userId: session.user.id,
    action: 'update',
    entity: 'user',
    entityId: id,
    oldValues,
    newValues: {
      name: data.name,
      role: data.role,
      location_id: data.location_id ?? null,
    },
  })

  revalidatePath('/users')
  redirect(flash('/users', 'success', 'Data user berhasil diperbarui.'))
}

export async function setUserActive(id, active) {
  const session = await requireRole(['admin'])

  if (!active && id === session.user.id) {
    redirect(flash('/users', 'error', 'Anda tidak dapat menonaktifkan akun sendiri.'))
  }

  let error = null
  try {
    const target = await pool.query('SELECT * FROM users WHERE id = $1', [id])

    if (!target.rows[0]) {
      error = 'User tidak ditemukan.'
    } else if (
      !active &&
      target.rows[0].role === 'admin' &&
      target.rows[0].is_active &&
      (await otherActiveAdminsCount(id)) === 0
    ) {
      error = 'Tidak dapat menonaktifkan admin terakhir yang aktif.'
    } else {
      await pool.query('UPDATE users SET is_active = $1, updated_at = NOW() WHERE id = $2', [
        active,
        id,
      ])
    }
  } catch (err) {
    error = errorMessage(err)
  }

  if (error) redirect(flash('/users', 'error', error))

  await auditLog({
    userId: session.user.id,
    action: active ? 'user_activate' : 'user_deactivate',
    entity: 'user',
    entityId: id,
    oldValues: { is_active: !active },
    newValues: { is_active: active },
  })

  revalidatePath('/users')
  redirect(
    flash('/users', 'success', active ? 'User diaktifkan kembali.' : 'User dinonaktifkan.')
  )
}
