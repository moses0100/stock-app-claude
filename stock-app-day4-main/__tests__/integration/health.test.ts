import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mockDeep, mockReset, type DeepMockProxy } from 'jest-mock-extended'

import type { PrismaClient } from '@/src/generated/prisma/client'

vi.mock('@/lib/prisma', () => ({
  prisma: mockDeep<PrismaClient>()
}))

import { prisma } from '@/lib/prisma'
import { GET } from '@/app/api/health/route'

const mockPrisma = prisma as unknown as DeepMockProxy<PrismaClient>

describe('GET /api/health', () => {
  beforeEach(() => {
    mockReset(mockPrisma)
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('DB ตอบ SELECT 1 → 200 status ok', async () => {
    mockPrisma.$queryRaw.mockResolvedValue([{ '?column?': 1 }] as any)

    const res = await GET()
    const body = await res.json()

    expect(res.status).toBe(200)
    expect(body).toMatchObject({ status: 'ok', database: 'up' })
    expect(res.headers.get('Cache-Control')).toBe('no-store')
    expect(mockPrisma.$queryRaw).toHaveBeenCalledTimes(1)
  })

  it('DB error (เช่น ECONNREFUSED) → 503 และไม่ส่ง error detail ออกไป', async () => {
    mockPrisma.$queryRaw.mockRejectedValue(new Error('connect ECONNREFUSED db:5432 user=stockuser') as never)

    const res = await GET()
    const body = await res.json()

    expect(res.status).toBe(503)
    expect(body).toMatchObject({ status: 'error', database: 'down' })
    expect(JSON.stringify(body)).not.toContain('ECONNREFUSED')
    expect(JSON.stringify(body)).not.toContain('stockuser')
  })

  it('DB ค้างไม่ตอบ → 503 เมื่อเกิน timeout', async () => {
    vi.useFakeTimers()
    mockPrisma.$queryRaw.mockReturnValue(new Promise(() => {}) as any)

    const pending = GET()
    await vi.advanceTimersByTimeAsync(3000)
    const res = await pending

    expect(res.status).toBe(503)
    expect((await res.json()).database).toBe('down')
  })
})
