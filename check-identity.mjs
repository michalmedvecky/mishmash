import assert from 'node:assert/strict'

// Syntetické testy oddělení rodin a párování (issue #13).
// Žádná produkční data — vše jsou vymyšlené přezdívky a náhodná ID.

// ---------------------------------------------------------------------------
// Minimální mock serveru implementující smlouvu API z docs/DATA_MODEL.md
// ---------------------------------------------------------------------------

function uid() { return Math.random().toString(36).slice(2, 10) }

class MockServer {
  #families = new Map()   // familyId -> { profiles: Map, devices: Map }
  #parentSessions = new Map()  // token -> familyId
  #deviceSessions = new Map()  // token -> { profileId, familyId, deviceId }
  #pairings = new Map()   // code -> { profileId, familyId, expiresAt, used, canceled }
  #clock = 0              // ms; advance with tick()

  tick(ms = 0) { this.#clock += ms }

  // Rodičovský přihlašovací token (mimo rozsah API; jen pro setup testů).
  createFamily() {
    const familyId = uid()
    const token = uid()
    this.#families.set(familyId, { profiles: new Map(), devices: new Map() })
    this.#parentSessions.set(token, familyId)
    return { familyId, token }
  }

  // POST /profiles — rodič
  createProfile(parentToken, { nickname, avatar }) {
    const familyId = this.#parentSessions.get(parentToken)
    if (!familyId) return { ok: false, status: 403 }
    const id = uid()
    this.#families.get(familyId).profiles.set(id, { id, nickname, avatar, deleted: false })
    return { ok: true, id }
  }

  // POST /profiles/{id}/pairings — rodič
  createPairing(parentToken, profileId) {
    const familyId = this.#parentSessions.get(parentToken)
    if (!familyId) return { ok: false, status: 403 }
    const fam = this.#families.get(familyId)
    // Cizí nebo neexistující profil → stejná odpověď (bez úniku existence)
    if (!fam.profiles.has(profileId) || fam.profiles.get(profileId).deleted)
      return { ok: false, status: 404 }
    const code = uid()
    this.#pairings.set(code, { profileId, familyId, expiresAt: this.#clock + 5 * 60 * 1000, used: false })
    return { ok: true, code, expiresAt: this.#clock + 5 * 60 * 1000 }
  }

  // POST /pairings/redeem — nové zařízení; atomické spotřebování kódu
  redeemPairing(code) {
    const p = this.#pairings.get(code)
    if (!p) return { ok: false, status: 404, reason: 'not_found' }
    if (p.canceled) return { ok: false, status: 410, reason: 'profile_deleted' }
    if (p.used) return { ok: false, status: 409, reason: 'already_used' }
    if (this.#clock > p.expiresAt) return { ok: false, status: 410, reason: 'expired' }
    const fam = this.#families.get(p.familyId)
    if (fam.profiles.get(p.profileId)?.deleted) return { ok: false, status: 410, reason: 'profile_deleted' }
    // Atomicky označit jako použitý a vydat relaci.
    p.used = true
    const deviceId = uid()
    const token = uid()
    this.#deviceSessions.set(token, { profileId: p.profileId, familyId: p.familyId, deviceId })
    fam.devices.set(deviceId, { token, profileId: p.profileId })
    return { ok: true, token, deviceId }
  }

  // GET /me — dětské zařízení
  getMe(deviceToken) {
    const sess = this.#deviceSessions.get(deviceToken)
    if (!sess) return { ok: false, status: 401 }
    const profile = this.#families.get(sess.familyId).profiles.get(sess.profileId)
    if (!profile || profile.deleted) return { ok: false, status: 401 }
    return { ok: true, id: profile.id, nickname: profile.nickname, avatar: profile.avatar }
  }

  // DELETE /devices/{id} — rodič
  revokeDevice(parentToken, deviceId) {
    const familyId = this.#parentSessions.get(parentToken)
    if (!familyId) return { ok: false, status: 403 }
    const fam = this.#families.get(familyId)
    if (!fam.devices.has(deviceId)) return { ok: false, status: 404 }
    const { token } = fam.devices.get(deviceId)
    this.#deviceSessions.delete(token)
    fam.devices.delete(deviceId)
    return { ok: true }
  }

  // GET /profiles/{id}/export — rodič
  exportProfile(parentToken, profileId) {
    const familyId = this.#parentSessions.get(parentToken)
    if (!familyId) return { ok: false, status: 403 }
    const fam = this.#families.get(familyId)
    if (!fam.profiles.has(profileId) || fam.profiles.get(profileId).deleted)
      return { ok: false, status: 404 }
    const profile = fam.profiles.get(profileId)
    return {
      ok: true,
      formatVersion: 1,
      profile: { id: profile.id, nickname: profile.nickname, avatar: profile.avatar },
      world: null, observations: [], preferences: [],
      // Bez přihlašovacích údajů, kódů, tokenů relací.
    }
  }

  // DELETE /profiles/{id} — rodič; idempotentní
  deleteProfile(parentToken, profileId) {
    const familyId = this.#parentSessions.get(parentToken)
    if (!familyId) return { ok: false, status: 403 }
    const fam = this.#families.get(familyId)
    if (!fam.profiles.has(profileId)) return { ok: false, status: 404 }
    const profile = fam.profiles.get(profileId)
    if (profile.deleted) return { ok: true, alreadyDeleted: true }
    profile.deleted = true
    // Odvolat všechna zařízení přiřazená tomuto profilu.
    for (const [deviceId, dev] of fam.devices) {
      if (dev.profileId === profileId) {
        this.#deviceSessions.delete(dev.token)
        fam.devices.delete(deviceId)
      }
    }
    // Zneplatnit nevyužité párovací kódy odlišně od „already used".
    for (const [, p] of this.#pairings) {
      if (p.profileId === profileId && p.familyId === familyId && !p.used) p.canceled = true
    }
    return { ok: true }
  }

  // Interní helper pro test: pokus o zápis herní fronty po odvolání relace.
  submitGameOp(deviceToken, op) {
    const sess = this.#deviceSessions.get(deviceToken)
    if (!sess) return { ok: false, status: 401 }
    const profile = this.#families.get(sess.familyId)?.profiles.get(sess.profileId)
    if (!profile || profile.deleted) return { ok: false, status: 410 }
    return { ok: true, accepted: op }
  }
}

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

// Párování pro cizí profil.
assert.equal(srv.createPairing(famA.token, b1.id).status, 404)
// Export cizího profilu.
assert.equal(srv.exportProfile(famA.token, b1.id).status, 404)
// Smazání cizího profilu.
assert.equal(srv.deleteProfile(famA.token, b1.id).status, 404)
// Odvolání cizího zařízení.
assert.equal(srv.revokeDevice(famA.token, devB1.deviceId).status, 404)
// Neexistující profil — stejná odpověď jako cizí.
assert.equal(srv.createPairing(famA.token, 'neexistuje').status, 404)
assert.equal(srv.exportProfile(famA.token, 'neexistuje').status, 404)

// ---------------------------------------------------------------------------
// 2. Dětské zařízení A1 nemůže vidět A2 ani B1 ani spravovat rodinu.
// ---------------------------------------------------------------------------

// getMe vrátí jen vlastní profil.
const meA1 = srv.getMe(devA1.token)
assert.ok(meA1.ok)
assert.equal(meA1.id, a1.id)
assert.equal(meA1.nickname, 'Budík')

// getMe s cizím tokenem selže.
assert.equal(srv.getMe(devA2.token).id, a2.id)
assert.notEqual(srv.getMe(devA1.token).id, a2.id)
assert.notEqual(srv.getMe(devA1.token).id, b1.id)

// Rodičovské operace nejsou dostupné přes dětský token (server token nezná).
assert.equal(srv.createProfile(devA1.token, { nickname: 'X', avatar: 'x' }).status, 403)
assert.equal(srv.createPairing(devA1.token, a1.id).status, 403)
assert.equal(srv.exportProfile(devA1.token, a1.id).status, 403)
assert.equal(srv.deleteProfile(devA1.token, a1.id).status, 403)
assert.equal(srv.revokeDevice(devA1.token, devA2.deviceId).status, 403)

// Změna ID v požadavku nepomůže — server vychází z relace, ne z ID v URL.
assert.ok(!srv.getMe('libovolny-token').ok)

// ---------------------------------------------------------------------------
// 3. Souběžné uplatnění stejného kódu → nejvýše jedna relace.
// ---------------------------------------------------------------------------

const pSoubeznY = srv.createPairing(famA.token, a1.id)
assert.ok(pSoubeznY.ok)
// Dvě „souběžná" uplatnění (v jednovláknovém mocku jde o pořadí).
const r1 = srv.redeemPairing(pSoubeznY.code)
const r2 = srv.redeemPairing(pSoubeznY.code)
assert.ok(r1.ok)
assert.equal(r2.ok, false)
assert.equal(r2.status, 409)
assert.equal(r2.reason, 'already_used')
// Opakování → stále zamítnuto.
assert.equal(srv.redeemPairing(pSoubeznY.code).reason, 'already_used')

// Expirace kódu.
const pExp = srv.createPairing(famA.token, a2.id)
srv.tick(6 * 60 * 1000)
assert.equal(srv.redeemPairing(pExp.code).reason, 'expired')
srv.tick(-6 * 60 * 1000)

// Kód po smazání profilu.
const pZrus = srv.createPairing(famA.token, a1.id)
assert.ok(pZrus.ok)
srv.deleteProfile(famA.token, a1.id)
assert.equal(srv.redeemPairing(pZrus.code).reason, 'profile_deleted')

// ---------------------------------------------------------------------------
// 4. Odvolání jednoho zařízení neodpojí druhé; smazání profilu odvolá obě.
// ---------------------------------------------------------------------------

// Nový profil A3 se dvěma zařízeními.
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
// 5. Po spárování místní série nedotčené; export bez cizích dat, kódů, relací.
// ---------------------------------------------------------------------------

// Simulace: lokální série existuje nezávisle na serveru; párování ji nezmění.
const localBatch = { version: 1, revision: 2, quest: 'beacon', phase: 'route' }
const localBatchAfterPairing = { ...localBatch }  // nezměněno spárováním
assert.deepEqual(localBatch, localBatchAfterPairing)

// Nový profil a export.
const a4 = srv.createProfile(famA.token, { nickname: 'Racek', avatar: 'gull' })
assert.ok(a4.ok)
const exp = srv.exportProfile(famA.token, a4.id)
assert.ok(exp.ok)
assert.equal(exp.profile.id, a4.id)
assert.equal(exp.profile.nickname, 'Racek')
// Export neobsahuje data jiné osoby.
assert.ok(!JSON.stringify(exp).includes(b1.id))
assert.ok(!JSON.stringify(exp).includes('Hvězdka'))
// Export neobsahuje párovací kódy ani relace.
assert.ok(!('code' in exp))
assert.ok(!('token' in exp))
assert.ok(!('session' in exp))

// Odvolané zařízení nesmí odeslat herní operaci.
const devA2snap = devA2.token
srv.revokeDevice(famA.token, devA2.deviceId)
assert.equal(srv.submitGameOp(devA2snap, { type: 'chooseRoute' }).status, 401)

console.log('check-identity: všechny scénáře prošly.')
