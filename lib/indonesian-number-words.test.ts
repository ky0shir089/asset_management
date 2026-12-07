import assert from "node:assert/strict"
import { test } from "node:test"
import { indonesianNumberWords } from "./indonesian-number-words.ts"

test("formats Indonesian rupiah words", () => {
  assert.equal(indonesianNumberWords(0), "Nol")
  assert.equal(indonesianNumberWords(11), "Sebelas")
  assert.equal(indonesianNumberWords(18), "Delapan Belas")
  assert.equal(indonesianNumberWords(105), "Seratus Lima")
  assert.equal(indonesianNumberWords(1_000), "Seribu")
  assert.equal(indonesianNumberWords(900_000), "Sembilan Ratus Ribu")
  assert.equal(
    indonesianNumberWords(1_234_567),
    "Satu Juta Dua Ratus Tiga Puluh Empat Ribu Lima Ratus Enam Puluh Tujuh"
  )
  assert.throws(() => indonesianNumberWords(-1), RangeError)
})
