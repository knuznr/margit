import test from 'node:test'
import assert from 'node:assert/strict'
import { threadKey } from './index.js'

test('stable, isolated discussion titles', () => {
  assert.equal(threadKey('notes', 'hello'), 'notes/hello')
  assert.equal(new Set(['notes/hello', 'notes/hello-2', 'other/hello'].map(id => threadKey(...id.split('/')))).size, 3)
})
test('rejects empty, ambiguous and URL-derived IDs', () => {
  for (const id of ['', 'a/b', 'hello#intro', 'a?b', undefined]) {
    assert.throws(() => threadKey('notes', id), TypeError)
    assert.throws(() => threadKey(id, 'hello'), TypeError)
  }
})
