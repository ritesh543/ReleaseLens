import assert from 'node:assert/strict'
import test from 'node:test'
import { canonical, digest, verifyDigest } from '../src/integrity.js'
import { normalizeAddress } from '../src/chain.js'

test('fingerprints match the contract canonical JSON format', async () => {
  assert.equal(canonical({ z: '×', a: ['✓'] }), '{"a":["\\u2713"],"z":"\\u00d7"}')
  assert.equal(await digest([]), '4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945')
})

test('record verification checks the entire record body', async () => {
  const record = { verdict: 'SUPPORTED', id: 'demo-record' }
  record.digest = await digest(record)
  assert.equal(await verifyDigest(record), record)
  await assert.rejects(verifyDigest({ ...record, verdict: 'CONTRADICTED' }), /fingerprint/)
})

test('contract address normalization restores the Studionet checksum', () => {
  assert.equal(normalizeAddress('0x3d97ff2756eda9091dcb472f06cfd583c7dc49e5'),
    '0x3d97Ff2756eDA9091DCb472F06cFD583c7dC49e5')
})
