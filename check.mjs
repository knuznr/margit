#!/usr/bin/env node
import { readFileSync } from 'node:fs'
import { checkThreadHealth } from './health.js'

try {
  const paths = process.argv.slice(2)
  if (paths.length !== 2) throw new Error('Usage: margit-check previous.json current.json')
  const [previous, current] = paths.map(path => JSON.parse(readFileSync(path, 'utf8')))
  const report = checkThreadHealth(previous, current)
  console.log(JSON.stringify(report, null, 2))
  if (!report.ok) process.exitCode = 1
} catch (error) {
  console.error(error.message)
  process.exitCode = 2
}
