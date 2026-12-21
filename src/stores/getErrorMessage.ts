import { ApiError } from '../api/apiError'

export function getErrorMessage(error: unknown): string {
  if (error instanceof ApiError || error instanceof Error) {
    return error.message
  }

  return 'Не удалось выполнить запрос'
}
