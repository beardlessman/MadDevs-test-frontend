import { ApiError } from './apiError'
import type { BookingsApi } from './bookingsApi'
import type { Booking, CreateBookingInput, UpdateBookingInput } from './types'

type ErrorBody = {
  code?: string
  message?: string
}

async function readError(response: Response): Promise<ApiError> {
  let body: ErrorBody = {}

  try {
    body = (await response.json()) as ErrorBody
  } catch {
    body = {}
  }

  return new ApiError(
    response.status,
    body.code ?? 'HTTP_ERROR',
    body.message ?? 'Не удалось выполнить запрос',
  )
}

export class HttpBookingsApi implements BookingsApi {
  private readonly baseUrl: string

  constructor(baseUrl = '/api') {
    this.baseUrl = baseUrl
  }

  async listByDate(date: string): Promise<Booking[]> {
    const response = await fetch(
      `${this.baseUrl}/bookings?date=${encodeURIComponent(date)}`,
    )
    return this.readJson<Booking[]>(response)
  }

  async create(input: CreateBookingInput): Promise<Booking> {
    const response = await fetch(`${this.baseUrl}/bookings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    })
    return this.readJson<Booking>(response)
  }

  async update(id: string, input: UpdateBookingInput): Promise<Booking> {
    const response = await fetch(
      `${this.baseUrl}/bookings/${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      },
    )
    return this.readJson<Booking>(response)
  }

  async delete(id: string): Promise<void> {
    const response = await fetch(
      `${this.baseUrl}/bookings/${encodeURIComponent(id)}`,
      { method: 'DELETE' },
    )

    if (!response.ok) {
      throw await readError(response)
    }
  }

  private async readJson<T>(response: Response): Promise<T> {
    if (!response.ok) {
      throw await readError(response)
    }

    return (await response.json()) as T
  }
}
