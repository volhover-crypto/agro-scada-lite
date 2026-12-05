import { render, screen } from '@testing-library/react'
import { QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router'
import { HttpResponse, http } from 'msw'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { queryClient } from '@/api/queryClient'
import { server } from '@/mocks/node'
import { applyScenario } from '@/mocks/scenarios'
import { setSessionToken } from '@/state/session'
import { AlarmsPage } from './AlarmsPage'
import { AuditPage } from './AuditPage'
import { RulesPage } from './RulesPage'
import { SchedulesPage } from './SchedulesPage'

/*
 * Ошибка загрузки списка не должна выглядеть как «пусто»:
 * на страницах тревог, журнала, правил и расписаний отказ сервера
 * даёт сообщение об ошибке с кнопкой «Повторить».
 */

beforeAll(async () => {
  server.listen({ onUnhandledFrame: 'error' })
  applyScenario('normal')
  const res = await fetch('/webhook/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ login: 'demo', password: 'demo' }),
  })
  setSessionToken(((await res.json()) as { token: string }).token, 'demo')
})

afterAll(() => {
  queryClient.clear()
  server.close()
})

const CASES: Array<[string, string, () => React.JSX.Element, string]> = [
  ['тревог', '/alarms', () => <AlarmsPage />, 'Тревог по фильтру нет'],
  ['журнала', '/audit?*', () => <AuditPage />, 'Записей по фильтру нет'],
  ['правил', '/rules', () => <RulesPage />, 'Правил нет — создайте первое'],
  ['расписаний', '/schedules', () => <SchedulesPage />, 'Расписаний нет'],
]

describe('ошибка загрузки списка на странице', () => {
  it.each(CASES)(
    '%s: отказ сервера → ошибка с «Повторить», не «пусто»',
    async (_, path, page, emptyText) => {
      server.use(
        http.get(`/webhook${path}`, () =>
          HttpResponse.json({ error: { code: 'VALIDATION', message: 'x' } }, { status: 500 }),
        ),
      )
      try {
        render(
          <QueryClientProvider client={queryClient}>
            <MemoryRouter>{page()}</MemoryRouter>
          </QueryClientProvider>,
        )
        // React Query делает 1 retry с задержкой 1 с — таймаут с запасом
        const box = await screen.findByTestId('list-error', {}, { timeout: 4000 })
        expect(box).toHaveTextContent('Не удалось загрузить')
        expect(box).toHaveTextContent('Повторить')
        expect(screen.queryByText(emptyText)).not.toBeInTheDocument()
      } finally {
        server.resetHandlers()
        // страницы делят кэш: ошибка расписаний из случая «правил» не должна мешать случаю «расписаний»
        queryClient.clear()
      }
    },
  )
})
