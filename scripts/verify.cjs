// Compare release bytes and report the first divergent file.
const fs = require('node:fs')
const path = require('node:path')
const { createHash } = require('node:crypto')
const expected = require('./release-1.1.2.json')
const out = path.resolve(__dirname, '../dist')
const files = fs.readdirSync(out, { recursive: true, withFileTypes: true })
  .filter(entry => entry.isFile())
if (files.length !== Object.keys(expected).length) throw new Error('Unexpected release file count')
for (const [file, hash] of Object.entries(expected)) {
  const digest = createHash('sha256').update(fs.readFileSync(path.join(out, file))).digest('hex')
  if (digest !== hash) throw new Error('Different from v1.1.2: ' + file)
}
console.log('Verified all ' + files.length + ' release files against v1.1.2')
