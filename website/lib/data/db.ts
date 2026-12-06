import 'server-only'
import mysql from 'mysql2/promise'
import type { Pool } from 'mysql2/promise'
import type { DatabaseStatus } from './management-types'

let pool: Pool | undefined

export function getDb(): Pool {
  if (!pool) {
    pool = mysql.createPool({
      host: process.env.DB_HOST,
      port: Number(process.env.DB_PORT || 3306),
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
    })
  }

  return pool
}

export function getDatabaseStatus(): DatabaseStatus {
  return {
    connected: true,
    message: 'Connected to the Beyond the Vanity MySQL database.',
  }
}