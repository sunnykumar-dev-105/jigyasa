import { path } from '../src/engine.ts'
import assert from 'node:assert/strict'
for (let format = 0; format < 3; format++) {
  const counts = [0,0,0]
  for(let i=0; i<81; i++){
    const answers = [1,3,9,27].map(place => Math.floor(i / place) % 3)
    const result = path([...answers,format])
    const expected = answers.slice(0,2).some(x=>x!==1) ? 0 : answers.slice(2).some(x=>x!==1) ? 1 : 2
    assert.equal(result.stage,expected)
    assert.equal(result.tab,format)
    counts[result.stage]++
  }
  assert.deepEqual(counts,[72,8,1])
  console.log({format,counts})
}
