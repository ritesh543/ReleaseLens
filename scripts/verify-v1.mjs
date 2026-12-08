import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { createClient, isSuccessful } from 'genlayer-js'
import { studionet } from 'genlayer-js/chains'
import { canonical, digest, verifyDigest } from '../src/integrity.js'
import { read } from '../src/chain.js'
import { name, sourceFile } from './demo-plan.mjs'

const report = JSON.parse(readFileSync(new URL('../verification/studionet.json', import.meta.url)))
const client = createClient({ chain: studionet })
const address = report.contract_address
const localCode = readFileSync(new URL('../contracts/' + sourceFile, import.meta.url))
const sha = data => createHash('sha256').update(data).digest('hex')
let deployed = await client.getContractCode(address)
if (typeof deployed === 'string') {
  if (deployed.startsWith('0x')) deployed = Buffer.from(deployed.slice(2), 'hex')
  else if (deployed.startsWith('#')) deployed = Buffer.from(deployed)
  else deployed = Buffer.from(deployed, 'base64')
}
assert.equal(sha(deployed), sha(localCode))
assert.equal(sha(deployed), report.source_sha256)
assert.equal((await read(address, 'get_info')).name, name)

for (const brief of report.briefs ?? []) {
  const actual = await read(address, 'get_brief', brief.id)
  assert.equal(canonical(actual), canonical(brief))
}
for (const review of report.reviews) {
  const actual = await verifyDigest(await read(address, 'get_review', review.id))
  assert.equal(canonical(actual), canonical(review))
  if (review.evidence) assert.equal(await digest(actual.evidence), actual.evidence_sha256)
  if (review.brief_id) {
    const brief = report.briefs.find(candidate => candidate.id === review.brief_id)
    assert.equal(await digest(brief), actual.brief_sha256)
    assert.equal(await digest(actual.text), actual.text_sha256)
  }
  console.log(actual.verdict, actual.id)
}
for (const [label, tx] of Object.entries(report.transactions)) {
  const receipt = await client.getTransaction({ hash: tx.hash })
  assert.equal(receipt.statusName, 'FINALIZED')
  assert.ok(isSuccessful(receipt), label)
  assert.equal((receipt.to_address || receipt.recipient).toLowerCase(), address.toLowerCase())
  console.log('FINALIZED', label, tx.hash)
}
console.log('Deployed source matches SHA-256', sha(deployed))
