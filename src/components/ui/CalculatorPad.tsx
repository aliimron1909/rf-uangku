import { useMemo, useState } from 'react'
import { evaluate, formatCalcResult, prettyExpression, resultToRaw } from '../../lib/calc'
import { cn } from '../../lib/utils'
import { Button } from './Button'

interface CalculatorPadProps {
  initial?: string
  /** Bila diisi, tampil tombol "Pakai hasil" yang mengirim hasil (dibulatkan ke rupiah). */
  onUse?: (value: number) => void
  useLabel?: string
  onResult?: (expression: string, result: number) => void
}

const OPERATORS = ['+', '-', '*', '/']

export function CalculatorPad({ initial = '', onUse, useLabel = 'Pakai hasil', onResult }: CalculatorPadProps) {
  const [expression, setExpression] = useState(initial)
  const result = useMemo(() => evaluate(expression), [expression])
  const isPlain = /^-?[\d,]+$/.test(expression)

  function press(key: string) {
    setExpression((current) => {
      const last = current.slice(-1)
      if (OPERATORS.includes(key)) {
        if (current === '') return key === '-' ? '-' : ''
        if (OPERATORS.includes(last)) return current.slice(0, -1) + key
        if (last === '(') return key === '-' ? current + key : current
        return current + key
      }
      if (key === ',') {
        const currentNumber = current.split(/[+\-*/()%]/).pop() ?? ''
        if (currentNumber.includes(',')) return current
        return current + (currentNumber === '' ? '0,' : ',')
      }
      if (key === '()') {
        const open = (current.match(/\(/g) ?? []).length
        const close = (current.match(/\)/g) ?? []).length
        const canClose = open > close && /[\d)%]/.test(last)
        return current + (canClose ? ')' : '(')
      }
      if (key === '%') return /[\d)]/.test(last) ? current + '%' : current
      return current + key
    })
  }

  function equals() {
    if (result === null) return
    onResult?.(prettyExpression(expression), result)
    setExpression(resultToRaw(result))
  }

  const keys: { label: string; key: string; kind?: 'op' | 'fn' | 'eq' }[] = [
    { label: 'C', key: 'clear', kind: 'fn' },
    { label: '( )', key: '()', kind: 'fn' },
    { label: '%', key: '%', kind: 'fn' },
    { label: '÷', key: '/', kind: 'op' },
    { label: '7', key: '7' },
    { label: '8', key: '8' },
    { label: '9', key: '9' },
    { label: '×', key: '*', kind: 'op' },
    { label: '4', key: '4' },
    { label: '5', key: '5' },
    { label: '6', key: '6' },
    { label: '−', key: '-', kind: 'op' },
    { label: '1', key: '1' },
    { label: '2', key: '2' },
    { label: '3', key: '3' },
    { label: '+', key: '+', kind: 'op' },
    { label: '0', key: '0' },
    { label: '000', key: '000' },
    { label: ',', key: ',' },
    { label: '=', key: '=', kind: 'eq' },
  ]

  function onKey(key: string) {
    if (key === 'clear') setExpression('')
    else if (key === '=') equals()
    else press(key)
  }

  return (
    <div className="space-y-3">
      <div className="rounded-2xl bg-slate-100 p-3 text-right dark:bg-slate-900">
        <p className="min-h-6 break-all text-sm text-slate-500 dark:text-slate-400" aria-label="Ekspresi">
          {expression ? prettyExpression(expression) : ' '}
        </p>
        <p className="mt-1 break-all text-3xl font-extrabold tabular-nums text-slate-900 dark:text-slate-100" aria-live="polite">
          {result === null ? (isPlain ? prettyExpression(expression) : '…') : formatCalcResult(result)}
        </p>
      </div>
      <div className="grid grid-cols-4 gap-2">
        {keys.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => onKey(item.key)}
            className={cn(
              'h-14 rounded-2xl text-xl font-bold transition active:scale-95',
              item.kind === 'op' && 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300',
              item.kind === 'fn' && 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-200',
              item.kind === 'eq' && 'bg-emerald-600 text-white',
              !item.kind && 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-slate-100',
            )}
          >
            {item.label}
          </button>
        ))}
      </div>
      <div className="flex gap-2">
        <Button
          type="button"
          variant="secondary"
          className="flex-1"
          onClick={() => setExpression((current) => current.slice(0, -1))}
          disabled={expression === ''}
        >
          Hapus satu
        </Button>
        {onUse && (
          <Button
            type="button"
            className="flex-1"
            disabled={result === null || Math.round(result) <= 0}
            onClick={() => result !== null && onUse(Math.round(result))}
          >
            {useLabel}
          </Button>
        )}
      </div>
    </div>
  )
}
