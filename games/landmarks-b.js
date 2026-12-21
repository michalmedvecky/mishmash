function garden({ box, cyl, ball, beam, ring }) {
  box(0xc79462, -.16, .08, .50, 1.15, .16, .67)
  for (const z of [.29, .51, .73]) {
    box(0x754027, -.16, .17, z, 1.04, .08, .17)
    for (const x of [-.54, -.28, -.02, .24]) {
      ball(z === .51 ? 0xf6a428 : 0xe94c39, x, .234, z, .065, .065, .064)
      ball(0x58a83b, x - .036, .279, z, .065, .032, .044)
      ball(0x84cd47, x + .036, .28, z, .062, .026, .041)
    }
  }
  box(0x398ea8, .15, .035, -.22, 1.65, .07, .48)
  box(0x39cedd, .15, .077, -.22, 1.57, .025, .32)
  for (const x of [-.47, -.16, .27, .73]) {
    box(0x9de9ed, x, .095, -.31, .17, .01, .024)
  }
  for (const x of [.24, .81]) {
    beam(0x885031, [x, 0, -.62], [x, .73, -.25], .066, 6)
    beam(0x885031, [x, 0, .04], [x, .73, -.25], .066, 6)
  }
  beam(0xb9a089, [.14, .72, -.24], [.9, .72, -.24], .085)
  for (const x of [.37, .68]) {
    ring(0xb76132, x, .72, -.24, .50, .045, 0, Math.PI / 2)
  }
  for (let i = 0; i < 10; i++) {
    const angle = i * Math.PI / 5
    const dy = Math.cos(angle)
    const dz = Math.sin(angle)
    beam(0xce8449, [.53, .72, -.24], [.53, .72 + dy * .49, -.24 + dz * .49], .037, 6)
    box(0xe5a25e, .53, .72 + dy * .48, -.24 + dz * .48, .39, .15, .065, angle)
  }
}

function postOffice({ box, cyl }) {
  box(0xbda280, -.18, .07, -.05, 1.39, .14, 1.25)
  box(0x38bcb8, -.18, .57, -.10, 1.26, 1, .95)
  box(0x156c77, -.18, .20, -.10, 1.32, .16, 1)
  box(0x146274, -.18, 1.09, -.10, 1.44, .17, 1.10)
  box(0x237e86, -.18, 1.19, -.10, 1.32, .09, 1.02)
  box(0xf5c875, -.57, .52, .384, .30, .68, .055)
  box(0xaf6b43, -.57, .49, .418, .22, .58, .04)
  box(0xe9ba57, -.49, .49, .444, .047, .047, .021)
  box(0xffe6ad, .03, .66, .39, .53, .34, .06)
  box(0x255e71, .03, .66, .427, .43, .24, .028)
  box(0xffe6ad, -.18, .48, .437, .57, .06, .12)
  box(0xffe6ad, .462, .66, -.12, .06, .41, .47)
  box(0x255e71, .499, .66, -.12, .03, .31, .37)
  for (const z of [-.13, .065]) {
    box(0xffdc8c, -.18, 1.51, z, .68, .44, .055)
    const face = z > 0 ? z + .032 : z - .032
    box(0xc97f47, -.32, 1.53, face, .36, .023, .013, 0, 0, -.55)
    box(0xc97f47, -.04, 1.53, face, .36, .023, .013, 0, 0, .55)
  }
  cyl(0xa87243, .71, .27, .47, .052, .08, .54, 8)
  box(0xbe3c38, .71, .55, .47, .32, .29, .28)
  box(0xf2634e, .71, .705, .47, .38, .065, .32)
  box(0x632e33, .71, .608, .617, .22, .044, .017)
  box(0xffd877, .71, .512, .62, .096, .052, .015)
}

function raft({ box, cyl, beam, ring }) {
  cyl(0x338eb1, 0, .045, 0, 1.18, 1.13, .09, 21)
  cyl(0x55c9d2, 0, .094, 0, 1.10, 1.14, .022, 21)
  for (const [x, z] of [[-.85, .27], [.64, .62], [-.62, -.58], [.75, -.43]]) {
    box(0xa4e4e6, x, .109, z, .24, .01, .037, 0, -.34)
  }
  for (const x of [-.50, -.30, -.10, .10, .30, .50]) {
    cyl(0x9a542d, x, .18, 0, .108, .108, 1.57, 8, Math.PI / 2)
    for (const z of [-.58, .58]) {
      ring(0xdfbc79, x, .18, z, .108, .014)
    }
  }
  for (const z of [-.54, .54]) box(0xd69b5a, 0, .287, z, 1.22, .09, .12)
  beam(0x6a462f, [-.12, .24, 0], [-.12, 1.89, 0], .052)
  beam(0xa27341, [-.56, 1.68, -.055], [.52, 1.68, -.055], .034)
  beam(0xa27341, [-.56, .92, .075], [.52, .92, .075], .028)
  for (const [i, color] of [0xe4764c, 0xffd584, 0xe4764c, 0xffd584, 0xe4764c].entries()) {
    const x = -.45 + i * .216
    const z = .105 - .036 * (i - 2) ** 2
    box(color, x, 1.30, z, .22, .75, .035, -.20, .09 * (i - 2))
  }
  for (const [x, z, color] of [[-.36, .37, 0xbf7441], [.28, .36, 0xe6a45a], [.30, -.38, 0xab7849]]) {
    box(color, x, .40, z, .32, .27, .30)
    for (const offset of [-.10, .10]) box(0x875333, x + offset, .407, z, .043, .29, .316)
  }
  beam(0xaf7941, [-.50, .33, .54], [-.80, .16, -.28], .036)
  box(0xd6a259, -.80, .16, -.30, .19, .057, .32, .15, .30)
}

function windmill({ box, cyl, beam }) {
  cyl(0xd1a073, 0, .08, 0, .65, .72, .16, 10)
  cyl(0xf4cb8d, 0, .72, 0, .43, .60, 1.26, 10)
  cyl(0xc4915b, 0, 1.36, 0, .49, .48, .13, 10)
  cyl(0xa6673b, 0, 1.56, 0, .045, .55, .32, 10)
  box(0xa36341, 0, .29, .548, .27, .38, .105)
  box(0x694234, 0, .28, .606, .19, .33, .025)
  box(0xd7b079, 0, .09, .68, .37, .14, .23)
  for (const x of [-.32, .32]) {
    box(0xab7948, x, .60, .435, .11, .13, .06)
  }
  const hubY = 1.065
  const hubZ = .66
  beam(0x7d492e, [0, hubY, .25], [0, hubY, .78], .097)
  for (let i = 0; i < 4; i++) {
    const angle = .62 + i * Math.PI / 2
    const dx = Math.sin(angle)
    const dy = Math.cos(angle)
    const center = [dx * .63 + dy * .092, hubY + dy * .63 - dx * .092]
    beam(0x80502e, [0, hubY, hubZ], [dx * .93, hubY + dy * .93, hubZ], .032, 6)
    box(0xffe4a8, ...center, hubZ, .19, .48, .032, 0, 0, -angle)
    for (const offset of [-.19, .19]) {
      box(0xa46e40, center[0] + dx * offset, center[1] + dy * offset, hubZ + .022, .205, .037, .025, 0, 0, -angle)
    }
  }
}

function lighthouse({ box, cyl, ball, beam, ring }) {
  const x = -.34
  const z = -.16
  const bands = [
    [0xf8e8d1, .11, .30, .34, .22],
    [0xe95643, .36, .28, .30, .28],
    [0xffeddb, .64, .255, .28, .28],
    [0xe95643, .92, .23, .255, .28],
    [0xffeddb, 1.20, .217, .23, .28],
  ]
  for (const [color, y, top, bottom, height] of bands) {
    cyl(color, x, y, z, top, bottom, height)
  }
  cyl(0xc7483e, x, 1.36, z, .33, .25, .085)
  cyl(0x487b88, x, 1.54, z, .185, .19, .32)
  cyl(0xf3cb72, x, 1.545, z, .192, .198, .18)
  for (let i = 0; i < 8; i++) {
    const angle = i * Math.PI / 4
    const dx = Math.cos(angle)
    const dz = Math.sin(angle)
    beam(0x734341, [x + dx * .194, 1.40, z + dz * .194], [x + dx * .194, 1.71, z + dz * .194], .016, 5)
    beam(0xc7483e, [x + dx * .298, 1.39, z + dz * .298], [x + dx * .298, 1.49, z + dz * .298], .013, 5)
  }
  ring(0xc7483e, x, 1.49, z, .30, .016, Math.PI / 2)
  cyl(0xa83634, x, 1.79, z, .05, .28, .22, 12)
  ball(0xf4c55f, x, 1.920, z, .029)
  box(0xffe4bc, .43, .28, .17, .66, .56, .66)
  box(0xb74d3e, .27, .60, .17, .41, .10, .76, 0, 0, .52)
  box(0xd55b44, .59, .60, .17, .41, .10, .76, 0, 0, -.52)
  box(0xad543d, .58, .77, -.01, .12, .23, .13)
  box(0x306171, .42, .20, .515, .18, .37, .054)
  box(0x558d97, .771, .37, .22, .049, .18, .19)
  box(0xecc087, .39, .04, .62, .43, .08, .22)
}

const landmarks = { water: garden, post: postOffice, raft, wind: windmill, island: lighthouse }

export function landmarkB(id, kit) {
  landmarks[id]?.(kit)
}
