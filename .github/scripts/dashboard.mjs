// Run from the repository root with Node 22+. The API calls use no credentials.
import { writeFile } from 'node:fs/promises'

const owner = 'ShaileshSethi'
const projects = ['SplitSecond', 'Agent-Ozone', 'PORTFOLIO-UP', 'meowcare', 'sos']
const get = async path => {
  const res = await fetch('https://api.github.com/' + path, {
    headers: { Accept: 'application/vnd.github+json' },
    signal: AbortSignal.timeout(15000),
    redirect: 'error'
  })
  if (res.status === 404) return null
  if (!res.ok) throw new Error('GitHub returned ' + res.status)
  return res.json()
}
const date = value => new Date(value).toISOString().slice(0, 10)
const safe = value => String(value).replace(/[^A-Za-z0-9.#+_ -]/g, '').slice(0, 16)
const rows = []
for (const name of projects) {
  const path = 'repos/' + owner + '/' + name
  const repo = await get(path)
  if (!repo || repo.private !== false || repo.fork || repo.full_name !== owner + '/' + name) continue
  const latest = await get(path + '/commits?per_page=1')
  if (!latest?.length) continue
  const releases = await get(path + '/releases/latest')
  rows.push({
    name, language: safe(repo.language || '') || '—',
    commit: date(latest[0].commit.committer.date),
    release: releases?.published_at ? date(releases.published_at) : '—'
  })
}
if (!rows.length) throw new Error('No public project data')
rows.sort((a,b) => b.commit.localeCompare(a.commit))
const hasReleases = rows.some(row => row.release !== '—')
const languageX = hasReleases ? 311 : 408
const commitX = hasReleases ? 554 : 770
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 ${102 + rows.length*48}" role="img" aria-labelledby="t">
<title id="t">Selected public repositories by last commit. Primary language and latest release dates come from GitHub.</title>
<rect width="100%" height="100%" rx="18" fill="#071312"/>
<g font-family="'JetBrains Mono',Consolas,'Liberation Mono',monospace" font-size="22" fill="#e6fff5">
<g fill="#61ebad" font-size="19" letter-spacing="1"><text x="32" y="47">$ REPOSITORY</text><text x="${languageX}" y="47">LANGUAGE</text><text x="${commitX}" y="47">COMMIT (UTC)</text>${hasReleases ? '<text x="787" y="47">RELEASE (UTC)</text>' : ''}</g>
<path d="M32 70H968" stroke="#28574d"/>
${rows.map((r,i)=>`<g transform="translate(0 ${110+i*48})"><text x="32">${r.name}</text><text x="${languageX}" fill="#82e7cc">${r.language}</text><text x="${commitX}">${r.commit}</text>${hasReleases ? `<text x="787" fill="#abc9c2">${r.release}</text>` : ''}</g>`).join('\n')}
</g></svg>\n`
await writeFile('assets/activity.svg', svg)
