import assert from 'node:assert/strict'
import * as T from './demo/vendor/three.module.min.js'
import { crossing, dock, ports, waterTarget } from './games/sea-routes.js'

function assertClear(point, label) {
  for (const k of ports.keys()) {
    assert.ok(point.distanceTo(dock(k,0))>2.52, `${label} crosses island ${k}`)
    assert.ok(point.distanceTo(dock(k,1.98))>.85, `${label} crosses pier ${k}`)
  }
}

function assertRoute(route, label, samples) {
  for (let n=0;n<=samples;n++) assertClear(route.getPointAt(n/samples),label)
}

function checkedTarget(point) {
  const target=waterTarget(point)
  assert.notEqual(target,point)
  assert.equal(target.y,0)
  assert.ok(Math.abs(target.x)<=19 && Math.abs(target.z)<=12)
  assertClear(target,'Water target')
  return target
}

assert.deepEqual(checkedTarget(new T.Vector3(30,2,-30)),new T.Vector3(19,0,-12))
assert.deepEqual(checkedTarget(new T.Vector3(0,2,0)),new T.Vector3(0,0,0))
for(const i of ports.keys()) {
  assert.ok(Math.abs(checkedTarget(dock(i,0)).distanceTo(dock(i,0))-2.531)<1e-8)
  checkedTarget(dock(i,1.98))
}

let seed=341
function sample() {
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  return seed/2**32
}

let redirects=0
for (const i of ports.keys()) {
  for (const j of ports.keys()) {
    if (i===j) continue
    const route=crossing(dock(i),dock(j))
    assertRoute(route,`${i} → ${j}`,200)
    for (const fraction of [0,.0001,.02,.25,.5,.75,.98,.9999,1]) {
      const current=route.getPointAt(fraction)
      const water=checkedTarget(new T.Vector3(44*sample()-22,0,28*sample()-14))
      const harbor=dock(Math.floor(sample()*ports.length))
      const freeRoute=crossing(current,water)
      assertRoute(freeRoute,'Redirect to water',60)
      assertRoute(crossing(freeRoute.getPointAt(sample()),harbor),'Redirect to pier',60)
      redirects+=2
    }
  }
}
console.log(`90 plaveb a ${redirects} přesměrování bez střetu s ostrovem či molem`)
