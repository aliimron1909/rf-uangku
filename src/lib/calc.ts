/** Kalkulator sederhana tanpa eval: + − × ÷, kurung, dan persen. Angka memakai koma sebagai desimal. */

type Token =
  | { kind: 'num'; value: number }
  | { kind: 'op'; value: '+' | '-' | '*' | '/' }
  | { kind: 'paren'; value: '(' | ')' }
  | { kind: 'pct' }

function parseNumber(text: string): number | null {
  // 1.500.000 atau 1.500,5 = pemisah ribuan titik; selain itu koma/titik tunggal = desimal.
  const clean = /^\d{1,3}(\.\d{3})+(,\d+)?$/.test(text) ? text.replace(/\./g, '').replace(',', '.') : text.replace(',', '.')
  const value = Number(clean)
  return Number.isFinite(value) ? value : null
}

function tokenize(input: string): Token[] | null {
  const tokens: Token[] = []
  let index = 0
  while (index < input.length) {
    const char = input[index]
    if (char === ' ') {
      index += 1
    } else if (/[\d.,]/.test(char)) {
      let end = index
      while (end < input.length && /[\d.,]/.test(input[end])) end += 1
      const value = parseNumber(input.slice(index, end))
      if (value === null) return null
      tokens.push({ kind: 'num', value })
      index = end
    } else if (char === '+') {
      tokens.push({ kind: 'op', value: '+' })
      index += 1
    } else if (char === '-' || char === '−' || char === '–') {
      tokens.push({ kind: 'op', value: '-' })
      index += 1
    } else if (char === '*' || char === '×' || char === 'x' || char === 'X') {
      tokens.push({ kind: 'op', value: '*' })
      index += 1
    } else if (char === '/' || char === '÷') {
      tokens.push({ kind: 'op', value: '/' })
      index += 1
    } else if (char === '(' || char === ')') {
      tokens.push({ kind: 'paren', value: char })
      index += 1
    } else if (char === '%') {
      tokens.push({ kind: 'pct' })
      index += 1
    } else {
      return null
    }
  }
  return tokens
}

interface Operand {
  value: number
  /** true bila operand hanya berupa "N%" tunggal (dipakai untuk a + N% dan a − N%). */
  pct: boolean
}

class Parser {
  private position = 0
  constructor(private readonly tokens: Token[]) {}

  parse(): number | null {
    const result = this.expr()
    if (result === null || this.position !== this.tokens.length) return null
    return result
  }

  private peek(): Token | undefined {
    return this.tokens[this.position]
  }

  private expr(): number | null {
    const first = this.term()
    if (first === null) return null
    let left = first.value
    for (;;) {
      const token = this.peek()
      if (!token || token.kind !== 'op' || (token.value !== '+' && token.value !== '-')) return left
      this.position += 1
      const right = this.term()
      if (right === null) return null
      // 100.000 + 10% = 100.000 + 10% dari 100.000
      const amount = right.pct ? left * right.value : right.value
      left = token.value === '+' ? left + amount : left - amount
    }
  }

  private term(): Operand | null {
    const first = this.factor()
    if (first === null) return null
    let value = first.value
    let single = first.pct
    for (;;) {
      const token = this.peek()
      if (!token || token.kind !== 'op' || (token.value !== '*' && token.value !== '/')) return { value, pct: single }
      this.position += 1
      const right = this.factor()
      if (right === null) return null
      if (token.value === '/' && right.value === 0) return null
      value = token.value === '*' ? value * right.value : value / right.value
      single = false
    }
  }

  private factor(): Operand | null {
    const token = this.peek()
    if (!token) return null
    if (token.kind === 'op' && token.value === '-') {
      this.position += 1
      const inner = this.factor()
      return inner === null ? null : { value: -inner.value, pct: inner.pct }
    }
    let value: number
    if (token.kind === 'num') {
      this.position += 1
      value = token.value
    } else if (token.kind === 'paren' && token.value === '(') {
      this.position += 1
      const inner = this.expr()
      const close = this.peek()
      if (inner === null || !close || close.kind !== 'paren' || close.value !== ')') return null
      this.position += 1
      value = inner
    } else {
      return null
    }
    if (this.peek()?.kind === 'pct') {
      this.position += 1
      return { value: value / 100, pct: true }
    }
    return { value, pct: false }
  }
}

/** Hitung ekspresi; null bila belum lengkap, salah, atau membagi nol. */
export function evaluate(input: string): number | null {
  const tokens = tokenize(input)
  if (!tokens || tokens.length === 0) return null
  const result = new Parser(tokens).parse()
  if (result === null || !Number.isFinite(result)) return null
  return Math.round(result * 1e8) / 1e8
}

/** Angka hasil sebagai teks mentah untuk dimasukkan kembali ke ekspresi (koma desimal, tanpa pemisah ribuan). */
export function resultToRaw(value: number): string {
  return String(Math.round(value * 1e8) / 1e8).replace('.', ',')
}

/** Tampilan ekspresi: pemisah ribuan pada angka dan simbol × ÷ −. */
export function prettyExpression(raw: string): string {
  return raw
    .replace(/\d+/g, (digits, offset: number, whole: string) => {
      // Bagian desimal (setelah koma) tidak diberi pemisah ribuan.
      if (offset > 0 && whole[offset - 1] === ',') return digits
      return digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.')
    })
    .replace(/\*/g, '×')
    .replace(/\//g, '÷')
    .replace(/-/g, '−')
}

export function formatCalcResult(value: number): string {
  return new Intl.NumberFormat('id-ID', { maximumFractionDigits: 8 }).format(value)
}
