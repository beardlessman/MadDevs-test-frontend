import { beforeEach, describe, expect, it } from 'vitest'
import type { Booking } from '../domain/booking'
import { ApiError } from './apiError'
import { BOOKINGS_STORAGE_KEY, BookingRepository } from './bookingRepository'
import { MockBookingsApi } from './mockBookingsApi'

const now = new Date(2026, 11, 21, 10, 15, 0)

function createMemoryStorage(initial: Record<string, string> = {}) {
  const data = { ...initial }

  return {
    getItem(key: string): string | null {
      return data[key] ?? null
    },
    setItem(key: string, value: string): void {
      data[key] = value
    },
  }
}

function createApi(options?: {
  storage?: ReturnType<typeof createMemoryStorage>
  random?: () => number
}) {
  const storage = options?.storage ?? createMemoryStorage()
  const repository = new BookingRepository(storage)

  return {
    storage,
    repository,
    api: new MockBookingsApi({
      repository,
      now: () => now,
      random: options?.random ?? (() => 1),
      delayMs: 0,
      createId: (() => {
        let nextId = 1
        return () => `booking-${nextId++}`
      })(),
    }),
  }
}

async function expectApiError(
  promise: Promise<unknown>,
  status: number,
  code?: string,
) {
  try {
    await promise
    throw new Error('Expected ApiError')
  } catch (error) {
    expect(error).toBeInstanceOf(ApiError)
    if (error instanceof ApiError) {
      expect(error.status).toBe(status)
      if (code) {
        expect(error.code).toBe(code)
      }
    }
  }
}

describe('MockBookingsApi', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('returns an empty list for a day without bookings', async () => {
    const { api } = createApi()

    await expect(api.listByDate('2026-12-22')).resolves.toEqual([])
  })

  it('creates a booking and returns it for the selected date', async () => {
    const { api } = createApi()

    const created = await api.create({
      date: '2026-12-22',
      start: '11:00',
      end: '12:00',
      title: '  Синк  ',
    })

    expect(created).toEqual({
      id: 'booking-1',
      date: '2026-12-22',
      start: '11:00',
      end: '12:00',
      title: 'Синк',
    })
    await expect(api.listByDate('2026-12-22')).resolves.toEqual([created])
    await expect(api.listByDate('2026-12-23')).resolves.toEqual([])
  })

  it('assigns an id when crypto.randomUUID is unavailable', async () => {
    const original = crypto.randomUUID
    Object.defineProperty(crypto, 'randomUUID', {
      configurable: true,
      value: undefined,
    })

    try {
      const api = new MockBookingsApi({
        repository: new BookingRepository(createMemoryStorage()),
        now: () => now,
        random: () => 1,
        delayMs: 0,
      })

      const created = await api.create({
        date: '2026-12-22',
        start: '11:00',
        end: '12:00',
        title: 'Синк',
      })

      expect(created.id).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
      )
    } finally {
      Object.defineProperty(crypto, 'randomUUID', {
        configurable: true,
        value: original,
      })
    }
  })

  it('updates and deletes an existing booking', async () => {
    const { api } = createApi()
    const created = await api.create({
      date: '2026-12-22',
      start: '11:00',
      end: '12:00',
      title: 'Синк',
    })

    const updated = await api.update(created.id, {
      start: '13:00',
      end: '14:00',
      title: 'Ретро',
    })

    expect(updated).toEqual({
      ...created,
      start: '13:00',
      end: '14:00',
      title: 'Ретро',
    })

    await api.delete(created.id)
    await expect(api.listByDate('2026-12-22')).resolves.toEqual([])
  })

  it('returns 400 when server validation fails', async () => {
    const { api } = createApi()

    await expectApiError(
      api.create({
        date: '2026-12-22',
        start: '11:00',
        end: '11:15',
        title: 'Синк',
      }),
      400,
      'DURATION_TOO_SHORT',
    )
  })

  it('returns 409 for a real overlap and allows touching bounds', async () => {
    const { api } = createApi()
    await api.create({
      date: '2026-12-22',
      start: '11:00',
      end: '12:00',
      title: 'Синк',
    })

    await expectApiError(
      api.create({
        date: '2026-12-22',
        start: '11:30',
        end: '12:30',
        title: 'Другая',
      }),
      409,
      'OVERLAP',
    )

    await expect(
      api.create({
        date: '2026-12-22',
        start: '12:00',
        end: '13:00',
        title: 'Соседняя',
      }),
    ).resolves.toMatchObject({ start: '12:00', end: '13:00' })
  })

  it('does not treat an edited booking as overlapping itself', async () => {
    const { api } = createApi()
    const created = await api.create({
      date: '2026-12-22',
      start: '11:00',
      end: '12:00',
      title: 'Синк',
    })

    await expect(
      api.update(created.id, { title: 'Синк 2' }),
    ).resolves.toMatchObject({ title: 'Синк 2' })
  })

  it('returns 404 when updating or deleting a missing booking', async () => {
    const { api } = createApi()

    await expectApiError(api.update('missing', { title: 'Синк' }), 404, 'NOT_FOUND')
    await expectApiError(api.delete('missing'), 404, 'NOT_FOUND')
  })

  it('returns random 409 for any request when random is below 0.1', async () => {
    const { api } = createApi({ random: () => 0.05 })

    await expectApiError(api.listByDate('2026-12-22'), 409, 'RANDOM_CONFLICT')
    await expectApiError(
      api.create({
        date: '2026-12-22',
        start: '11:00',
        end: '12:00',
        title: 'Синк',
      }),
      409,
      'RANDOM_CONFLICT',
    )
  })

  it('does not return random 409 when random is at least 0.1', async () => {
    const { api } = createApi({ random: () => 0.1 })

    await expect(api.listByDate('2026-12-22')).resolves.toEqual([])
  })

  it('uses a load error message when listing a day fails with random 409', async () => {
    const { api } = createApi({ random: () => 0.05 })

    await expect(api.listByDate('2026-12-22')).rejects.toMatchObject({
      status: 409,
      code: 'RANDOM_CONFLICT',
      message: 'Не удалось загрузить брони.\nПопробуйте ещё раз.',
    })
  })

  it('does not persist a mutation after a random 409', async () => {
    const storage = createMemoryStorage()
    const flaky = createApi({ storage, random: () => 0.05 })

    await expectApiError(
      flaky.api.create({
        date: '2026-12-22',
        start: '11:00',
        end: '12:00',
        title: 'Синк',
      }),
      409,
      'RANDOM_CONFLICT',
    )

    const stable = createApi({ storage, random: () => 1 })
    await expect(stable.api.listByDate('2026-12-22')).resolves.toEqual([])
  })

  it('keeps bookings created in another tab that shares the same storage', async () => {
    const storage = createMemoryStorage()
    const firstTab = createApi({ storage })
    const secondTab = createApi({ storage })

    await firstTab.api.create({
      date: '2026-12-22',
      start: '10:00',
      end: '11:00',
      title: 'Первая',
    })
    await secondTab.api.create({
      date: '2026-12-22',
      start: '12:00',
      end: '13:00',
      title: 'Вторая',
    })

    const reloaded = createApi({ storage })
    await expect(reloaded.api.listByDate('2026-12-22')).resolves.toMatchObject([
      { title: 'Первая' },
      { title: 'Вторая' },
    ])
  })

  it('restores bookings from storage after a reload', async () => {
    const storage = createMemoryStorage()
    const first = createApi({ storage })
    const created = await first.api.create({
      date: '2026-12-22',
      start: '11:00',
      end: '12:00',
      title: 'Синк',
    })

    const restored = createApi({ storage })
    await expect(restored.api.listByDate('2026-12-22')).resolves.toEqual([
      created,
    ])
    expect(storage.getItem(BOOKINGS_STORAGE_KEY)).toContain(created.id)
  })
})

describe('BookingRepository', () => {
  it('starts empty when storage has no data', () => {
    const repository = new BookingRepository(createMemoryStorage())

    expect(repository.getAll()).toEqual([])
  })

  it('ignores corrupted storage and starts empty', () => {
    const repository = new BookingRepository(
      createMemoryStorage({ [BOOKINGS_STORAGE_KEY]: '{broken' }),
    )

    expect(repository.getAll()).toEqual([])
  })

  it('writes the current list back to storage', () => {
    const storage = createMemoryStorage()
    const repository = new BookingRepository(storage)
    const booking: Booking = {
      id: 'booking-1',
      date: '2026-12-22',
      start: '11:00',
      end: '12:00',
      title: 'Синк',
    }

    repository.saveAll([booking])

    expect(JSON.parse(storage.getItem(BOOKINGS_STORAGE_KEY) ?? '[]')).toEqual([
      booking,
    ])
  })
})
