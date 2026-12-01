import '@fontsource-variable/inter'
import '@fontsource-variable/space-grotesk'
import './styles.css'
import proof from '../verification/studionet.json'
import { canonical, digest, verifyDigest } from './integrity.js'
import { byteSize, createSession, el, escapeHTML as e, saveJSON, short } from './ui.js'
import { EXPLORER } from './chain.js'

const verdicts = {
  SUPPORTED: ['Supported', 'The statement preserves the qualifiers in the release evidence.'],
  CONTRADICTED: ['Contradicted', 'A claim conflicts with the documented build behavior.'],
  UNDOCUMENTED: ['Undocumented', 'The selected release evidence cannot establish this statement.'],
}
const session = createSession(proof, async ({ id }) => {
  show(await session.read('get_review', id))
  await loadRecent()
})
const demos = session.bundled ? proof.reviews : []
const published = new Map(demos.map(record => [record.id, record]))
let selected
const sources = {
  'free-threading': 'https://docs.python.org/3.13/whatsnew/3.13.html#free-threaded-cpython',
  jit: 'https://docs.python.org/3.13/whatsnew/3.13.html#an-experimental-just-in-time-jit-compiler',
}

function show(review) {
  if (!review) throw new Error('The finalized review was not found.')
  selected = review
  const [status, description] = verdicts[review.verdict] || verdicts.UNDOCUMENTED
  const receipt = session.bundled && Object.values(proof.transactions).find(tx => tx.record_id === review.id)
  el('result').innerHTML = `
    <div class="eyebrow">Announcement claim</div>
    <blockquote>${e(review.claim)}</blockquote>
    <div class="judgment"><span class="verdict ${e(review.verdict.toLowerCase())}">${status}</span><p>${description}</p></div>
    <div class="actions">
      <button class="button primary" data-result="verify">Verify on Studionet</button>
      <button class="button quiet" data-result="export">Export review</button>
      ${receipt ? `<a href="${EXPLORER}/tx/${e(receipt.hash)}" target="_blank" rel="noreferrer">Receipt</a>` : ''}
    </div>`
  const title = e(review.evidence.title)
  const source = sources[review.topic]
  el('source').innerHTML = `
    <div class="eyebrow">Pinned source</div><h3>${title}</h3>
    <ul>${review.evidence.facts.map(fact => `<li>${e(fact)}</li>`).join('')}</ul>
    ${source ? `<a href="${source}" target="_blank" rel="noreferrer">Read official release notes</a>` : ''}`
  for (const button of el('example-buttons').querySelectorAll('button')) {
    button.setAttribute('aria-pressed', String(demos[Number(button.dataset.index)]?.id === review.id))
  }
}

async function loadRecent() {
  const records = await session.read('list_reviews', 10)
  el('registry').replaceChildren()
  for (const record of records) {
    published.set(record.id, record)
    const button = document.createElement('button')
    button.className = 'row'
    button.type = 'button'
    button.textContent = (verdicts[record.verdict]?.[0] || record.verdict) + ' · ' + record.claim
    button.title = short(record.id)
    button.addEventListener('click', () => session.run(() => show(published.get(record.id))))
    el('registry').append(button)
  }
  if (!records.length) el('registry').textContent = 'No finalized reviews yet.'
}

for (const [index, record] of demos.entries()) {
  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'button quiet'
  button.textContent = record.verdict === 'CONTRADICTED' ? 'Overstated draft' : 'Corrected draft'
  button.dataset.index = String(index)
  button.addEventListener('click', () => session.run(() => show(record)))
  el('example-buttons').append(button)
}
if (demos.length) show(demos[0])

el('result').addEventListener('click', event => {
  const action = event.target.closest('[data-result]')?.dataset.result
  if (action === 'export') saveJSON(selected, 'releaselens-' + selected.id + '.json')
  if (action === 'verify') {
    const record = selected
    session.run(async () => {
      const current = await verifyDigest(await session.read('get_review', record.id))
      if (canonical(current) !== canonical(record) || await digest(current.evidence) !== current.evidence_sha256) {
        throw new Error('The selected review does not match its finalized evidence.')
      }
      session.message('Review and evidence fingerprints match finalized Studionet state.', 'success')
    })
  }
})
el('refresh').addEventListener('click', () => session.run(loadRecent))
el('claim-form').addEventListener('submit', event => {
  event.preventDefault()
  const topic = el('topic').value
  const claim = el('claim').value.trim()
  session.run(async () => {
    if (!Object.hasOwn(sources, topic) || byteSize(claim) < 12 || byteSize(claim) > 520) {
      throw new Error('Choose a release topic and enter 12 to 520 UTF-8 bytes.')
    }
    await session.transact(async author => ({
      kind: 'review', method: 'review_claim', args: [topic, claim], id: await digest([author, topic, claim]),
    }))
  })
})
