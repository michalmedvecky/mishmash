// Illustrated pier with lighthouse, workshop and Pip's shelter as one SVG. It needs no WebGL and has no JS animation:
// the story state only sets data-phase, data-route and data-ornament, and home.css draws everything from them.
import { lensIcon } from './icons.js'

export function sceneSVG(label) {
  return `<svg class="hm-scene" viewBox="0 0 640 320" role="img" aria-label="${label}" preserveAspectRatio="xMidYMid slice">
  <defs>
    <linearGradient id="hm-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#17445c"/><stop offset="1" stop-color="#78b9b4"/></linearGradient>
    <radialGradient id="hm-glow"><stop offset="0" stop-color="#fff2b0" stop-opacity=".95"/><stop offset="1" stop-color="#ffd36b" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="640" height="320" fill="url(#hm-sky)"/>
  <g class="hm-sea"><rect y="228" width="640" height="92" fill="#0f5f6c"/><path d="M0 240q40-8 80 0t80 0 80 0 80 0 80 0 80 0 80 0v6H0z" fill="#1a8089"/></g>
  <g class="hm-rock"><path d="M236 236q10-34 84-34t84 34z" fill="#51606a"/><path d="M262 226q58-20 116 0" stroke="#7b8b92" stroke-width="3" fill="none"/></g>

  <g class="hm-shelter" data-place="shelter">
    <path d="M44 232V176l54-40 54 40v56z" fill="#9a6a45"/><path d="M34 180l64-50 64 50z" fill="#c8553d"/>
    <rect x="82" y="196" width="32" height="36" rx="3" fill="#4b2f23"/><rect x="124" y="188" width="18" height="18" rx="2" fill="#ffd9a0" class="hm-window"/>
    <path d="M60 232q-4-14 6-18" stroke="#3d7a45" stroke-width="5" fill="none" stroke-linecap="round"/>
  </g>

  <g class="hm-lighthouse" data-place="lighthouse">
    <g class="hm-beam"><circle cx="320" cy="116" r="74" fill="url(#hm-glow)"/><path d="M320 116L150 60v112zM320 116l170-56v112z" fill="#fff2b0" opacity=".42"/></g>
    <path d="M296 204l10-84h28l10 84z" fill="#f1ece0"/><path d="M299 176h42l-3 16h-36zM305 130h30l-3 16h-24z" fill="#c8553d"/>
    <rect x="298" y="100" width="44" height="18" rx="2" fill="#38505e"/>
    <circle class="hm-lamp" cx="320" cy="110" r="11" fill="#2c3b45"/>
    <g class="hm-installed-lens">${lensIcon(25, 307.5, 97.5)}</g>
    <path d="M296 100l24-26 24 26z" fill="#c8553d"/>
    <rect x="312" y="184" width="16" height="20" rx="8" fill="#4b2f23"/>
  </g>

  <g class="hm-workshop" data-place="workshop">
    <path d="M440 232v-58h130v58z" fill="#7d8b97"/><path d="M430 178l75-42 75 42z" fill="#38505e"/>
    <rect x="474" y="190" width="52" height="42" rx="3" fill="#2c3b45"/>
    <g class="hm-w-flight"><path d="M486 214l22-14 22 14-22 4z" fill="#ffd36b"/><path d="M496 216v8h24v-8" stroke="#ffd36b" stroke-width="3" fill="none"/></g>
    <g class="hm-w-raft"><path d="M484 218h48v8h-48z" fill="#d9a35c"/><path d="M508 196v22M508 198l16 14h-16z" stroke="#f1ece0" stroke-width="3" fill="#f1ece0"/></g>
    <circle cx="552" cy="162" r="8" fill="none" stroke="#ffd36b" stroke-width="3" class="hm-gear"/>
  </g>

  <g class="hm-fog"><ellipse cx="110" cy="190" rx="130" ry="34" fill="#dcecec"/><ellipse cx="220" cy="228" rx="150" ry="26" fill="#dcecec"/><ellipse cx="540" cy="200" rx="110" ry="30" fill="#dcecec"/></g>

  <g class="hm-pier"><rect x="0" y="262" width="640" height="14" fill="#8a5a38"/><path d="M0 276h640v6H0z" fill="#5b3a25"/>
    <g fill="#5b3a25"><rect x="28" y="276" width="8" height="34"/><rect x="150" y="276" width="8" height="34"/><rect x="290" y="276" width="8" height="34"/><rect x="430" y="276" width="8" height="34"/><rect x="570" y="276" width="8" height="34"/></g>
    <g class="hm-windsock"><rect x="600" y="196" width="5" height="68" fill="#e9e1cf"/><path d="M605 200h-4l-36 6v14l36 6h4z" fill="#e8743b"/><path d="M586 203v20M570 205v16" stroke="#fff6d8" stroke-width="5"/></g>
    <g class="hm-mooring"><rect x="588" y="236" width="24" height="26" rx="5" fill="#2c3b45"/><ellipse cx="600" cy="236" rx="16" ry="5" fill="#4a6070"/><path d="M606 240q30 6 14 22-12 10-40 4" stroke="#e8c98a" stroke-width="5" fill="none" stroke-linecap="round"/></g>
  </g>

  <g class="hm-pip"><g class="hm-pip-body">
    <ellipse cx="0" cy="0" rx="15" ry="17" fill="#f1b04c"/><path d="M-4-18l4-8 4 8z" fill="#f1b04c"/>
    <circle cx="-5" cy="-4" r="2.6" fill="#172f40"/><circle cx="5" cy="-4" r="2.6" fill="#172f40"/><path d="M-3 3l3 3 3-3z" fill="#c8553d"/>
    <path class="hm-wing" d="M-14 2q-14-6-12 10 8 0 12-6zM14 2q14-6 12 10-8 0-12-6z" fill="#e0953a"/>
  </g></g>

  <g class="hm-mimo"><image class="hm-mimo-img" x="205" y="212" width="64" height="64" preserveAspectRatio="xMidYMid meet"/></g>
  <g class="hm-bag-lens"><circle cx="262" cy="204" r="13" fill="url(#hm-glow)"/>${lensIcon(24, 250, 192)}</g>
  <g class="hm-amulet"><circle cx="236" cy="246" r="6" fill="#ffd36b"/></g>
</svg>`
}
