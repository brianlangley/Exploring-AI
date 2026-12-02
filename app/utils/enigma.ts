// A working Enigma I: rotors I, II, III (left to right), reflector B, ring settings AAA, no plugboard.
// Pure and import free, so it also runs under plain `node --test`.

const A = 65
const ROTORS = [
  { wiring: 'EKMFLGDQVZNTOWYHXUSPAIBRCJ', notch: 'Q' },
  { wiring: 'AJDKSIRUXBLHWTMCQGZNPYFVOE', notch: 'E' },
  { wiring: 'BDFHJLCPRTXVZNYEIWGAKMUSQO', notch: 'V' },
]
const REFLECTOR_B = 'YRUHQSLDPXNGOKMIEBFZCWVJAT'
const inverse = (wiring: string) => {
  const result: number[] = []
  for (let i = 0; i < 26; i++) result[wiring.charCodeAt(i) - A] = i
  return result
}
const FORWARD = ROTORS.map(rotor => Array.from(rotor.wiring, letter => letter.charCodeAt(0) - A))
const BACKWARD = ROTORS.map(rotor => inverse(rotor.wiring))
const REFLECT = Array.from(REFLECTOR_B, letter => letter.charCodeAt(0) - A)
const NOTCH = ROTORS.map(rotor => rotor.notch.charCodeAt(0) - A)

export function createEnigma(start = 'AAA') {
  const offsets = Array.from(start.toUpperCase().padEnd(3, 'A').slice(0, 3), letter => Math.max(0, letter.charCodeAt(0) - A) % 26)

  // Signal through one rotor: shift in by the rotor offset, wire, shift back out.
  const pass = (wiring: number[], rotor: number, value: number) =>
    (wiring[(value + offsets[rotor]!) % 26]! - offsets[rotor]! + 26) % 26

  function press(letter: string) {
    const input = letter.toUpperCase().charCodeAt(0) - A
    if (!(input >= 0 && input < 26)) return letter
    // Step before coding. The middle rotor also steps the left one and itself when it sits on its notch (double step).
    if (offsets[1] === NOTCH[1]) {
      offsets[0] = (offsets[0]! + 1) % 26
      offsets[1] = (offsets[1]! + 1) % 26
    }
    else if (offsets[2] === NOTCH[2]) {
      offsets[1] = (offsets[1]! + 1) % 26
    }
    offsets[2] = (offsets[2]! + 1) % 26

    let value = input
    for (const rotor of [2, 1, 0]) value = pass(FORWARD[rotor]!, rotor, value)
    value = REFLECT[value]!
    for (const rotor of [0, 1, 2]) value = pass(BACKWARD[rotor]!, rotor, value)
    return String.fromCharCode(A + value)
  }

  return {
    press,
    positions: () => offsets.map(offset => String.fromCharCode(A + offset)).join(''),
  }
}

export function encipher(text: string, start = 'AAA') {
  const machine = createEnigma(start)
  return Array.from(text, letter => machine.press(letter)).join('')
}

export const CRIB = 'WETTERBERICHT'
// The cleartext is HEUTEWETTERBERICHTNORDSEE, so the true crib position is 5.
// Start position chosen so that 7 of the 13 positions clash: enough to see the trick work, still some left to think about.
export const CRIB_START = 'AAK'
export const CRIB_CIPHERTEXT = encipher('HEUTEWETTERBERICHTNORDSEE', CRIB_START)

// Indexes in the crib where crib and ciphertext have the same letter: Enigma never codes a letter as itself.
export function cribClashes(ciphertext: string, crib: string, position: number) {
  const clashes: number[] = []
  for (let i = 0; i < crib.length; i++) {
    if (ciphertext[position + i] === crib[i]) clashes.push(i)
  }
  return clashes
}
