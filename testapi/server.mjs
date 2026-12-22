// Syntetické testovací API rodin, párování (#13) a světa (#15). Jen v paměti, bez produkčních dat.
// Není součástí webu ani obrazu. Používají ho check-identity.mjs, check-world-transfer.mjs a .cjs.
import { FORMAT, PARTS, parseContent } from '../games/story/world-parts.js'

// ---------------------------------------------------------------------------
// Minimální mock serveru implementující smlouvu API z docs/DATA_MODEL.md
//
// Veřejná odpověď pro nedostupný kód (použitý, expirovaný, zrušený):
//   HTTP 410, bez pole reason — klient nedokáže rozlišit stav kódu (bezpečnost).
//   Interní pole _debug_reason slouží jen pro test a nesmí být součástí odpovědi API.
//
// Omezení počtu pokusů: zaznamenáváme, ale nevynucujeme — budoucí požadavek
//   na produkční server. Mock ověřuje pouze stav kódu, nikoli frekvenční limit.
// ---------------------------------------------------------------------------

function uid() { return Math.random().toString(36).slice(2, 10) }

export class MockServer {
  #families = new Map()   // familyId -> { profiles: Map, devices: Map }
  #parentSessions = new Map()  // token -> familyId
  #deviceSessions = new Map()  // token -> { profileId, familyId, deviceId }
  #pairings = new Map()   // code -> { profileId, familyId, expiresAt, used, canceled }
  #redeemAttempts = new Map()  // code -> počet pokusů (budoucí rate limiting)
  #worlds = new Map()     // profileId -> { parts, conflicts, ops }
  #clock = 0              // ms; advance with tick()

  tick(ms) { this.#clock += ms }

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
    const expiresAt = this.#clock + 5 * 60 * 1000
    this.#pairings.set(code, { profileId, familyId, expiresAt, used: false, canceled: false })
    this.#redeemAttempts.set(code, 0)
    return { ok: true, code, expiresAt }
  }

  // POST /pairings/redeem — nové zařízení; atomické spotřebování kódu.
  // Veřejná odpověď je záměrně jednotná pro všechny typy nedostupnosti (bezpečnost).
  redeemPairing(code) {
    const p = this.#pairings.get(code)
    this.#redeemAttempts.set(code, (this.#redeemAttempts.get(code) ?? 0) + 1)
    if (!p) return { ok: false, status: 410, _debug_reason: 'not_found' }
    if (p.canceled) return { ok: false, status: 410, _debug_reason: 'profile_deleted' }
    if (p.used) return { ok: false, status: 410, _debug_reason: 'already_used' }
    if (this.#clock >= p.expiresAt) return { ok: false, status: 410, _debug_reason: 'expired' }
    const fam = this.#families.get(p.familyId)
    if (fam.profiles.get(p.profileId)?.deleted)
      return { ok: false, status: 410, _debug_reason: 'profile_deleted' }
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
  // Bez přihlašovacích údajů, kódů, tokenů relací ani dat jiného profilu.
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
      world: this.#exportWorld(profileId), observations: [], preferences: [],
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
    this.#worlds.delete(profileId)
    // Odvolat všechna zařízení přiřazená tomuto profilu.
    for (const [deviceId, dev] of fam.devices) {
      if (dev.profileId === profileId) {
        this.#deviceSessions.delete(dev.token)
        fam.devices.delete(deviceId)
      }
    }
    // Zrušit nevyužité párovací kódy (odlišný příznak od „already used").
    for (const [, p] of this.#pairings) {
      if (p.profileId === profileId && p.familyId === familyId && !p.used) p.canceled = true
    }
    return { ok: true }
  }

  // Přístup dětského zařízení. Cílový profil z požadavku se musí shodovat s profilem relace.
  #access(deviceToken, targetProfileId) {
    const sess = this.#deviceSessions.get(deviceToken)
    if (!sess) return { ok: false, status: 401 }
    const profile = this.#families.get(sess.familyId)?.profiles.get(sess.profileId)
    if (!profile || profile.deleted) return { ok: false, status: 410 }
    if (targetProfileId !== undefined && targetProfileId !== sess.profileId)
      return { ok: false, status: 403 }
    return { ok: true, profileId: sess.profileId }
  }

  // Obecná kontrola přístupu herní operace (issue #13). Svět ukládá submitWorldOp.
  submitGameOp(deviceToken, op, targetProfileId) {
    const access = this.#access(deviceToken, targetProfileId)
    return access.ok ? { ok: true, accepted: op } : access
  }

  // --- Svět profilu (issue #15) ---------------------------------------------

  #world(profileId) {
    if (!this.#worlds.has(profileId))
      this.#worlds.set(profileId, { parts: {}, conflicts: new Map(), ops: new Map() })
    return this.#worlds.get(profileId)
  }

  // GET /world — dětské zařízení, jen vlastní profil.
  getWorld(deviceToken) {
    const access = this.#access(deviceToken)
    if (!access.ok) return access
    const { parts } = this.#world(access.profileId)
    return { ok: true, status: 200, profileId: access.profileId, formatVersion: FORMAT, parts: structuredClone(parts) }
  }

  // POST /world/ops — jedna operace nad jednou částí světa.
  // Celé tělo metody je jedna transakce: kontrola revize, zápis i záznam odpovědi.
  submitWorldOp(deviceToken, op) {
    // Profil je v operaci povinný, aby stará fronta nemohla skončit v jiném profilu.
    const access = this.#access(deviceToken, op.profileId ?? null)
    if (!access.ok) return access
    if (typeof op.opId !== 'string' || !op.opId || !Object.hasOwn(PARTS, op.part) ||
        !Number.isSafeInteger(op.baseRevision) || op.baseRevision < 0 || !parseContent(op.part, op.content))
      return { ok: false, status: 422 }
    const world = this.#world(access.profileId)
    op = { ...op, content: parseContent(op.part, op.content) }
    const body = JSON.stringify(op)
    const seen = world.ops.get(op.opId)
    if (seen) return seen.body === body ? structuredClone(seen.response) : { ok: false, status: 422 }
    const response = op.type === 'write' ? this.#write(world, op)
      : op.type === 'resolve' ? this.#resolve(world, op) : { ok: false, status: 422 }
    world.ops.set(op.opId, { body, response: structuredClone(response) })
    return response
  }

  #write(world, op) {
    const now = world.parts[op.part]
    if (now && JSON.stringify(now.content) === JSON.stringify(op.content))
      return { ok: true, status: 200, revision: now.revision, content: now.content }
    if (now && now.revision !== op.baseRevision) {
      const id = uid()
      world.conflicts.set(id, { id, part: op.part, status: 'open', baseRevision: op.baseRevision, content: op.content })
      return { ok: false, status: 409, conflictId: id, revision: now.revision, content: now.content }
    }
    // Prázdný svět přijme i vyšší základ (server po obnově); číslo revize nikdy neklesne.
    const revision = op.baseRevision + 1
    world.parts[op.part] = { revision, content: op.content }
    return { ok: true, status: 200, revision }
  }

  // keep 'mine' zapíše variantu zařízení, 'server' ponechá svět. Odložená varianta zůstává v konfliktu.
  #resolve(world, op) {
    const now = world.parts[op.part]
    const conflict = world.conflicts.get(op.conflictId)
    if (!now || !conflict || conflict.part !== op.part || !['mine', 'server'].includes(op.keep))
      return { ok: false, status: 422 }
    if (conflict.status !== 'open' || now.revision !== op.baseRevision) {
      // Mezitím přibyla novější revize nebo jiné rozhodnutí: znovu se zeptat, variantu uchovat.
      if (conflict.status !== 'open') return this.#write(world, { ...op, baseRevision: -1 })
      conflict.content = op.content
      return { ok: false, status: 409, conflictId: conflict.id, revision: now.revision, content: now.content }
    }
    conflict.status = op.keep
    conflict.content = op.keep === 'mine' ? now.content : op.content
    if (op.keep === 'mine') world.parts[op.part] = { revision: now.revision + 1, content: op.content }
    return { ok: true, status: 200, ...world.parts[op.part] }
  }

  // Pro rodiče i neuplatněné varianty, bez ID operací a zařízení.
  #exportWorld(profileId) {
    const world = this.#worlds.get(profileId)
    if (!world || !Object.keys(world.parts).length) return null
    return structuredClone({ formatVersion: FORMAT, parts: world.parts,
      variants: [...world.conflicts.values()].map(({ part, status, content }) => ({ part, status, content })) })
  }
}
