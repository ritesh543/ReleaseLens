import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { createClient, isSuccessful } from 'genlayer-js'
import { studionet } from 'genlayer-js/chains'
import { canonical, digest, verifyDigest } from '../src/integrity.js'
import { read } from '../src/chain.js'
import { deployment } from '../src/deployment.js'

const address = deployment.address
const sha = data => createHash('sha256').update(data).digest('hex')
const client = createClient({ chain: studionet })
let deployed = await client.getContractCode(address)
if (typeof deployed === 'string') {
  deployed = deployed.startsWith('0x') ? Buffer.from(deployed.slice(2), 'hex')
    : deployed.startsWith('#') ? Buffer.from(deployed) : Buffer.from(deployed, 'base64')
}
const source = readFileSync(new URL('../contracts/release_lens_v2.py', import.meta.url))
assert.equal(sha(deployed), sha(source), 'Studionet contract source fingerprint')

const report = JSON.parse(readFileSync(new URL('../verification/studionet-v2.json', import.meta.url)))
assert.equal(report.address, address)
assert.equal(report.source_sha256, sha(deployed))
const info = await read(address, 'get_info')
assert.equal(info.policy, 'releaselens/release-gate/2')
const sources = await read(address, 'get_sources')
const docs = new Map()
async function pinnedDoc(src) {
  if (!docs.has(src.raw_url)) {
    const response = await fetch(src.raw_url)
    assert.equal(response.status, 200)
    const bytes = Buffer.from(await response.arrayBuffer())
    assert.equal(sha(bytes), src.document_sha256)
    docs.set(src.raw_url, bytes.toString('utf8'))
  }
  return docs.get(src.raw_url)
}
for (const topics of Object.values(sources)) {
  for (const src of Object.values(topics)) await pinnedDoc(src)
}
const header = await read(address, 'get_release', deployment.releaseId)
assert.deepEqual(header, report.release)
for (const recorded of report.revisions) {
  const current = await read(address, 'get_revision', header.id, recorded.number)
  assert.deepEqual(current, recorded)
  assert.equal(await digest({ policy: info.policy, release_id: header.id,
    revision: current.number, version: header.version, claims: current.claims }), current.digest)
  for (const [i, finding] of current.findings.entries()) {
    if (!finding) continue
    await verifyDigest(finding)
    assert.equal(finding.claim_index, i)
    assert.equal(finding.revision_digest, current.digest)
    assert.equal(canonical(finding.source), canonical(sources[header.version][current.claims[i].section]))
    const { start_line, end_line } = finding.source
    const excerpt = (await pinnedDoc(finding.source)).split(/\r?\n/).slice(start_line - 1, end_line).join('\n')
    assert.equal(excerpt, finding.excerpt)
    assert.equal(sha(excerpt), finding.excerpt_sha256)
    if (finding.quote) assert.ok(excerpt.replace(/\s+/g, ' ').includes(finding.quote))
  }
  if (current.approval) {
    await verifyDigest(current.approval)
    assert.equal(current.approval.reviewer, header.reviewer)
    assert.equal(current.approval.revision_digest, current.digest)
    assert.deepEqual(current.approval.finding_digests, current.findings.map(item => item.digest))
  }
  console.log(`Revision ${current.number}: ${current.status}`)
}

for (const [name, expected] of Object.entries(report.transactions)) {
  const receipt = await client.getTransaction({ hash: expected.hash })
  assert.equal(receipt.statusName, 'FINALIZED')
  assert.equal(isSuccessful(receipt), expected.success, name)
  assert.equal((receipt.to_address || receipt.recipient).toLowerCase(), address.toLowerCase())
  console.log('FINALIZED', name, expected.hash, expected.success ? 'success' : 'expected rejection')
}
console.log('Deployed source, upstream source pins and recorded revisions verified.', sha(deployed))
