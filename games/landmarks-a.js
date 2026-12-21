export function landmarkA(id, kit) {
  const {box, cyl, ball, beam, ring} = kit;
  const wood = '#975329', darkWood = '#663620', plank = '#cf8c47';
  const brass = '#ffc347', gold = '#e88e22', shade = '#855024';
  const iron = '#3a4653', red = '#e94932', orange = '#ff8529';
  const cream = '#fff2bb';
  const horizontal = Math.PI / 2;

  if (id === 'flight') {
    box('#52515a', 0, .04, 0, .56, .08, 2.15);
    for (const z of [-.85, -.46, -.06, .34, .74]) {
      box(cream, 0, .085, z, .045, .008, .22);
    }
    for (const x of [-.23, .23]) {
      box('#d7d2c2', x, .086, 0, .021, .01, 2.05);
    }
    ball(orange, 0, .63, -.04, .20, .19, .65);
    ball(red, 0, .62, -.46, .10, .12, .38);
    ball(iron, 0, .77, -.15, .12, .09, .16);
    ball('#9fdef3', 0, .77, .01, .13, .12, .055);
    box(red, 0, .99, .09, 1.77, .077, .37);
    box(orange, 0, .53, .05, 1.63, .075, .34);
    box(red, 0, .65, -.63, .64, .063, .24);
    box(orange, 0, .785, -.66, .067, .28, .23, -.25);
    for (const side of [-1, 1]) {
      box(cream, side * .65, 1.03, .09, .13, .012, .36);
      box(cream, side * .61, .57, .05, .13, .012, .33);
      for (const z of [-.03, .20]) {
        beam(wood, [side * .67, .56, z], [side * .74, .96, z + .04], .024);
      }
      beam(iron, [0, .51, .22], [side * .25, .26, .26], .035);
      cyl(iron, side * .27, .23, .26, .12, .12, .065, 12, 0, 0, horizontal);
      cyl(cream, side * .31, .23, .26, .049, .049, .016, 10, 0, 0, horizontal);
    }
    cyl(brass, 0, .62, .55, .136, .16, .15, 12, horizontal);
    box(darkWood, 0, .62, .66, .065, .59, .038, 0, 0, -.54);
    ball(cream, 0, .62, .682, .067, .067, .04);
  }

  if (id === 'echo') {
    box(darkWood, 0, .115, 0, 1.52, .23, 1.13);
    box(wood, 0, .27, 0, 1.4, .18, 1.02);
    box(plank, 0, .373, 0, 1.49, .065, 1.1);
    box(brass, 0, .24, .52, .53, .14, .025);
    for (const x of [-.15, 0, .15]) box(shade, x, .24, .538, .038, .081, .012);
    cyl(iron, -.16, .432, .05, .45, .45, .056, 24);
    ring('#68626f', -.16, .462, .05, .34, .011, horizontal);
    ring('#68626f', -.16, .463, .05, .27, .009, horizontal);
    cyl(red, -.16, .467, .05, .14, .14, .014, 14);
    ball(brass, -.16, .492, .05, .034);
    beam(gold, [.47, .40, .1], [.47, .62, .1], .045);
    beam(gold, [.47, .62, .1], [.16, .53, .18], .029);
    ball(brass, .16, .51, .18, .07, .034, .065);

    const bell = [
      {y: .40, z: -.39, radius: .108},
      {y: .63, z: -.36, radius: .106},
      {y: .85, z: -.24, radius: .140},
      {y: 1.05, z: -.06, radius: .216},
      {y: 1.22, z: .12, radius: .357},
      {y: 1.36, z: .28, radius: .49},
    ];
    for (let i = 1; i < bell.length; i++) {
      const bottom = bell[i - 1], top = bell[i];
      const rise = top.y - bottom.y, reach = top.z - bottom.z;
      cyl(i % 2 ? brass : gold, .2, (top.y + bottom.y) / 2,
        (top.z + bottom.z) / 2, top.radius, bottom.radius,
        Math.hypot(rise, reach) + .008, 12, Math.atan2(reach, rise));
    }
    const rim = bell.at(-1), tilt = Math.atan2(.16, .14);
    cyl(shade, .2, rim.y + .006, rim.z + .007, .474, .474, .016, 12, tilt);
    ring(brass, .2, rim.y, rim.z, .488, .034, tilt + horizontal);
    ball('#b86e28', .2, rim.y + .024, rim.z + .028, .14, .073, .12);
  }

  if (id === 'marble') {
    const track = [
      [-.87, 1.38, -.46], [-.40, 1.28, -.66], [.10, 1.15, -.64],
      [.65, 1.02, -.56], [.93, .86, -.26], [.75, .70, .10],
      [.32, .59, .23], [-.21, .53, .12], [-.65, .44, .23],
      [-.83, .34, .56], [-.52, .24, .75], [-.09, .16, .75], [.37, .13, .58],
    ];
    for (let i = 0; i < track.length; i++) {
      const [x, y, z] = track[i];
      if (i % 2 === 0) {
        box(darkWood, x, (y - .04) / 2, z, .084, y - .04, .084);
        box(wood, x, .05, z, .18, .10, .18);
        if (y > .4) beam(wood, [x, y - .05, z], [x * .79, .08, z * .68], .025);
      }
      if (i === 0) continue;
      const [px, py, pz] = track[i - 1];
      const dx = x - px, dz = z - pz, width = Math.hypot(dx, dz);
      const ox = -.115 * dz / width, oz = .115 * dx / width;
      for (const side of [-1, 1]) {
        beam(red, [px + side * ox, py, pz + side * oz],
          [x + side * ox, y, z + side * oz], .034);
        ball(red, x + side * ox, y, z + side * oz, .039);
      }
      beam(darkWood, [x - ox, y - .055, z - oz], [x + ox, y - .055, z + oz], .027);
      beam('#ffad43', [px, py - .037, pz], [x, y - .037, z], .054);
    }
    for (const [i, color] of [[1, '#18bee7'], [4, '#ffd33d'], [9, '#b46cf3']]) {
      const [x, y, z] = track[i];
      ball(color, x, y + .087, z, .083);
      ball('#ffefd5', x - .027, y + .133, z + .04, .022);
    }
  }

  if (id === 'colors') {
    cyl('#633f73', 0, .08, 0, .92, 1, .16, 10);
    cyl('#9564a8', 0, .2, 0, .86, .92, .08, 10);
    for (const [x, z, height, size, liquid, glass] of [
      [-.49, .13, .24, .28, '#ea2475', '#ff96cd'],
      [.47, .19, .21, .3, '#19c9ef', '#8cf1fa'],
      [.03, -.36, .44, .34, '#8cd827', '#defa78'],
    ]) {
      cyl('#583858', x, height - .015, z, size * 1.03, size * 1.13, .09);
      ring(brass, x, height + .029, z, size * .82, .027, horizontal);
      ball(glass, x, height + size, z, size, size, size);
      cyl(liquid, x, height + size * .91, z, size * .985, size * .81, size * .73, 16);
      cyl(glass, x, height + size * 2.17, z, size * .44, size * .35, size * .71);
      ring(glass, x, height + size * 2.5, z, size * .43, .031, horizontal);
      cyl(wood, x, height + size * 2.62, z, size * .35, size * .29, .071);
      ball('#fff7e2', x - size * .45, height + size * 1.48, z + size * .73,
        size * .16, size * .27, size * .11);
      ball('#fff7e2', x + size * .42, height + size * .86, z + size * .88, size * .09);
    }
    box(brass, 0, .115, .846, .36, .12, .054);
    box('#744a81', 0, .119, .877, .23, .052, .017);
  }

  if (id === 'bridge') {
    const deck = x => .20 + .49 * (1 - (x / 1.05) ** 2);
    box('#359bbb', 0, .024, 0, .63, .045, 2.29);
    for (const [x, z, size] of [
      [-.27, -.89, .14], [.28, -.75, .16], [.31, -.38, .13],
      [-.28, .53, .16], [.29, .77, .15], [-.28, .98, .13],
    ]) {
      ball('#7a8290', x, .055, z, size, size * .7, size * .82);
    }
    for (const [x, z] of [[-.08, -.89], [.14, -.6], [0, .61], [-.1, .84], [.13, 1]]) {
      box('#8ce8e7', x, .052, z, .025, .009, .18, 0, -.20);
    }
    const count = 14;
    for (let i = 0; i <= count; i++) {
      const x = -1.05 + 2.1 * i / count;
      box(i % 3 ? plank : '#dfa662', x, deck(x), 0, .15, .088, .76,
        0, 0, Math.atan(-.98 * x / 1.05 ** 2));
      if (i === 0) continue;
      const prior = x - 2.1 / count;
      for (const z of [-.33, .33]) {
        beam(darkWood, [prior, deck(prior) - .065, z], [x, deck(x) - .065, z], .061);
        beam(wood, [prior, deck(prior) + .30, z], [x, deck(x) + .30, z], .041);
      }
    }
    for (const x of [-1.03, -.60, -.20, .20, .60, 1.03]) {
      for (const z of [-.33, .33]) {
        box(wood, x, deck(x) + .15, z, .075, .385, .075);
        ball(plank, x, deck(x) + .36, z, .053);
      }
    }
    for (const x of [-.77, .77]) {
      for (const z of [-.33, .33]) {
        beam(darkWood, [x, .06, z], [x, deck(x) - .09, z], .053);
        beam(wood, [x, .10, z], [x * .46, deck(x * .46) - .13, z], .036);
      }
    }
  }
}
