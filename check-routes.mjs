import assert from 'node:assert/strict'
import { crossing, dock, ports } from './games/sea-routes.js'
for (const i of ports.keys()) {
  for (const j of ports.keys()) {
    if (i===j) continue
    const route=crossing(dock(i),dock(j))
    for (let n=0;n<=200;n++) {
      const p=route.getPointAt(n/200)
      for (const k of ports.keys()) {
        assert.ok(p.distanceTo(dock(k,0))>2.52, `${i} → ${j} crosses island ${k}`)
        assert.ok(p.distanceTo(dock(k,1.98))>.85, `${i} → ${j} crosses pier ${k}`)
      }
    }
  }
}
console.log('90 plaveb bez střetu s ostrovem či molem')
