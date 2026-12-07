const smallNumbers = [
  "",
  "Satu",
  "Dua",
  "Tiga",
  "Empat",
  "Lima",
  "Enam",
  "Tujuh",
  "Delapan",
  "Sembilan",
  "Sepuluh",
  "Sebelas",
]

export function indonesianNumberWords(value: number): string {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new RangeError("Amount must be a non-negative safe integer")
  }
  if (value < 12) return smallNumbers[value] || "Nol"
  if (value < 20) return `${indonesianNumberWords(value - 10)} Belas`
  if (value < 100) {
    return `${indonesianNumberWords(Math.floor(value / 10))} Puluh${value % 10 ? ` ${indonesianNumberWords(value % 10)}` : ""}`
  }
  if (value < 200)
    return `Seratus${value % 100 ? ` ${indonesianNumberWords(value % 100)}` : ""}`
  if (value < 1_000) {
    return `${indonesianNumberWords(Math.floor(value / 100))} Ratus${value % 100 ? ` ${indonesianNumberWords(value % 100)}` : ""}`
  }
  if (value < 2_000)
    return `Seribu${value % 1_000 ? ` ${indonesianNumberWords(value % 1_000)}` : ""}`
  for (const [unit, name] of [
    [1_000_000_000_000, "Triliun"],
    [1_000_000_000, "Miliar"],
    [1_000_000, "Juta"],
    [1_000, "Ribu"],
  ] as const) {
    if (value >= unit) {
      const quotient = Math.floor(value / unit)
      const remainder = value % unit
      return `${indonesianNumberWords(quotient)} ${name}${remainder ? ` ${indonesianNumberWords(remainder)}` : ""}`
    }
  }
  return ""
}
