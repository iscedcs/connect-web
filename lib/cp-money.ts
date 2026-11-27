/**
 * Invoice arithmetic in exact integers, matching the server: four decimal
 * places, rounded half-up. Money never goes through floating point here; the
 * server's totals are still the ones that are stored.
 *
 * Amounts are held as BigInt ten-thousandths ("units"): 12.5 -> 125000.
 */
const SCALE = BigInt(10000)
const ZERO = BigInt(0)
const HUNDRED = BigInt(100)

/** Half-up integer division for non-negative values. */
const roundDiv = (n: bigint, d: bigint) => (n + d / BigInt(2)) / d

/** A plain non-negative decimal with at most `places` decimals, or null. */
export function parseDecimal(value: string, places = 4): bigint | null {
  const match = /^(\d*)(?:\.(\d*))?$/.exec(value.trim())
  if (!match) return null
  const [, whole, fraction = ''] = match
  if ((!whole && !fraction) || fraction.length > places) return null
  return BigInt(whole || '0') * SCALE + BigInt(fraction.padEnd(4, '0'))
}

export function toDecimalString(units: bigint): string {
  const negative = units < ZERO
  const abs = negative ? -units : units
  const fraction = (abs % SCALE).toString().padStart(4, '0').replace(/0+$/, '')
  return `${negative ? '-' : ''}${abs / SCALE}${fraction ? `.${fraction}` : ''}`
}

export interface LineInput {
  description: string
  quantity: string
  unitPrice: string
}

export interface Totals {
  lines: Array<bigint | null>
  subtotal: bigint
  tax: bigint
  discount: bigint
  total: bigint
  /** Why the invoice can't be saved yet, or null. */
  error: string | null
}

/** `taxRate` is a percentage string, or null for no tax. */
export function computeTotals(
  items: LineInput[],
  taxRate: string | null,
  discountInput: string,
): Totals {
  let error: string | null = null
  const fail = (message: string) => {
    error ??= message
  }

  const lines = items.map((item, index) => {
    const label = `Line ${index + 1}`
    const quantity = parseDecimal(item.quantity, 2)
    const unitPrice = parseDecimal(item.unitPrice, 4)
    if (!item.description.trim()) fail(`${label}: add a description`)
    if (quantity === null || quantity === ZERO) {
      fail(`${label}: quantity must be above 0 (up to 2 decimals)`)
    }
    if (unitPrice === null) fail(`${label}: enter a price of 0 or more`)
    if (quantity === null || unitPrice === null) return null
    return roundDiv(quantity * unitPrice, SCALE)
  })
  const subtotal = lines.reduce<bigint>((sum, line) => sum + (line ?? ZERO), ZERO)

  let tax = ZERO
  if (taxRate !== null) {
    const rate = parseDecimal(taxRate, 2)
    if (rate === null || rate > HUNDRED * SCALE) fail('VAT must be between 0 and 100%')
    else tax = roundDiv(subtotal * rate, SCALE * HUNDRED)
  }

  let discount = ZERO
  if (discountInput.trim()) {
    const parsed = parseDecimal(discountInput, 4)
    if (parsed === null) fail('Discount must be 0 or more')
    else discount = parsed
  }
  if (discount > subtotal + tax) fail('Discount is more than the invoice total')

  return { lines, subtotal, tax, discount, total: subtotal + tax - discount, error }
}

/** The percentage (2 d.p.) that best explains a stored tax amount, for editing. */
export function deriveTaxRate(tax: bigint, subtotal: bigint): string {
  if (subtotal === ZERO) return '0'
  const hundredthsOfPercent = roundDiv(tax * HUNDRED * HUNDRED, subtotal)
  return toDecimalString((hundredthsOfPercent * SCALE) / HUNDRED)
}

/** Display only. */
export function formatMoney(value: string | number | null | undefined, currency: string): string {
  const amount = Number(value ?? 0)
  try {
    return new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency,
      maximumFractionDigits: 4,
    }).format(amount)
  } catch {
    return `${currency} ${amount.toLocaleString()}`
  }
}
