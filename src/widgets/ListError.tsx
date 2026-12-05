import { ru } from '@/i18n/ru'
import s from './widgets.module.css'

/*
 * Ошибка загрузки списка на странице: сообщение + [Повторить].
 * Отдельно от «записей нет»: отказ сервера не должен выглядеть как пустой список.
 */

export function ListError({ onRetry }: { onRetry: () => void }) {
  return (
    <div className={s.stateBox} data-testid="list-error" role="alert">
      <span>{ru.widgets.loadError}</span>
      <button type="button" className={s.retryBtn} onClick={onRetry}>
        {ru.widgets.retry}
      </button>
    </div>
  )
}
