#!/usr/bin/env node
// Seeds the running system with a batch of sample research requests via the
// public REST API (not a direct DB write) — so it exercises real validation
// and works against any running backend, Docker or local. See README.md for
// usage.

const args = Object.fromEntries(
  process.argv.slice(2).map((arg) => {
    const [key, value] = arg.replace(/^--/, '').split('=')
    return [key, value ?? true]
  }),
)

const API_BASE_URL = args.api ?? process.env.API_BASE_URL ?? 'http://localhost:5050/api/v1'
const COUNT = Number(args.count ?? 100)
const CONCURRENCY = Number(args.concurrency ?? 10)

const ACTIONS = [
  'Clean up', 'Analyze', 'Digitize', 'Review', 'Compile', 'Cross-check',
  'Summarize', 'Validate', 'Merge', 'Archive', 'Anonymize', 'Reformat',
]

const SUBJECTS = [
  'participant survey dataset', 'Q3 interview transcripts', 'literature review citations',
  'lab equipment inventory', 'grant budget spreadsheet', 'field study photos',
  'clinical trial consent forms', 'sensor calibration logs', 'focus group recordings',
  'publication draft references', 'longitudinal cohort records', 'pilot study results',
]

const REQUESTER_NAMES = [
  'Priya Shah', 'Marcus Webb', 'Lena Ortiz', 'Daniel Kwon', 'Fatima Ali',
  'Owen Brooks', 'Grace Lin', 'Noah Fischer', 'Amara Osei', 'Tom Reilly',
]

const PRIORITIES = ['Low', 'Medium', 'High']

// Weighted so the seeded board looks like a real in-progress queue, not an
// even split — most requests land in New, a chunk are being worked, a few are done.
function pickWeighted(pairs) {
  const roll = Math.random() * pairs.reduce((sum, [, weight]) => sum + weight, 0)
  let cursor = 0
  for (const [value, weight] of pairs) {
    cursor += weight
    if (roll < cursor) return value
  }
  return pairs[pairs.length - 1][0]
}

function pick(list) {
  return list[Math.floor(Math.random() * list.length)]
}

function buildRequestPayload(index) {
  const title = `${pick(ACTIONS)} ${pick(SUBJECTS)} #${index + 1}`
  const hasDescription = Math.random() < 0.7
  return {
    title,
    description: hasDescription ? `Auto-generated test request for local development/demo purposes.` : undefined,
    priority: pickWeighted([['Low', 3], ['Medium', 5], ['High', 2]]),
    requesterName: pick(REQUESTER_NAMES),
  }
}

async function postJson(path, body) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: path.includes('/status') || path.includes('/assignee') ? 'PATCH' : 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!response.ok) {
    const text = await response.text().catch(() => '')
    throw new Error(`${response.status} ${response.statusText} on ${path}: ${text}`)
  }
  return response.json()
}

async function runPool(items, worker, concurrency) {
  const results = []
  let cursor = 0
  async function next() {
    while (cursor < items.length) {
      const i = cursor++
      try {
        results[i] = await worker(items[i], i)
      } catch (err) {
        results[i] = { error: err.message }
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, next))
  return results
}

async function main() {
  console.log(`Seeding ${COUNT} requests against ${API_BASE_URL} ...`)

  let teamMembers = []
  try {
    const body = await (await fetch(`${API_BASE_URL}/team-members`)).json()
    teamMembers = body.items ?? []
  } catch {
    console.warn('Could not fetch team roster — created requests will be left unassigned.')
  }

  const created = await runPool(
    Array.from({ length: COUNT }, (_, i) => i),
    async (index) => postJson('/requests', buildRequestPayload(index)),
    CONCURRENCY,
  )

  const succeeded = created.filter((r) => r && !r.error)
  const failed = created.filter((r) => r?.error)
  console.log(`Created ${succeeded.length}/${COUNT} requests.`)
  if (failed.length) {
    console.warn(`${failed.length} failed:`, failed.slice(0, 3).map((f) => f.error))
  }

  // Move a portion out of New so the board isn't a single wall of cards —
  // New -> InProgress/Done are both valid direct transitions per the status rules.
  const toProgress = []
  for (const request of succeeded) {
    const target = pickWeighted([['New', 5], ['InProgress', 3], ['Done', 2]])
    if (target !== 'New') toProgress.push({ id: request.id, status: target })
  }
  await runPool(toProgress, (item) => postJson(`/requests/${item.id}/status`, { status: item.status }), CONCURRENCY)
  console.log(`Moved ${toProgress.length} requests out of New.`)

  // Assign roughly a third of requests to a random active team member.
  if (teamMembers.length > 0) {
    const toAssign = succeeded.filter(() => Math.random() < 0.35)
    await runPool(
      toAssign,
      (request) => postJson(`/requests/${request.id}/assignee`, { assigneeId: pick(teamMembers).id }),
      CONCURRENCY,
    )
    console.log(`Assigned ${toAssign.length} requests to a team member.`)
  }

  console.log('Done.')
}

main().catch((err) => {
  console.error('Seed script failed:', err)
  process.exit(1)
})
