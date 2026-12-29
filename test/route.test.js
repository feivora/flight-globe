import test from 'node:test'
import assert from 'node:assert/strict'
import {cities,resolveRoute} from '../flight-globe.js'
test('every listed name works in an HTML itinerary', () => {
  const all=cities()
  assert.equal(all.length,391)
  const stops=resolveRoute(all.join(', '))
  assert.deepEqual(stops.map(p=>p.name),all)
  assert.deepEqual(resolveRoute(stops),stops)
})
test('accents, local spellings and arrows work in the same list', () => {
  const route=resolveRoute('NYC -> Zürich\nWien → Roma, lisboa, Osaka')
  assert.deepEqual(route.map(p=>p.name),['New York','Zürich','Vienna','Rome','Lisbon','Ōsaka'])
  assert.equal(resolveRoute('Zurich, Paris')[0].name,'Zürich')
})
test('missing stops, duplicate aliases and equivalent coordinates are rejected', () => {
  assert.throws(()=>resolveRoute('Rome,,Berlin'),/stop 2/)
  assert.throws(()=>resolveRoute('NYC, New York'),/Repeated/)
  const at=(lat,lon)=>({name:'Stop',lat,lon})
  assert.throws(()=>resolveRoute([at(90,0),at(90,60)]),/Repeated/)
  assert.throws(()=>resolveRoute([at(45,-180),at(45,180)]),/Repeated/)
  assert.throws(()=>resolveRoute(['London',{name:' ',lat:0,lon:0}]),/Invalid/)
})
test('ambiguous destinations keep their documented locations', () => {
  const [v,q,us,cr] = resolveRoute('Valencia,Queenstown,San Jose,San José')
  assert.ok(v.lat>39 && v.lat<40 && v.lon<0)
  assert.ok(q.lat< -44 && q.lon>168)
  assert.ok(us.lon< -120 && cr.lon> -85)
})
test('a pasted itinerary resolves city centres in order', () => {
  const stops = resolveRoute(' London, paris → Tokyo ')
  assert.deepEqual(stops.map(p => p.name), ['London','Paris','Tokyo'])
  assert.ok(Math.abs(stops[1].lat - 48.86) < .1)
  assert.ok(Math.abs(stops[2].lon - 139.7) < .2)
})
test('unlisted cities fail visibly instead of skipping a flight', () => {
  assert.throws(() => resolveRoute('Madrid,Atlantis,Rome'), /Atlantis/)
})
test('custom stops validate ranges and preserve a return trip', () => {
  const p = {name:'Cabin',lat:0,lon:0}
  assert.deepEqual(resolveRoute([p,'Rome',p])[2], p)
  for(const lat of [91,NaN,null,'0']) assert.throws(() => resolveRoute(['Rome',{...p,lat}]))
  assert.throws(() => resolveRoute(['Rome',{...p,lon:-181}]))
  assert.throws(() => resolveRoute('Rome,Rome'))
  assert.throws(() => resolveRoute('Rome'))
})
