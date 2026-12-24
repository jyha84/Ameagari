import * as T from 'three';

// Local +Z is forward. When looking towards +Z the driver's right is -X.
export function cabin(tools, kei) {
  const {
    group,
    put,
    plane,
    b,
    round,
    ring,
    quad,
    path,
    cyl,
    tube,
    xf,
    canvas,
    unlit,
    finish,
    matte,
    steel,
    chrome,
    ink,
    glow,
  } = tools;
  const pi = Math.PI,
    both = [-1, 1],
    W = kei ? 0.655 : 0.813;
  const graphite = 0x26272c,
    metal = 0xa2a0a2,
    deep = 0x101318,
    coal = 0x35363a;
  const leather = kei ? 0x978476 : 0x864b37,
    insert = kei ? 0xc6b7a1 : 0xa55637,
    stitch = kei ? 0xe4d5bf : 0xe49c70;
  const seatX = kei ? 0.326 : 0.397,
    seatY = kei ? 0.619 : 0.413,
    seatZ = kei ? 0.148 : -0.312;
  const wheelX = -seatX,
    wheelY = kei ? 1.008 : 0.841,
    wheelZ = kei ? 0.805 : 0.339;
  const dashY = kei ? 0.979 : 0.869,
    dashZ = kei ? 1.087 : 0.652;
  const lamp = unlit(1.51);
  const fabric = finish(0.8, 0, { envMapIntensity: 0.13 });
  const hide = finish(0.58, 0.045, { envMapIntensity: 0.26 });
  const satin = finish(0.34, 0.43, { envMapIntensity: 0.7 });
  const wood = finish(0.38, 0.146);
  for (const m of [fabric, hide, wood]) {
    m.customProgramCacheKey = () => 'cabinGrain' + (m === fabric ? 'T' : m === wood ? 'W' : 'L');
    m.onBeforeCompile = (sh) => {
      sh.fragmentShader = sh.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
       vec3 p=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
       float grain=fract(52.982*fract(dot(floor(p*811.),vec3(.06711056,.00583715,.07741))));
       float occ=smoothstep(.36,1.32,p.y);
       float key=1.-smoothstep(.55,1.55,abs(p.z-5.44));
       outgoingLight*=.51+.3*occ;
       outgoingLight+=diffuseColor.rgb*(vec3(.079,.057,.041)+vec3(.135,.074,.032)*key)*occ;
       outgoingLight*=1.+(grain-.5)*${m === fabric ? '.21' : '.105'}*(1.-smoothstep(.47,1.7,length(vViewPosition)));
       ${m === wood ? 'outgoingLight*=.89+.11*sin(p.y*1364.+sin(36.*p.x+13.*p.z)*1.5);' : ''}
       #include <opaque_fragment>`,
      );
    };
  }
  const slat = (x, y, z, w, h, d, r, col, mat, angle = 0) => round(x, y, z, w, h, d, r, col, mat, angle);
  function seat(x, z, back = false) {
    const y = seatY + (back ? 0.023 : 0),
      w = kei ? 0.504 : 0.559;

    slat(x, y - 0.115, z + 0.181, w, 0.196, 0.451, 0.047, graphite, hide);
    slat(x, y + 0.014, z + 0.211, w, 0.132, 0.454, 0.06, leather, fabric, 0.045);
    slat(x, y + 0.069, z + 0.211, w * 0.634, 0.044, 0.37, 0.021, insert, fabric, 0.04);
    slat(x, y + 0.337, z - 0.034, w, 0.555, 0.148, 0.065, leather, fabric, -0.144);
    slat(x, y + 0.335, z + 0.042, w * 0.627, 0.488, 0.065, 0.031, insert, fabric, -0.143);
    for (let k = 0; k < 6; k++) {
      const yy = y + 0.148 + 0.067 * k;
      const zz = z + 0.102 - 0.144 * (yy - y - 0.148);
      if (kei) b(x, yy, zz - 0.002, 0.289, 0.002, 0.004, leather, fabric, -0.142);
      else
        for (let d of both)
          tube([x, yy, zz], [x + 0.148 * d, yy + 0.05, zz - 0.007], 0.0016, leather, fabric, 4);
    }
    for (let i of both) {
      slat(x + i * w * 0.38, y + 0.342, z + 0.034, w * 0.236, 0.511, 0.174, 0.059, leather, hide, -0.133);
      slat(x + i * w * 0.39, y + 0.072, z + 0.234, w * 0.203, 0.101, 0.413, 0.046, leather, hide, 0.044);
      tube(
        [x + i * w * 0.312, y + 0.142, z + 0.133],
        [x + i * w * 0.312, y + 0.565, z + 0.078],
        0.002,
        stitch,
        fabric,
      );
      cyl(x + i * 0.063, y + 0.631, z - 0.072, 0.007, 0.121, metal, satin);
    }
    slat(x, y + 0.723, z - 0.068, 0.258, 0.192, 0.144, 0.056, leather, hide, 0.068);
    slat(x, y + 0.723, z - 0.002, 0.209, 0.146, 0.032, 0.016, insert, fabric, 0.068);
    if (!back) {
      slat(x, y + 0.255, z - 0.145, 0.342, 0.25, 0.036, 0.017, leather, hide, -0.143);
      tube([x - 0.155, y + 0.38, z - 0.169], [x + 0.155, y + 0.38, z - 0.169], 0.004, stitch, hide);
      let inward = x - Math.sign(x) * w * 0.55;
      slat(inward, y + 0.094, z + 0.089, 0.044, 0.092, 0.067, 0.014, deep, matte);
      b(inward, y + 0.143, z + 0.09, 0.037, 0.009, 0.04, 0xc92124, ink);
    }
  }
  const rearZ = kei ? -0.799 : -1.109;
  for (let i of both) {
    seat(i * seatX, seatZ);
    seat(i * seatX, rearZ, true);
  }
  // Rear bench, parcel shelf and two-tone door inserts with belt hardware.
  slat(0, seatY + 0.322, rearZ - 0.055, 0.349, 0.569, 0.157, 0.067, leather, fabric, -0.125);
  slat(0, seatY + 0.01, rearZ + 0.16, 0.361, 0.136, 0.444, 0.057, leather, fabric);
  slat(
    0,
    kei ? 0.969 : 0.927,
    kei ? -1.258 : -1.36,
    W * 2,
    0.087,
    kei ? 0.698 : 0.579,
    0.036,
    coal,
    fabric,
  );
  b(0, 0.317, -0.103, W * 2, 0.129, 2.52, deep, fabric);
  for (let side of both) {
    const x = side * (W - 0.029),
      start = kei ? 0.14 : -0.328;
    for (let row = 0; row < 2; row++) {
      let z = start + (row === 0 ? 0.469 : -0.467);
      const y = kei ? 0.937 : 0.894 - 0.042 * z;
      slat(x, y - 0.26, z, 0.087, 0.548, 0.921, 0.034, graphite, hide);
      slat(x - side * 0.047, y - 0.177, z, 0.042, 0.173, 0.832, 0.019, leather, hide);
      slat(x - side * 0.073, y - 0.268, z, 0.11, 0.061, 0.527, 0.024, coal, hide);
      b(x - side * 0.079, y - 0.095, z, 0.012, 0.014, 0.786, metal, satin);
      slat(x - side * 0.074, y - 0.141, z + 0.192, 0.031, 0.062, 0.16, 0.013, deep, matte);
      slat(x - side * 0.092, y - 0.141, z + 0.189, 0.022, 0.019, 0.132, 0.009, metal, chrome);
      for (let d of both)
        b(x - side * 0.093, y - 0.234, z + 0.123 + d * 0.029, 0.032, 0.009, 0.035, deep, matte);
    }
    let pillar = kei ? 0.179 : -0.349;
    tube(
      [side * (W - 0.019), kei ? 1.62 : 1.27, pillar],
      [side * (W - 0.051), seatY + 0.06, pillar - 0.04],
      0.019,
      deep,
      fabric,
    );
    round(side * (W - 0.011), kei ? 1.49 : 1.22, pillar, 0.061, 0.09, 0.071, 0.023, graphite, matte);
  }
  // Dash, glovebox and a mixed painted / woodgrain trim strip.
  const Y = dashY,
    Z = dashZ;
  slat(0, Y - 0.183, Z + 0.133, W * 2, 0.302, 0.415, 0.053, graphite, hide);
  slat(0, Y - 0.056, Z + 0.115, W * 2 + 0.037, 0.126, 0.463, 0.048, coal, hide);
  slat(0, Y - 0.113, Z - 0.052, 2 * W, 0.054, 0.046, 0.019, kei ? 0x847971 : 0x75362a, wood);
  b(0, Y - 0.14, Z - 0.079, 2 * W, 0.009, 0.014, metal, satin);
  slat(W * 0.526, Y - 0.241, Z - 0.048, W * 0.678, 0.169, 0.027, 0.012, 0x313037, hide);
  slat(W * 0.515, Y - 0.19, Z - 0.067, 0.117, 0.026, 0.017, 0.007, deep, matte);
  for (let side of both) {
    const x = side * (W - 0.089);
    round(x, Y - 0.106, Z - 0.076, 0.126, 0.108, 0.055, 0.019, 0x75747a, satin);
    round(x, Y - 0.106, Z - 0.101, 0.108, 0.09, 0.024, 0.009, deep, matte);
    for (let k = -2; k <= 2; k++)
      b(x, Y - 0.106 + k * 0.015, Z - 0.116, 0.096, 0.005, 0.009, 0x68676b, hide);
    b(x, Y - 0.106, Z - 0.122, 0.024, 0.009, 0.004, metal, chrome);
    for (let j = 0; j < 5; j++)
      b(x * 0.722, Y + 0.004, Z + 0.22 + j * 0.009, 0.228, 0.005, 0.004, deep, matte);
  }
  // Printed dial faces with luminous markings. Plane faces the rear of the vehicle.
  const gauges = canvas(1024, 368, (p, F, L) => {
    F(0, 0, 1024, 368, '#090e14');
    for (let j = 0; j < 2; j++) {
      const x = 191 + j * 642,
        y = 185;
      for (let [r, c] of [
        [177, '#454854'],
        [169, '#101925'],
        [150, '#263344'],
        [145, '#0d121d'],
      ]) {
        p.beginPath();
        p.arc(x, y, r, 0, 2 * pi);
        p.fillStyle = c;
        p.fill();
      }
      const ticks = kei ? 7 : 8;
      for (let t = 0; t <= ticks * 5; t++) {
        const a = pi * (0.737 + (1.528 * t) / (ticks * 5));
        p.save();
        p.translate(x, y);
        p.rotate(a);
        F(
          t % 5 === 0 ? 134 : 147,
          -2,
          t % 5 === 0 ? 25 : 11,
          t % 5 === 0 ? 5 : 3,
          t >= ticks * 5 - 5 && j === 0 ? '#ff6857' : '#daedff',
        );
        p.restore();
        if (t % 5 === 0)
          L(
            String((t / 5) * (j === 0 ? 1 : kei ? 20 : 30)),
            x + Math.cos(a) * 111,
            y + Math.sin(a) * 111,
            26,
            '#f4f9ff',
            600,
          );
      }
      L(j ? 'km/h' : '×1000 r/min', x, y + 69, 17, '#9abbce');
      let a = (0.737 + (j ? 0 : 0.16)) * pi;
      p.save();
      p.translate(x, y);
      p.rotate(a);
      F(-17, -3, 161, 6, '#ff6437');
      p.restore();
      p.beginPath();
      p.arc(x, y, 16, 0, 2 * pi);
      p.fillStyle = '#555563';
      p.fill();
    }
    F(384, 49, 256, 272, '#152131');
    L('17:42      8°C', 512, 84, 26, '#c8ddf3');
    L('P', 512, 159, 71, '#e8f9ff');
    L('R    N    D', 512, 216, 22, '#68bdeb');
    F(404, 248, 211, 4, '#64839a');
    F(404, 248, 154, 4, '#8acafa');
    L(kei ? '023 187 km' : '042 612 km', 512, 288, 26, '#d3edf2');
  });
  const cluster = unlit(1.84, gauges);
  const cy = wheelY + 0.026,
    cz = Z - 0.097;
  slat(wheelX, cy, cz + 0.034, 0.391, 0.186, 0.141, 0.052, 0x171921, hide);
  slat(wheelX, cy + 0.084, cz + 0.017, 0.411, 0.025, 0.116, 0.012, graphite, hide, -0.07);
  plane(wheelX, cy, cz - 0.04, 0.371, 0.134, 0xffffff, cluster, 0, pi);
  // Center display with a distinct map and dark navigation palette.
  const map = canvas(768, 420, (p, F, L) => {
    F(0, 0, 768, 420, '#182635');
    p.fillStyle = '#164672';
    p.beginPath();
    p.moveTo(28, 43);
    p.lineTo(323, 44);
    p.lineTo(184, 114);
    p.lineTo(128, 219);
    p.lineTo(0, 175);
    p.fill();
    p.save();
    p.translate(422, 217);
    p.rotate(-0.27);
    for (let i = -5; i < 6; i++) {
      F(i * 62, -142, 3, 482, '#3d5062');
      F(-254, i * 49, 614, 3, '#354b60');
    }
    F(-260, 11, 716, 16, '#bf9360');
    F(89, -250, 17, 601, '#cf9b58');
    F(-4, 12, 9, 309, '#49c7fe');
    F(-4, 13, 104, 10, '#49c7fe');
    F(93, -89, 10, 102, '#49c7fe');
    p.restore();
    F(0, 0, 768, 55, '#0c121d');
    L('17:42', 684, 28, 32, 'white');
    L('FM  80.0 MHz', 123, 29, 24, '#d3e6f3');
    L('河口湖', 98, 114, 25, '#95cdf1');
    L('富士河口湖町', 341, 153, 24, '#d5dae6');
    L('富士山駅', 640, 319, 23, '#afcbe0');
    F(0, 353, 768, 67, '#101925');
    L('現在地　　　   目的地　　　   案内　　　   設定', 384, 388, 26, '#d6edff');
    p.beginPath();
    p.moveTo(420, 247);
    p.lineTo(391, 303);
    p.lineTo(452, 291);
    p.closePath();
    p.fillStyle = '#ff6040';
    p.fill();
    p.strokeStyle = '#fff';
    p.lineWidth = 4;
    p.stroke();
  });
  let my = kei ? Y - 0.044 : Y + 0.067,
    mz = Z - 0.159;
  round(0, my, mz, 0.282, 0.167, 0.057, 0.023, deep, hide);
  round(0, my, mz - 0.023, 0.258, 0.148, 0.028, 0.013, 0x464850, satin);
  plane(0, my, mz - 0.038, 0.244, 0.133, 0xffffff, unlit(1.53, map), 0, pi);
  round(0, Y - 0.244, Z - 0.057, 0.319, 0.37, 0.16, 0.042, graphite, hide);
  for (let i of both) {
    round(i * 0.067, my - 0.113, mz - 0.001, 0.117, 0.054, 0.046, 0.01, deep, matte);
    for (let k = -1; k < 2; k++)
      b(i * 0.067, my - 0.113 + k * 0.012, mz - 0.025, 0.105, 0.004, 0.01, metal, satin);
  }
  for (let j = -1; j <= 1; j++) {
    let x = j * 0.084,
      y = my - 0.185;
    cyl(x, y, mz - 0.021, 0.031, 0.042, metal, satin, pi / 2, 0, 24);
    cyl(x, y, mz - 0.046, 0.026, 0.014, 0x1b2028, hide, pi / 2, 0, 24);
    ring(x, y, mz - 0.051, 0.023, 0.0018, j === 1 ? 0xe67345 : 0x71c3ff, lamp);
    b(x, y + 0.014, mz - 0.055, 0.002, 0.011, 0.004, 0xebf4fd, lamp);
  }

  // Console tunnel, drive selector and cupholders.
  let consoleY = seatY + (kei ? 0.071 : 0.12);
  round(0, consoleY - 0.127, seatZ + 0.507, 0.229, 0.255, 0.774, 0.034, graphite, hide);
  round(0, consoleY + 0.007, seatZ + 0.502, 0.181, 0.03, 0.316, 0.014, 0x15161c, matte);
  round(0, consoleY + 0.019, seatZ + 0.527, 0.121, 0.012, 0.235, 0.006, 0x525055, satin);
  b(0, consoleY + 0.026, seatZ + 0.524, 0.037, 0.006, 0.199, 0x111216, matte);

  for (let side of both) {
    b(side * 0.119, my - 0.174, mz - 0.034, 0.015, 0.039, 0.009, deep, matte);
    for (let n = 0; n < 3; n++)
      b(side * 0.119, my - 0.161 - n * 0.012, mz - 0.041, 0.008, 0.004, 0.004, 0xa5e1ff, lamp);
  }
  // Hazard switch, radio bezel and fine dash seams.
  b(0, my - 0.113, mz - 0.029, 0.026, 0.035, 0.007, deep, matte);
  path(
    [
      [-0.009, my - 0.121, mz - 0.034],
      [0, my - 0.105, mz - 0.034],
      [0.009, my - 0.121, mz - 0.034],
      [-0.009, my - 0.121, mz - 0.034],
    ],
    0.0015,
    0xff4123,
    lamp,
  );
  for (let j = 0; j < 21; j++)
    b(0.179 + j * 0.016, Y + 0.007, Z - 0.048, 0.009, 0.002, 0.002, 0x937e70, hide);
  slat(0, Y - 0.021, Z + 0.236, 2 * W + 0.026, 0.062, 0.178, 0.023, graphite, hide);
  // Side padding, center-stack controls and cup holder.
  for (let side of both) {
    let x = side * (W - 0.029);
    slat(x, Y - 0.063, seatZ + 0.364, 0.136, 0.169, 1.3, 0.041, graphite, hide, 0.022);
    if (!kei) slat(x, Y + 0.064, seatZ + 0.038, 0.126, 0.079, 2.007, 0.026, graphite, hide, 0.045);
    slat(x * 0.982, Y - 0.013, seatZ + 0.349, 0.112, 0.044, 1.222, 0.019, 0x363639, hide, 0.021);
    for (let k = 0; k < 7; k++)
      b(side * 0.462, Y + 0.013, Z + 0.16 + k * 0.009, 0.239, 0.003, 0.003, deep, matte);
  }
  const climate = canvas(640, 128, (p, F, L) => {
    F(0, 0, 640, 128, '#141820');
    L(kei ? '22.0°' : '21.5°', 103, 62, 49, '#acdffc', 500);
    L('AUTO', 292, 64, 31, '#efefef', 500);
    for (let k = 0; k < 5; k++)
      F(368 + k * 17, 88 - k * 11, 10, 10 + k * 11, k < 3 ? '#a6eaff' : '#535969');
    L('A/C', 554, 64, 38, '#a3efff', 500);
  });
  const panelY = my - 0.25;
  slat(0, panelY, mz - 0.023, 0.274, 0.065, 0.044, 0.013, deep, hide);
  plane(0, panelY, mz - 0.046, 0.241, 0.048, 0xffffff, unlit(1.23, climate), 0, pi);
  const gear = canvas(90, 400, (p, F, L) => {
    F(0, 0, 90, 400, '#151821');
    for (let i = 0; i < 4; i++) L('PRND'[i], 45, 50 + i * 100, 59, i === 0 ? '#87efff' : '#fafaff', 600);
  });
  plane(-0.039, consoleY + 0.031, seatZ + 0.541, 0.025, 0.145, 0xffffff, unlit(1.24, gear), -pi / 2, pi);
  // Rotary drive mode selector and padded center armrest.
  slat(0, consoleY + 0.043, seatZ - 0.054, 0.197, 0.109, 0.268, 0.048, graphite, hide);
  cyl(0.088, consoleY + 0.024, seatZ + 0.447, 0.021, 0.042, metal, satin, 0, 0, 24);
  cyl(0.088, consoleY + 0.046, seatZ + 0.447, 0.019, 0.005, deep, matte, 0, 0, 24);
  for (let i of both) {
    b(0.088, consoleY + 0.023, seatZ + 0.447 + i * 0.044, 0.038, 0.018, 0.03, deep, matte);
    b(0.088, consoleY + 0.033, seatZ + 0.447 + i * 0.044, 0.018, 0.003, 0.006, 0xb0ccfa, lamp);
  }
  // A tea bottle in the kei and a lidded takeaway cup in the sedan.
  let bottleZ = seatZ + 0.263;
  if (kei) {
    cyl(0, consoleY + 0.068, bottleZ, 0.034, 0.124, 0x957129, hide, 0, 0, 20);
    cyl(0, consoleY + 0.135, bottleZ, 0.034, 0.034, 0x988456, hide, 0, 0, 20, 0.017);
    cyl(0, consoleY + 0.157, bottleZ, 0.016, 0.022, 0x3f8245, matte, 0, 0, 16);
    cyl(0, consoleY + 0.076, bottleZ, 0.035, 0.072, 0xe6d5a4, fabric, 0, 0, 24);
    for (let h of [0.05, 0.101]) cyl(0, consoleY + h, bottleZ, 0.036, 0.008, 0x248047, fabric, 0, 0, 24);
  } else {
    cyl(0, consoleY + 0.061, bottleZ, 0.034, 0.111, 0xe4d6bf, fabric, 0, 0, 26, 0.044);
    cyl(0, consoleY + 0.062, bottleZ, 0.04, 0.053, 0x874c27, fabric, 0, 0, 26, 0.043);
    cyl(0, consoleY + 0.12, bottleZ, 0.046, 0.012, deep, hide, 0, 0, 28);
    cyl(0, consoleY + 0.13, bottleZ, 0.042, 0.012, coal, hide, 0, 0, 28);
  }
  for (let j = 0; j < 2; j++) {
    let x = wheelX + (j ? -0.077 : 0.055);
    slat(x, Y - 0.497, Z - 0.014, j ? 0.049 : 0.115, 0.086, 0.023, 0.008, 0x898887, satin, 0.35);
    for (let t = -2; t <= 2; t++)
      b(x, Y - 0.497 + t * 0.013, Z - 0.028 + t * 0.004, j ? 0.041 : 0.102, 0.005, 0.007, deep, matte);
  }

  cyl(0, consoleY + 0.08, seatZ + 0.551, 0.021, 0.117, metal, satin);
  round(0, consoleY + 0.147, seatZ + 0.551, 0.076, 0.085, 0.102, 0.028, deep, hide);
  b(0, consoleY + 0.185, seatZ + 0.556, 0.046, 0.005, 0.065, metal, satin);
  for (let i of both) {
    cyl(0, consoleY + 0.006, seatZ + 0.209 + i * 0.063, 0.05, 0.016, 0x121319, matte, 0, 0, 26);
    put(
      new T.TorusGeometry(0.052, 0.005, 5, 28),
      metal,
      satin,
      xf(0, consoleY + 0.016, seatZ + 0.209 + i * 0.063, pi / 2),
    );
  }
  // A raked steering wheel. Spokes, hub, switch pods and column share the rotation.
  const X = wheelX,
    D = wheelY,
    A = wheelZ,
    angle = 0.313;
  const at = (u, v, h = 0) => [
    X + u,
    D + v * Math.cos(angle) - h * Math.sin(angle),
    A + v * Math.sin(angle) + h * Math.cos(angle),
  ];
  tube(at(0, 0, 0.016), [X, Y - 0.172, Z + 0.108], 0.053, graphite, hide, 20);
  put(new T.TorusGeometry(0.169, 0.018, 12, 56), 0x232126, hide, xf(X, D, A, angle));
  put(new T.TorusGeometry(0.153, 0.0014, 4, 52), 0x989398, hide, xf(X, D, A, angle));
  for (let i of both) {
    tube(at(i * 0.028, -0.012), at(i * 0.16, 0.018), 0.021, graphite, hide, 10);
    tube(at(i * 0.016, -0.055), at(i * 0.046, -0.154), 0.015, metal, satin);
    slat(...at(i * 0.106, 0.004, -0.006), 0.068, 0.049, 0.032, 0.013, 0x222428, hide, angle);
    for (let j = -1; j < 2; j++) {
      slat(...at(i * 0.109 + j * 0.016, 0.007, -0.019), 0.014, 0.019, 0.009, 0.003, 0x34373c, hide, angle);
      b(...at(i * 0.109 + j * 0.016, 0.009, -0.025), 0.007, 0.002, 0.003, 0xb1d7fa, lamp, angle);
    }
    tube(at(i * 0.148, -0.017, -0.013), at(i * 0.081, -0.03, -0.013), 0.003, metal, satin);
    for (let j = 0; j < 3; j++)
      b(...at(i * 0.109 + j * 0.016, -0.009, -0.021), 0.011, 0.003, 0.004, 0xb5b1ac, satin, angle);
    tube(at(i * 0.028, -0.031, 0.067), at(i * 0.192, 0.003, 0.083), 0.009, graphite, matte);
    tube(at(i * 0.152, -0.006, 0.081), at(i * 0.198, 0.004, 0.086), 0.015, deep, hide);
  }
  slat(...at(0, -0.012, -0.011), 0.157, 0.129, 0.071, 0.031, graphite, hide, angle);
  put(new T.TorusGeometry(0.022, 0.0028, 6, 32), metal, chrome, xf(...at(0, -0.004, -0.049), angle));
  tube(at(-0.015, -0.011, -0.05), at(0.016, 0.004, -0.05), 0.0026, metal, chrome);
  const high = kei ? 1.677 : 1.374,
    windZ = kei ? 1.014 : 0.344;
  for (let i of both)
    slat(
      i * 0.345,
      high - 0.026,
      windZ - (kei ? 0.094 : 0.168),
      0.384,
      0.026,
      0.137,
      0.015,
      0x635e58,
      fabric,
    );
  tube(
    [0, high + (kei ? 0.072 : 0.004), windZ - (kei ? 0.046 : 0.105)],
    [0, high - 0.087, windZ - 0.057],
    0.015,
    graphite,
    matte,
  );
  slat(0, high - 0.105, windZ - 0.052, 0.231, 0.078, 0.038, 0.017, deep, hide);
  slat(0, high - 0.105, windZ - 0.072, 0.216, 0.062, 0.009, 0.004, 0x52637b, chrome);
  slat(0, high + 0.017, windZ - 0.348, 0.181, 0.027, 0.112, 0.011, 0x625f5a, matte);
  b(0, high + 0.001, windZ - 0.348, 0.129, 0.005, 0.071, 0xffd796, lamp);
  // Overhead console, seat belt clips and visor hinges.
  for (let side of both) {
    tube(
      [side * 0.345, high - 0.025, windZ - (kei ? 0.094 : 0.168)],
      [side * 0.345, high + (kei ? 0.076 : 0.009), windZ - (kei ? 0.094 : 0.168)],
      0.015,
      deep,
      hide,
    );
  }
  b(0, high + (kei ? 0.064 : 0.043), windZ - 0.348, 0.172, kei ? 0.087 : 0.046, 0.103, 0x595354, fabric);
}
