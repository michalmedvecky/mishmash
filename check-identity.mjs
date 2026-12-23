import assert from 'node:assert/strict'
import { MockServer } from './testapi/server.mjs'

// Syntetické testy oddělení rodin a párování (issue #13).
// Žádná produkční data — vše jsou vymyšlené přezdívky a náhodná ID.

// ---------------------------------------------------------------------------
// Scénář: dvě rodiny A a B, sourozenci A1 a A2, cizí profil B1
// ---------------------------------------------------------------------------

const srv = new MockServer()
const famA = srv.createFamily()
const famB = srv.createFamily()

const a1 = srv.createProfile(famA.token, { nickname: 'Budík', avatar: 'sun' })
const a2 = srv.createProfile(famA.token, { nickname: 'Vlaštovka', avatar: 'bird' })
const b1 = srv.createProfile(famB.token, { nickname: 'Hvězdka', avatar: 'star' })

assert.ok(a1.ok && a2.ok && b1.ok)

// Spárování zařízení A1 a A2 (standardní cesta).
const pA1 = srv.createPairing(famA.token, a1.id)
const pA2 = srv.createPairing(famA.token, a2.id)
const pB1 = srv.createPairing(famB.token, b1.id)
assert.ok(pA1.ok && pA2.ok && pB1.ok)

const devA1 = srv.redeemPairing(pA1.code)
const devA2 = srv.redeemPairing(pA2.code)
const devB1 = srv.redeemPairing(pB1.code)
assert.ok(devA1.ok && devA2.ok && devB1.ok)

// ---------------------------------------------------------------------------
// 1. Rodič A nesmí spravovat objekty rodiny B.
// ---------------------------------------------------------------------------

assert.equal(srv.createPairing(famA.token, b1.id).status, 404)
assert.equal(srv.exportProfile(famA.token, b1.id).status, 404)
assert.equal(srv.deleteProfile(famA.token, b1.id).status, 404)
assert.equal(srv.revokeDevice(famA.token, devB1.deviceId).status, 404)
// Neexistující profil — stejná odpověď jako cizí.
assert.equal(srv.createPairing(famA.token, 'neexistuje').status, 404)
assert.equal(srv.exportProfile(famA.token, 'neexistuje').status, 404)

// ---------------------------------------------------------------------------
// 2. Dětské zařízení A1 nemůže vidět A2 ani B1 ani spravovat rodinu.
//    Uveden cílový profil jiného než vlastního zařízení → odmítnuto.
// ---------------------------------------------------------------------------

// getMe vrátí jen vlastní profil.
const meA1 = srv.getMe(devA1.token)
assert.ok(meA1.ok)
assert.equal(meA1.id, a1.id)
assert.equal(meA1.nickname, 'Budík')

assert.equal(srv.getMe(devA2.token).id, a2.id)
assert.notEqual(srv.getMe(devA1.token).id, a2.id)
assert.notEqual(srv.getMe(devA1.token).id, b1.id)

// Rodičovské operace nejsou dostupné přes dětský token.
assert.equal(srv.createProfile(devA1.token, { nickname: 'X', avatar: 'x' }).status, 403)
assert.equal(srv.createPairing(devA1.token, a1.id).status, 403)
assert.equal(srv.exportProfile(devA1.token, a1.id).status, 403)
assert.equal(srv.deleteProfile(devA1.token, a1.id).status, 403)
assert.equal(srv.revokeDevice(devA1.token, devA2.deviceId).status, 403)

// Změna ID v požadavku nepomůže — server odvozuje cíl ze session, ne z URL.
assert.ok(!srv.getMe('libovolny-token').ok)

// Herní operace: A1 smí odesílat jen pro sebe.
assert.ok(srv.submitGameOp(devA1.token, { type: 'chooseRoute', route: 'raft' }).ok)
// A1 se záměrně uvede A2 jako cílový profil → odmítnuto (403).
assert.equal(srv.submitGameOp(devA1.token, { type: 'chooseRoute', route: 'raft' }, a2.id).status, 403)
// A1 se záměrně uvede B1 jako cílový profil → odmítnuto (403).
assert.equal(srv.submitGameOp(devA1.token, { type: 'chooseRoute', route: 'raft' }, b1.id).status, 403)

// ---------------------------------------------------------------------------
// 3. Opakované uplatnění stejného kódu → odmítnuto; první vyhraje.
//    (Skutečný souběh ve víc-vláknové databázi vyžaduje atomickou transakci;
//     mock je jednovláknový — souběžnost neověřena, pořadí simulováno.)
// ---------------------------------------------------------------------------

const pOpakovani = srv.createPairing(famA.token, a1.id)
assert.ok(pOpakovani.ok)
const r1 = srv.redeemPairing(pOpakovani.code)
const r2 = srv.redeemPairing(pOpakovani.code)
assert.ok(r1.ok)
assert.equal(r2.ok, false)
assert.equal(r2.status, 410)
assert.equal(r2._debug_reason, 'already_used')
// Opakování → stále odmítnuto.
assert.equal(srv.redeemPairing(pOpakovani.code)._debug_reason, 'already_used')

// Hranice expirace: odmítni při clock >= expiresAt.
// Každý případ používá vlastní server, aby se hodiny nevracely.
{
  const s = new MockServer()
  const f = s.createFamily()
  const prof = s.createProfile(f.token, { nickname: 'Příliv', avatar: 'wave' })

  // 1 ms před expirací → přijat.
  const p1 = s.createPairing(f.token, prof.id)   // expiresAt = 300 000 ms
  s.tick(299_999)
  assert.ok(s.redeemPairing(p1.code).ok, '299 999 ms před expirací: přijat')

  // přesně na hranici (clock === expiresAt) → odmítnut.
  const p2 = s.createPairing(f.token, prof.id)   // expiresAt = clock + 300 000
  s.tick(300_000)                                 // clock === expiresAt
  assert.equal(s.redeemPairing(p2.code)._debug_reason, 'expired', 'clock === expiresAt: odmítnut')

  // 1 ms po hranici → odmítnut.
  const p3 = s.createPairing(f.token, prof.id)   // expiresAt = clock + 300 000
  s.tick(300_001)                                 // clock > expiresAt
  assert.equal(s.redeemPairing(p3.code)._debug_reason, 'expired', 'clock > expiresAt: odmítnut')
}

// Kód po smazání profilu → odmítnut (jednotná 410).
{
  const s = new MockServer()
  const f = s.createFamily()
  const prof = s.createProfile(f.token, { nickname: 'Kotva', avatar: 'anchor' })
  const p = s.createPairing(f.token, prof.id)
  s.deleteProfile(f.token, prof.id)
  const res = s.redeemPairing(p.code)
  assert.equal(res.ok, false)
  assert.equal(res.status, 410)
  assert.equal(res._debug_reason, 'profile_deleted')
}

// ---------------------------------------------------------------------------
// 4. Odvolání jednoho zařízení neodpojí druhé; smazání profilu odvolá obě.
// ---------------------------------------------------------------------------

const a3 = srv.createProfile(famA.token, { nickname: 'Kotva', avatar: 'anchor' })
const pA3x = srv.createPairing(famA.token, a3.id)
const pA3y = srv.createPairing(famA.token, a3.id)
const devA3x = srv.redeemPairing(pA3x.code)
const devA3y = srv.redeemPairing(pA3y.code)
assert.ok(devA3x.ok && devA3y.ok)

// Odvolání X neodpojí Y.
assert.ok(srv.revokeDevice(famA.token, devA3x.deviceId).ok)
assert.equal(srv.getMe(devA3x.token).ok, false)
assert.ok(srv.getMe(devA3y.token).ok)

// A2 a B1 zůstanou nedotčené.
assert.ok(srv.getMe(devA2.token).ok)
assert.ok(srv.getMe(devB1.token).ok)

// Smazání profilu A3 odpojí zbylé zařízení Y.
assert.ok(srv.deleteProfile(famA.token, a3.id).ok)
assert.equal(srv.getMe(devA3y.token).ok, false)

// A2 a B1 stále fungují.
assert.ok(srv.getMe(devA2.token).ok)
assert.ok(srv.getMe(devB1.token).ok)

// Opakování smazání je idempotentní.
assert.ok(srv.deleteProfile(famA.token, a3.id).alreadyDeleted)

// ---------------------------------------------------------------------------
// 5. Po spárování export profilu neobsahuje místní pokusy ani svět.
//    Ověření klientského localStorage je neověřeno do #15 (bez klientského adaptéru).
// ---------------------------------------------------------------------------

// Nový profil a export před spárováním.
const a4 = srv.createProfile(famA.token, { nickname: 'Racek', avatar: 'gull' })
assert.ok(a4.ok)
const expPred = srv.exportProfile(famA.token, a4.id)
assert.ok(expPred.ok)
assert.deepEqual(expPred.world, null)
assert.deepEqual(expPred.observations, [])
assert.deepEqual(expPred.preferences, [])

// Spárování zařízení pro a4.
const pA4 = srv.createPairing(famA.token, a4.id)
const devA4 = srv.redeemPairing(pA4.code)
assert.ok(devA4.ok)

// Export po spárování — žádná lokální data se nepřenesla.
const expPo = srv.exportProfile(famA.token, a4.id)
assert.ok(expPo.ok)
assert.equal(expPo.profile.id, a4.id)
assert.deepEqual(expPo.world, null)
assert.deepEqual(expPo.observations, [])
assert.deepEqual(expPo.preferences, [])

// Export neobsahuje data jiné osoby.
assert.ok(!JSON.stringify(expPo).includes(b1.id))
assert.ok(!JSON.stringify(expPo).includes('Hvězdka'))
// Export neobsahuje párovací kódy ani relace.
assert.ok(!('code' in expPo))
assert.ok(!('token' in expPo))
assert.ok(!('session' in expPo))

// Odvolané zařízení nesmí odeslat herní operaci.
const devA2snap = devA2.token
srv.revokeDevice(famA.token, devA2.deviceId)
assert.equal(srv.submitGameOp(devA2snap, { type: 'chooseRoute' }).status, 401)

console.log('check-identity: všechny scénáře prošly.')
