import assert from 'node:assert/strict'
import { test } from 'node:test'
import { CRIB, CRIB_CIPHERTEXT, createEnigma, cribClashes, encipher } from '../app/utils/enigma.ts'

test('AAAAA gives BDZGO', () => {
  assert.equal(encipher('AAAAA'), 'BDZGO')
})

test('enciphering twice gives the original', () => {
  const text = 'WETTERBERICHTNORDSEE'
  assert.equal(encipher(encipher(text, 'QEV'), 'QEV'), text)
})

test('a letter never becomes itself', () => {
  assert.equal(encipher('A'.repeat(500)).includes('A'), false)
})

test('rotors step with the double step', () => {
  const machine = createEnigma('ADU')
  const seen = ['A', 'A', 'A'].map(() => {
    machine.press('A')
    return machine.positions()
  })
  assert.deepEqual(seen, ['ADV', 'AEW', 'BFX'])
})

test('crib: the true position has no clash, 4 to 9 positions are ruled out', () => {
  assert.equal(cribClashes(CRIB_CIPHERTEXT, CRIB, 5).length, 0)
  let ruledOut = 0
  for (let position = 0; position <= CRIB_CIPHERTEXT.length - CRIB.length; position++) {
    if (cribClashes(CRIB_CIPHERTEXT, CRIB, position).length > 0) ruledOut++
  }
  assert.ok(ruledOut >= 4 && ruledOut <= 9, `ruled out ${ruledOut}`)
})
