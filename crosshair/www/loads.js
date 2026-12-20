/* CrossHair calibers and factory loads.
 * mv is the maker's published muzzle velocity (fps) from a test barrel of testIn inches.
 * The calculator adjusts it to the chosen barrel using fpsPerIn (velocity change per inch).
 * BC is G1 unless model says G7. Values are published factory data or, where marked
 * "approx", typical figures for that bullet; chronograph your rifle for best results. */
const CALIBERS = [
  { id: '308', name: '.308 Win', fpsPerIn: 25, game: 'big',
    loads: [
      { id: '308-147', name: '147gr FMJ', gr: 147, model: 'G7', bc: 0.204, mv: 2780, testIn: 24, src: 'PMC Bronze 308B 2780 fps @24"; G7 .204' },
      { id: '308-150', name: '150gr SP', gr: 150, bc: 0.314, mv: 2820, testIn: 24, src: 'Remington Core-Lokt 150 PSP 2820 fps @24", G1 .314' },
      { id: '308-165', name: '165gr SP', gr: 165, bc: 0.339, mv: 2700, testIn: 24, src: 'Core-Lokt type 165 PSP 2700 fps @24", G1 .339 (approx)' },
      { id: '308-168', name: '168gr Match', gr: 168, model: 'G7', bc: 0.218, mv: 2650, testIn: 24, src: 'Federal Gold Medal Match 168 SMK 2650 fps @24"; G7 .218' },
      { id: '308-180', name: '180gr SP', gr: 180, bc: 0.383, mv: 2620, testIn: 24, src: 'Remington Core-Lokt 180 PSP 2620 fps @24", G1 .383' },
    ] },
  { id: '223', name: '.223 Rem', fpsPerIn: 28, game: 'varmint',
    loads: [
      { id: '223-40', name: '40gr V-Max', gr: 40, bc: 0.200, mv: 3800, testIn: 24, src: 'Hornady Varmint Express 40 V-MAX 3800 fps @24", G1 .200' },
      { id: '223-55', name: '55gr FMJ', gr: 55, bc: 0.269, mv: 3240, testIn: 24, src: 'Federal American Eagle AE223 3240 fps @24", G1 .269' },
      { id: '223-62', name: '62gr FMJ', gr: 62, bc: 0.304, mv: 3020, testIn: 24, src: '62gr green-tip type 3020 fps, G1 .304 (approx)' },
      { id: '223-69', name: '69gr Match', gr: 69, bc: 0.301, mv: 2950, testIn: 24, src: 'Federal Gold Medal Match 69 SMK 2950 fps, G1 .301' },
      { id: '223-77', name: '77gr Match', gr: 77, bc: 0.362, mv: 2750, testIn: 24, src: 'Black Hills 77 SMK 2750 fps, G1 .362 (approx)' },
    ] },
  { id: '22lr', name: '.22 LR', fpsPerIn: 0, game: 'small',
    loads: [
      { id: '22-sv', name: '40gr Std Velocity', gr: 40, bc: 0.128, mv: 1070, testIn: 20, src: 'CCI Standard Velocity 40gr LRN 1070 fps; G1 .128 (approx)' },
      { id: '22-hv', name: '40gr High Velocity', gr: 40, bc: 0.130, mv: 1235, testIn: 20, src: 'CCI Mini-Mag 40gr 1235 fps, G1 .130' },
      { id: '22-hp', name: '36gr HP', gr: 36, bc: 0.114, mv: 1260, testIn: 20, src: 'CCI Mini-Mag HP 36gr 1260 fps; G1 .114 (approx)' },
      { id: '22-stinger', name: '32gr Hyper Velocity', gr: 32, bc: 0.089, mv: 1640, testIn: 20, src: 'CCI Stinger 32gr 1640 fps; G1 .089 (approx)' },
    ] },
  { id: '762', name: '7.62x39', fpsPerIn: 12, game: 'medium',
    loads: [
      { id: '762-fmj', name: '123gr FMJ', gr: 123, bc: 0.266, mv: 2350, testIn: 20, src: 'Steel-case 123 FMJ ~2350 fps @20"; Doppler-measured G1 .266' },
      { id: '762-hp', name: '122gr HP', gr: 122, bc: 0.275, mv: 2396, testIn: 20, src: 'Tula/Wolf 122 HP 2396 fps @20"; G1 .275 (approx)' },
      { id: '762-sp', name: '123gr SP', gr: 123, bc: 0.274, mv: 2350, testIn: 20, src: 'Federal Power-Shok 123 SP 2350 fps @20", G1 .274' },
    ] },
  { id: '3006', name: '.30-06', fpsPerIn: 25, game: 'big',
    loads: [
      { id: '3006-150', name: '150gr SP', gr: 150, bc: 0.314, mv: 2910, testIn: 24, src: 'Remington Core-Lokt 150 PSP 2910 fps @24", G1 .314' },
      { id: '3006-165', name: '165gr SP', gr: 165, bc: 0.339, mv: 2800, testIn: 24, src: 'Remington Core-Lokt 165 PSP 2800 fps @24", G1 .339' },
      { id: '3006-168', name: '168gr Match', gr: 168, bc: 0.463, mv: 2700, testIn: 24, src: 'Federal Gold Medal Match 168 SMK 2700 fps @24", G1 .463' },
      { id: '3006-180', name: '180gr SP', gr: 180, bc: 0.383, mv: 2700, testIn: 24, src: 'Remington Core-Lokt 180 PSP 2700 fps @24", G1 .383' },
    ] },
  { id: '300wm', name: '.300 Win Mag', fpsPerIn: 30, game: 'big',
    loads: [
      { id: '300-150', name: '150gr SP', gr: 150, bc: 0.294, mv: 3290, testIn: 24, src: 'Remington Core-Lokt 150 PSP 3290 fps @24", G1 .294' },
      { id: '300-180', name: '180gr SP', gr: 180, bc: 0.383, mv: 2960, testIn: 24, src: 'Remington Core-Lokt 180 PSP 2960 fps @24", G1 .383' },
      { id: '300-190', name: '190gr Match', gr: 190, bc: 0.533, mv: 2900, testIn: 24, src: 'Federal Gold Medal Match 190 SMK 2900 fps @24", G1 .533' },
      { id: '300-200', name: '200gr ELD-X', gr: 200, bc: 0.597, mv: 2850, testIn: 24, src: 'Hornady Precision Hunter 200 ELD-X 2850 fps @24", G1 .597' },
    ] },
];
const BARRELS = [16, 20, 24];
const ZEROS = [50, 100, 150, 200];
