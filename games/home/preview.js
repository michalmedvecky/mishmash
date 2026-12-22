import { homeView } from './home.js'

const chapter = await (await fetch('../content/lighthouse.json')).json()
const $ = (id) => document.getElementById(id)
const fromHash = new URLSearchParams(location.hash.slice(1))
for (const id of ['phase', 'route', 'locale', 'result']) if (fromHash.get(id) !== null) $(id).value = fromHash.get(id)
$('interrupted').checked = fromHash.get('interrupted') === '1'

const needsRoute = (phase) => ['route', 'lens', 'home'].includes(phase)
const stateNow = () => ({ version: 1, revision: 0, quest: 'beacon', phase: $('phase').value, route: needsRoute($('phase').value) ? $('route').value : null,
  activeRun: null, lens: $('phase').value === 'lens' ? 1 : 0, lastApplied: null, assisted: false })
let view
const draw = () => {
  if (!view || view.locale !== $('locale').value) {
    view = { locale: $('locale').value, ...homeView($('root'), { chapter, state: stateNow(), locale: $('locale').value, onIntent: (intent) => { $('last').textContent = JSON.stringify(intent) } }) }
  }
  view.update(stateNow(), { result: $('result').value || undefined, interrupted: $('interrupted').checked })
}
$('controls').addEventListener('input', draw)
draw()
