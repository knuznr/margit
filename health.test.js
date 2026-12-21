import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { checkThreadHealth } from './health.js'

const post = { siteId: 'blog', postId: 'one', noteIds: ['intro', 'end'] }
const check = changes => checkThreadHealth(post, { ...post, ...changes })

test('reordering and adding passages preserve existing discussions', () => {
  const report = check({ noteIds: ['end', 'new', 'intro'] })
  assert.equal(report.ok, true)
  assert.deepEqual(report.added, ['blog/one/new'])
  assert.deepEqual(report.removed, [])
})

test('renames surface as removed and added keys, duplicates appear once', () => {
  const report = check({ noteIds: ['Intro', 'end', 'end', 'end'] })
  assert.equal(report.ok, false)
  assert.deepEqual(report.removed, ['blog/one/intro'])
  assert.deepEqual(report.added, ['blog/one/Intro'])
  assert.deepEqual(report.duplicates, ['blog/one/end'])
  assert.equal(check({ noteIds: [...post.noteIds, 'intro'] }).ok, false)
})

test('site and post changes break identity even without notes', () => {
  const empty = { ...post, noteIds: [] }
  assert.equal(checkThreadHealth(empty, { ...empty, postId: 'two' }).ok, false)
  assert.deepEqual(check({ siteId: 'docs' }).removed, ['blog/one/intro', 'blog/one/end'])
})

test('malformed input fails on either side', () => {
  for (const noteIds of [null, 'intro', ['a/b'], [''], [42]]) {
    assert.throws(() => check({ noteIds }), TypeError)
    assert.throws(() => checkThreadHealth({ ...post, noteIds }, post), TypeError)
  }
})

test('CLI distinguishes clean, changed and invalid snapshots', t => {
  const dir = mkdtempSync(join(tmpdir(), 'margit-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const before = join(dir, 'before.json')
  const after = join(dir, 'after.json')
  const run = () => spawnSync(process.execPath, ['check.mjs', before, after], { encoding: 'utf8' })
  writeFileSync(before, JSON.stringify(post))
  writeFileSync(after, JSON.stringify(post))
  assert.equal(run().status, 0)
  writeFileSync(after, JSON.stringify({ ...post, noteIds: ['end'] }))
  const changed = run()
  assert.equal(changed.status, 1)
  assert.deepEqual(JSON.parse(changed.stdout).removed, ['blog/one/intro'])
  writeFileSync(after, '{')
  assert.equal(run().status, 2)
})
