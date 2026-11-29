import { describe, expect, it } from 'vitest'
import { parseGitLog, parseTagVerification as parseVerification } from '../src/git.ts'

const HASH = 'a'.repeat(40)
const PARENT = 'b'.repeat(40)
const record = (withBody: boolean): string => [
  HASH, PARENT, 'Ada', 'ada@example.invalid', '2024-01-01T00:00:00Z', '2024-01-01T00:00:00Z',
  'subject', 'HEAD -> refs/heads/main', ...(withBody ? ['body has Needle'] : []),
].join('\u0000') + '\u0000'

describe('fixed Git log wire format', () => {
  it('parses the unique normal format without a body and the search format with one', () => {
    const normal = parseGitLog(record(false), false)
    expect(normal).toHaveLength(1)
    expect(normal[0]).toMatchObject({ hash: HASH, parents: [PARENT], isHead: true, subject: 'subject' })
    expect(normal[0]).not.toHaveProperty('body')
    expect(parseGitLog(record(true), true)[0]?.body).toBe('body has Needle')
  })

  it('rejects a body-bearing record in the normal format instead of guessing', () => {
    expect(() => parseGitLog(record(true), false)).toThrow('记录格式')
  })
})

describe('tag signature trust parsing', () => {
  const line = (value: string) => `[GNUPG:] ${value}\n`
  const parseTagVerification = (output: string) => parseVerification(output, true)
  it('does not call an untrusted good signature valid', () => {
    expect(parseTagVerification(line('GOODSIG ABCDE Ada') + line(`VALIDSIG ${HASH}`)).status).toBe('U')
    expect(parseTagVerification(line('GOODSIG ABCDE Ada') + line(`VALIDSIG ${HASH}`) + line('TRUST_UNDEFINED 0')).status).toBe('U')
    expect(parseTagVerification(line('GOODSIG ABCDE Ada') + line(`VALIDSIG ${HASH}`) + line('TRUST_FULLY 0')).status).toBe('G')
    expect(parseTagVerification(line('GOODSIG ABCDE Ada') + line(`VALIDSIG ${HASH}`) + line('TRUST_ULTIMATE 0')).status).toBe('G')
  })

  it('keeps expired, revoked, bad and unverifiable signatures distinct', () => {
    expect(parseTagVerification(line('EXPKEYSIG ABCDE Ada')).status).toBe('Y')
    expect(parseTagVerification(line('REVKEYSIG ABCDE Ada')).status).toBe('R')
    expect(parseTagVerification(line('EXPSIG ABCDE Ada')).status).toBe('X')
    expect(parseTagVerification(line('BADSIG ABCDE Ada')).status).toBe('B')
    expect(parseTagVerification(line('ERRSIG ABCDE 1 0 0')).status).toBe('E')
    expect(parseTagVerification('').status).toBe('E')
  })

  it('requires a successful Git exit before trusting SSH or GPG output', () => {
    const ssh = 'Good "git" signature for Ada with ED25519 key SHA256:example'
    expect(parseVerification(ssh, false).status).toBe('U')
    expect(parseVerification(ssh, true).status).toBe('G')
    expect(parseVerification(line('GOODSIG ABCDE Ada') + line('TRUST_FULLY 0'), false).status).toBe('U')
  })
})
