import '@fontsource-variable/inter'
import '@fontsource-variable/space-grotesk'
import './styles.css'
import './release-gate.css'
import { connect, normalizeAddress, read, observe, write, EXPLORER } from './chain.js'
import { deployment } from './deployment.js'

const $ = id => document.getElementById(id)
const params = new URLSearchParams(location.search)
const address = normalizeAddress(params.get('contract') || deployment.address)
const explorer = (kind, value) => `${EXPLORER}/${kind}/${value}`
let account = '', sources = {}, selected = null, shown = null, pending = null, busy = false, selection = 0
const releaseId = /^[0-9a-f]{24}$/
const label = { IN_REVIEW: 'In review', CHANGES_REQUESTED: 'Changes requested',
  READY_FOR_APPROVAL: 'Ready for approval', APPROVED: 'Approved',
  SUPPORTED: 'Supported', CONTRADICTED: 'Contradicted', UNDOCUMENTED: 'Undocumented' }
const fmt = value => label[value] || value
const short = value => value ? `${value.slice(0, 8)}…${value.slice(-5)}` : ''
const setStatus = (value, bad = false) => {
  $('message').textContent = value
  $('message').classList.toggle('error', bad)
}
function node(tag, content = '', className = '') {
  const result = document.createElement(tag)
  if (content !== '') result.textContent = content
  if (className) result.className = className
  return result
}
function action(title, handler, variant = 'quiet') {
  const el = node('button', title, 'button ' + variant)
  el.type = 'button'
  el.addEventListener('click', handler)
  return el
}
function link(title, href) {
  const el = node('a', title)
  el.href = href
  el.target = '_blank'
  el.rel = 'noreferrer'
  return el
}
function badge(status) {
  return node('span', fmt(status), 'verdict ' + status.toLowerCase().replaceAll('_', '-'))
}
const official = val => /^https:\/\/github\.com\/python\/cpython\/blob\/[0-9a-f]{40}\/(?:Doc\/(?:howto\/free-threading-python|library\/(?:string\.templatelib|concurrent\.interpreters))\.rst|Tools\/jit\/README\.md)#L\d+-L\d+$/.test(val)
const report = () => {
  const blob = new Blob([JSON.stringify({ network: 'GenLayer Studionet', contract: address, release: selected, revision: shown }, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = node('a'); a.href = url; a.download = `releaselens-${selected.slug}-r${shown.number}.json`; a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
function option(value, text) {
  const el = node('option', text); el.value = value; return el
}
function addRow(claim) {
  const host = $('rows')
  if (!selected || host.children.length >= 6) return
  const row = node('div', '', 'claim-input')
  const select = node('select'); select.required = true; select.setAttribute('aria-label', 'Source section')
  for (const [key, source] of Object.entries(sources[selected.version] || {})) select.append(option(key, source.title))
  const input = node('input'); input.required = true; input.minLength = 12; input.maxLength = 400
  input.placeholder = 'Write one verifiable assertion'; input.setAttribute('aria-label', 'Announcement claim')
  if (claim) { select.value = claim.section; input.value = claim.text }
  row.append(select, input, action('Remove', () => {
    if (host.children.length > 2) row.remove()
  }))
  host.append(row)
}
function renderSources() {
  $('version').replaceChildren()
  const cards = Object.entries(sources).map(([version, sections]) => {
    $('version').append(option(version, 'CPython ' + version))
    const card = node('article', '', 'panel')
    card.append(node('h3', 'CPython ' + version))
    for (const source of Object.values(sections)) {
      if (official(source.source_url)) card.append(link(source.title, source.source_url), node('p', source.document_sha256, 'fingerprint small'))
    }
    return card
  })
  $('source-registry').replaceChildren(...cards)
}
async function loadRegistry() {
  const entries = await read(address, 'list_releases', 12)
  $('releases').replaceChildren(...entries.map(entry =>
    action(`${entry.slug} · ${entry.version}`, () => openRelease(entry.id).catch(err), 'quiet')))
  if (!entries.length) $('releases').append(node('p', 'No releases yet.', 'small'))
  return entries
}
async function openRelease(id, number) {
  if (!releaseId.test(id)) throw new Error('Enter a valid 24-character release ID.')
  const seq = ++selection
  const next = await read(address, 'get_release', id)
  if (seq !== selection) return
  if (!next) throw new Error('Release not found on this contract.')
  const n = number ?? next.current
  const revision = n > 0 ? await read(address, 'get_revision', id, n) : null
  if (seq !== selection) return
  if (n > 0 && !revision) throw new Error('Revision not found.')
  selected = next; shown = revision
  $('lookup-id').value = id
  const url = new URL(location.href); url.searchParams.set('release', id)
  if (n > 0 && n !== next.current) url.searchParams.set('revision', n); else url.searchParams.delete('revision')
  history.replaceState(null, '', url)
  renderRelease()
}
function renderRelease() {
  if (!selected) return
  const { id, slug, current, version, reviewer, maintainer } = selected
  const active = !shown || shown.number === current
  const title = node('div', '', 'section-head')
  title.append(node('h2', slug))
  if (shown) title.append(badge(shown.status))
  const meta = node('p', `CPython ${version} · Maintainer ${short(maintainer)} · Reviewer ${short(reviewer)}`, 'small')
  const contents = [title, meta, node('p', 'Release ' + id, 'fingerprint small')]
  const selector = node('div', '', 'actions')
  const select = node('select'); select.setAttribute('aria-label', 'Inspect revision')
  for (let n = current; n > 0; n--) select.append(option(n, `Revision ${n}${n === current ? ' · current' : ''}`))
  if (shown) {
    select.value = shown.number
    select.addEventListener('change', () => openRelease(id, Number(select.value)).catch(err))
    selector.append(select, action('Export audit JSON', report))
    contents.push(selector, node('p', 'Revision SHA-256: ' + shown.digest, 'fingerprint small'))
    if (!active) contents.push(node('p', 'Historical revision. Its findings and approval are retained independently.', 'small'))
    const claims = node('ol', '', 'findings')
    shown.claims.forEach((claim, i) => {
      const item = node('li'); const finding = shown.findings[i]
      item.append(node('p', claim.text))
      if (finding) {
        item.append(badge(finding.verdict))
        if (finding.quote) item.append(node('blockquote', finding.quote))
        if (official(finding.source.source_url)) item.append(link('Official pinned notes', finding.source.source_url))
        const details = node('details')
        details.append(node('summary', 'Source provenance and exact excerpt'),
          node('p', 'Document SHA-256: ' + finding.source.document_sha256, 'fingerprint small'),
          node('p', 'Excerpt SHA-256: ' + finding.excerpt_sha256, 'fingerprint small'),
          node('pre', finding.excerpt))
        item.append(details)
      } else {
        item.append(node('p', 'Awaiting verified evidence.', 'small'))
        if (active && (account === maintainer || account === reviewer)) {
          item.append(action('Review this claim', () => perform('review_claim', [id, shown.number, i], id), 'quiet'))
        }
      }
      claims.append(item)
    })
    contents.push(claims)
    if (shown.approval) {
      contents.push(node('p', 'Signed off by ' + shown.approval.reviewer, 'fingerprint small'),
        node('p', 'Approval SHA-256: ' + shown.approval.digest, 'fingerprint small'))
    } else if (active && shown.status === 'READY_FOR_APPROVAL' && account === reviewer) {
      contents.push(action('Approve exact revision', () => perform('approve_release', [id, shown.number, shown.digest], id), 'primary'))
    } else if (shown.status === 'CHANGES_REQUESTED') {
      contents.push(node('p', 'Approval blocked. The maintainer must submit a new revision.', 'small'))
    }
  } else {
    contents.push(node('p', 'No draft submitted yet.'))
  }
  $('review').replaceChildren(...contents)
  $('revision').hidden = !active || account !== maintainer
  if (!$('revision').hidden) {
    $('rows').replaceChildren()
    if (shown) shown.claims.forEach(addRow)
    else { addRow(); addRow() }
  }
}
const err = e => setStatus(e?.shortMessage || e?.message || String(e), true)
async function selectAccount() {
  account = await connect()
  $('wallet').textContent = short(account)
  renderRelease()
  return account
}
async function checkPending() {
  if (!pending) return
  const tx = pending
  const result = await observe(tx.hash, s => setStatus(`${tx.method}: ${s}`))
  pending = null
  $('pending').hidden = false
  $('check').hidden = true
  if (!result.success) throw new Error(`Studionet did not apply this write: ${result.execution}. See the transaction details.`)
  setStatus('Finalized on Studionet.')
  const entries = await loadRegistry()
  if (tx.id) await openRelease(tx.id)
  else if (tx.method === 'create_release') {
    const created = entries.find(record => record.maintainer === tx.sender && record.slug === tx.slug)
    if (created) await openRelease(created.id)
  }
}
async function perform(method, args, id) {
  if (busy || pending) return
  busy = true
  try {
    if (!address) throw new Error('No Studionet contract configured.')
    if (!account) await selectAccount()
    setStatus('Preparing Studionet write…')
    const hash = await write(address, account, method, args, fees => setStatus(`Review wallet request for ${fees} base units of test GEN.`))
    pending = { hash, method, id, slug: args[0], sender: account }
    $('tx-link').href = explorer('tx', hash); $('pending').hidden = false; $('check').hidden = false
    await checkPending()
  } catch (e) { err(e) }
  finally { busy = false }
}
$('wallet').addEventListener('click', () => selectAccount().catch(err))
$('lookup').addEventListener('submit', e => { e.preventDefault(); openRelease($('lookup-id').value).catch(err) })
$('reload').addEventListener('click', () => loadRegistry().then(() => selected && openRelease(selected.id)).catch(err))
$('check').addEventListener('click', async () => {
  if (busy) return
  busy = true
  try { await checkPending() } catch (e) { err(e) } finally { busy = false }
})
$('new-release').addEventListener('submit', e => {
  e.preventDefault(); perform('create_release', [$('slug').value, $('version').value, $('reviewer').value.trim()])
})
$('add').addEventListener('click', () => addRow())
$('revision').addEventListener('submit', e => {
  e.preventDefault()
  if (!selected) return
  const claims = [...$('rows').children].map(row => ({ section: row.querySelector('select').value, text: row.querySelector('input').value.trim() }))
  perform('submit_revision', [selected.id, selected.current, JSON.stringify(claims)], selected.id)
})
globalThis.ethereum?.on?.('accountsChanged', accounts => {
  account = accounts[0]?.toLowerCase() || ''; $('wallet').textContent = short(account) || 'Connect wallet'; renderRelease()
})
async function boot() {
  if (!address) throw new Error('No deployment is set. Open with ?contract= followed by a Studionet address.')
  $('contract-link').append(link(short(address), explorer('address', address)))
  sources = await read(address, 'get_sources')
  renderSources()
  const entries = await loadRegistry()
  const initial = params.get('release') || (address.toLowerCase() === deployment.address.toLowerCase() && deployment.releaseId) || entries[0]?.id
  const revision = Number(params.get('revision'))
  if (initial) await openRelease(initial, Number.isSafeInteger(revision) && revision > 0 ? revision : undefined)
  setStatus('Showing finalized Studionet state. No wallet needed to inspect reviews.')
}
boot().catch(err)
