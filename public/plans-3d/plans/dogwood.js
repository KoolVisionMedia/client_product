// The Dogwood, traced from Homefront's main and upper floor plan sheets (main-sheet pixels; 1 px = 0.033 m).
// The upper sheet is drawn 18 px left and 17 px up of the main sheet; its coordinates here are already shifted to line up.
export const PLAN = {
  name: 'The Dogwood', short: 'Dogwood', brand: 'Homefront', builder: 'Homefront Builders',
  where: 'The Dogwood \u00b7 Two stories \u00b7 Clarksville, TN',
  shownAt: 'a finished Dogwood in Clarksville',
  sqft: '2,600', beds: '4', baths: '2.5', garage: '3-car',
  hero: { kicker: 'Homefront Builders \u00b7 The Dogwood', title: 'Two floors, <em>open to above,</em> one Dogwood.' },
  cta: 'Request the booklet',
  logo: { light: 'img/hf-seal.png', dark: 'img/hf-seal-ink.png' },
  scale: { S: 0.033, ox: 365, oy: 520 },
  finish: { cab: 'paintGreige', hood: 'paintGreige', isl: 'walnutCab', van: 'paintBlack', pull: 'black', fixture: 'brass', dropZone: 'paintBlack', stoolSeat: 'leatherBlack' },   // walnut island with warm greige cabinetry (lightened from the photographed black, Matt Nov 2026); was at 513 Foxglove Ln
  style: { brick: 'charcoal', siding: '#ecebe6', batten: '#f6f5f1', siding2: '#2b2d30', siding2Lap: true, garage: 0x1d1e20, scan: { siding: ['bnb', 2.4, 2.4, 1, 0xf4f3ee], siding3: ['lap', 1.8, 1.8, 1, 0xf0efea] } },   // Elevation A: white board-and-batten gable, white lap beside it, charcoal lap on the entry side, black doors
  // exterior looks from the floor plan book. A is the photographed home (the base model); B and C change only the outside
  elevations: [
    { id: 'A', name: 'Elevation A', img: 'img/d-elev-a.jpg' },
    { id: 'B', name: 'Elevation B', img: 'img/d-elev-b.jpg',   // prairie: hip roofs, grey lap siding, a light lap band over the garage, stone piers, light garage doors
      style: { scan: {}, siding: '#8b8f92', sidingLap: true, siding2: '#cdc6b8', siding2Lap: true, garage: 0xd2ccbf },
      cladding: { main: 'siding' }, remap: { siding2: 'siding', siding3: 'siding' },
      walls: [{ floor: 'upper', a: [433, 727], b: [313, 727], set: { clad: 'siding2', belt: 0, band: 1 } }, { floor: 'upper', a: [313, 640], b: [197, 640], set: { band: 1 } }, { floor: 'main', a: [482, 757], b: [182, 757], set: { wain: 2.3, cap: null } }],
      roofPatch: { 0: { pitch: 20 }, 1: { gable: false, pitch: 22 }, 2: { rect: [197, 520, 313, 640], gable: false, pitch: 22 }, 4: { base: 3.0, oh: .3 } } },
    { id: 'C', name: 'Elevation C', img: 'img/d-elev-c.jpg',   // craftsman: front gables in light shake, grey lap siding, stone piers, grey garage doors
      style: { scan: {}, siding: '#767b80', sidingLap: true, siding2: '#c6c9ca', siding2Lap: true, garage: 0x868a8e },
      cladding: { main: 'siding' }, remap: { siding2: 'siding', siding3: 'siding' },
      walls: [{ floor: 'upper', a: [433, 727], b: [313, 727], set: { clad: 'siding2', belt: 0, band: 1 } }, { floor: 'upper', a: [313, 640], b: [197, 640], set: { band: 1 } }, { floor: 'main', a: [482, 757], b: [182, 757], set: { wain: 2.3, cap: null } }],
      roofPatch: { 1: { end: 'siding2', pitch: 40 }, 2: { rect: [197, 520, 313, 640], end: 'siding2', pitch: 40 }, 4: { base: 3.0, oh: .3 } } }
  ],
  exterior: { target: [365, 520], height: 4.2, distance: 31, shift: .16, back: true },
  roofs: [
    { rect: [197, 290, 570, 632], base: 5.95, pitch: 24, oh: .45, floor: 'upper' },
    { rect: [313, 600, 433, 727], base: 5.95, pitch: 42, oh: .35, floor: 'upper', gable: 'front', end: 'siding' },   // the board-and-batten gable over Bedroom 3
    { rect: [197, 520, 433, 640], base: 5.95, pitch: 32, oh: .35, floor: 'upper', gable: 'front', end: 'siding3' },   // the wider lap-sided gable behind it, its peak above and beside the front one
    { rect: [182, 632, 482, 757], base: 3.2, pitch: 20, oh: .45, floor: 'main' },
    { rect: [482, 615, 572, 688], base: 3.2, pitch: 20, oh: .45, floor: 'main' },   // porch roof on the garage's eave line
    { rect: [157, 323, 237, 640], base: 3.2, pitch: 20, oh: .4, floor: 'main' },
    { rect: [157, 210, 289, 340], base: 3.0, pitch: 20, oh: .35, floor: 'main' }
  ],
  lights: { coach: [[296, 757], [384, 757], [497, 630]], coachY: 2.5 },
  site: {
    drives: [[170, 757, 520, 1120]],
    walks: [[-700, 1080, 1500, 1115], [505, 705, 560, 757]],
    steps: [{ rect: [505, 686, 560, 705], n: 2 }],
    beds: [[520, 690, 600, 720], [572, 300, 598, 620], [131, 330, 157, 560]]
  },
  both: { stats: [['4', 'bedrooms'], ['2.5', 'baths'], ['2', 'floors']], gold: 'Starting at 2,600 sq ft', desc: 'Both floors, pulled apart so you can see how they stack: the living spaces and a study below, the bedrooms and bonus room above, joined by the stair at the open living room.' },
  editorial: {
    h2: 'The <em>Dogwood,</em> in three dimensions.',
    lede: 'A living room open to the floor above, a study or fourth bedroom downstairs, and a bonus room up with the other bedrooms. A butler\u2019s pantry and mud room sit between the kitchen and the 3-car garage.',
    gallery: [['img/d-great.jpg', 'The great room, the stair and the island'], ['img/d-kitchen.jpg', 'A built-in wall of dark cabinetry'], ['img/d-bath.jpg', 'The primary bath in green tile']],
    numbers: [['2,600', 'square feet'], ['4', 'bedrooms'], ['2.5', 'baths'], ['3-car', 'garage']],
    closerKicker: 'Build the Dogwood',
    closer: 'Choose your lot and selections, or have the plan adjusted to fit. Call Homefront Builders or request the full plan booklet.',
    phone: '(931) 221-2566',
    fine: 'The 3D model and exterior are built to scale from the Dogwood plan drawings; furniture, landscaping and finishes are illustrative and dimensions are approximate. Photos show a finished Dogwood in Clarksville; selections vary from home to home.'
  },
  floors: [
    {
      id: 'main', label: 'Main floor', height: 2.15, elev: 0,
      cladding: 'brick', shellTop: 3.2, winTop: 2.5,
      facade: { short: 'Main', sub: 'Living, dining, kitchen, study, butler\u2019s pantry, 3-car garage', anchor: [182, 2.4, 757] },
      copy: { stats: [['1', 'study / bed'], ['\u00bd', 'bath'], ['3-car', 'garage']], gold: 'Starting at 2,600 sq ft', desc: 'A living room open to the floor above with a fireplace, the kitchen island between dining and the range wall, a butler\u2019s pantry and mud room off the garage, and a study or fourth bedroom at the back beside the covered porch.' },
      doorLight: [530, 630],
      polygon: [[157,323],[277,323],[277,290],[572,290],[572,630],[482,630],[482,757],[182,757],[182,375],[157,375]],
      patches: [
        { mat: 'marble', poly: [[182,498],[298,498],[298,548],[182,548]] },
        { mat: 'marble', poly: [[518,492],[572,492],[572,540],[518,540]] },
        { mat: 'conc', poly: [[182,548],[482,548],[482,757],[182,757]] }
      ],
      outdoor: [
        { mat: 'paver', poly: [[157,210],[277,210],[277,323],[157,323]] },
        { mat: 'paver', poly: [[482,630],[572,630],[572,686],[482,686]] }
      ],
      walls: [
        { a:[157,323], b:[277,323], ext:1, open:[[213,243,'window']] },
        { a:[277,323], b:[277,290], ext:1, open:[[292,318,'door']] },
        { a:[277,290], b:[572,290], ext:1, open:[[297,400,'window'],[452,535,'window']] },
        { a:[572,290], b:[572,630], ext:1, clad:'siding2', open:[[590,615,'window']] },
        { a:[572,630], b:[482,630], ext:1, clad:'siding2', open:[[514,546,'front',{ door:'solid' }]] },
        { a:[482,630], b:[482,757], ext:1 },
        { a:[482,757], b:[182,757], ext:1, cap:[2.42,'siding2'], open:[[200,285,'garage',{ plain:true }],[307,462,'garage',{ plain:true }]] },
        { a:[182,757], b:[182,375], ext:1 },
        { a:[182,375], b:[157,375], ext:1 },
        { a:[157,375], b:[157,323], ext:1 },
        { a:[182,323], b:[182,375], open:[[333,360,'door']] },
        { a:[277,323], b:[277,440], open:[[362,390,'door']] },
        { a:[182,440], b:[277,440] },
        { a:[265,440], b:[265,498], open:[[470,497,'door']] },
        { a:[182,498], b:[298,498], open:[[270,296,'door']] },
        { a:[298,498], b:[298,548] },
        { a:[482,548], b:[482,630] },
        { a:[518,540], b:[518,575] },
        { a:[518,575], b:[572,575], open:[[528,556,'door']] },
        { a:[182,548], b:[482,548], open:[[192,215,'door']] },
        { a:[518,492], b:[572,492] },
        { a:[518,492], b:[518,540], open:[[512,538,'door']] },
        { a:[518,540], b:[572,540] },
        { a:[467,423], b:[467,459], open:[[427,453,'door']] },
        { a:[467,459], b:[512,459] },
        { a:[512,423], b:[512,459] },
        { a:[467,423], b:[540,423] }
      ],
      rooms: [
        { id:'living', n:'Living', rect:[412,290,572,428], d:'Open to the floor above, with a fireplace on the side wall and the stair rising along one edge.', p:'img/d-r-p15.jpg', c:'The living room under a two-story wall of windows.' },
        { id:'dining', n:'Dining', rect:[277,290,412,425], d:'Across the back beside the living room, with a door out to the covered porch.', p:'img/d-r-p12.jpg', c:'The dining area under a tray ceiling, beside the living room.' },
        { id:'kitchen', n:'Kitchen', rect:[298,425,467,548], d:'An island facing the dining room, the stovetop and hood along the back wall, and tall cabinets by the butler\u2019s pantry.', p:'img/d-r-p9.jpg', c:'Walnut-toned cabinets, a black island with seating and exposed beams.' },
        { id:'butler', n:'Butler\u2019s pantry', rect:[182,440,265,498], d:'A working pantry with counter and shelving between the kitchen and the mud room.', p:'img/d-r-p17.jpg', c:'The butler\u2019s pantry, with black cabinets, stone counters and floating wood shelves.' },
        { id:'bed4', n:'Bedroom 4 / study', rect:[182,323,277,440], d:'At the back of the main floor with its own closet, used as a study or a guest bedroom.', p:'img/d-r-p20.jpg', c:'Bedroom 4 on the main floor, with a ceiling fan and a big window.' },
        { id:'mud', n:'Mud room', rect:[182,498,298,548], d:'The way in from the garage, with a drop station along the wall.', p:'img/d-r-p18.jpg', c:'A full-height black drop zone with a wood bench.' },
        { id:'sclos', n:'Stair closet', rect:[467,423,512,459], d:'Storage under the stair, with its door off the kitchen side.', p:'img/d-r-p26.jpg', c:'The open stair, with the storage closet tucked beneath it.' },
        { id:'powder', n:'Powder room', rect:[518,492,572,540], d:'A half bath by the front entry, tucked behind the stair.', p:'img/d-r-p25.jpg', c:'The powder room, with a black vanity and stone top.' },
        { id:'entry', n:'Entry', rect:[482,545,572,630], d:'Double front doors from the covered porch, with a coat closet and the stair just ahead.', p:'img/d-r-p5.jpg', c:'The entry, looking past the coat closet toward the stair.' },
        { id:'rporch', n:'Covered porch', rect:[157,210,277,323], d:'Off the dining room at the back corner of the house.', p:'img/d-r-p41.jpg', c:'The covered back porch, looking out over the yard.' },
        { id:'garage', n:'3-car garage', rect:[182,548,482,757], d:'A single and a double door across the front, entering the house through the mud room.', p:'img/d-r-p40.jpg', c:'The 3-car garage, with glass-panel doors.' }
      ],
      furniture: [
        ['flutedFireplace',[567,357],-90,[1.8,2.15]], ['tvMount',[567,357],-90,[1.4]],   // TV above the fireplace, facing the sofa
        ['rug',[495,357],0,[3.0,3.2]], ['sectional',[452,357],90,[2.8,2.2,'linen']], ['coffeeRect',[495,357],90,[1.1,.7]],
        ['armchair',[530,312],-26], ['armchair',[528,400],-155], ['plant',[422,300],0,[1.5]],
        ['dining',[345,352],0,[2.2,1.0,3]], ['ringLight',[345,352],0,[2.15,.5]],
        ['island',[367,455],0,[2.5,1.3,4]],
        ['pendant',[346,455],0,[.55,2.15]], ['pendant',[367,455],0,[.55,2.15]], ['pendant',[388,455],0,[.55,2.15]],
        ['counter',[372,536],180,[4.3,.64,true,2.15,.9]], ['range',[372,536],180], ['fridge',[290,420],90],
        ['counter',[222,451],0,[2.4,.6,true,2.15]], ['pantryShelves',[190.2,481],90,[1.0,2.1,.3]],
        ['cubbies',[208,506.9],0,[1.6]],
        ['bed',[218.8,397],90,[1.55,2.05,'white','sage']], ['nightstand',[192.3,431],90], ['rug',[225,400],0,[2.0,2.6]],
        ['shelves',[506,441],-90,[.8,1.1,.3]], ['vanity',[532,502.8],0,[.8,1]], ['toilet',[560,504.9],0],
        ['rug',[527,598],0,[1.4,2.0,'rugDark']],
        ['stair',[467,474],0,[8,.24,.2,1.0]], ['stair',[537,445],180,[8,.24,.2,1.0,'oak',1.6]],
        ['car',[242,670],0,['carBlack','suv']], ['car',[344,662],0,['carWhite','truck']], ['car',[425,670],0,['carSilver','sedan']],
        ['rockers',[205,305],180], ['bistro',[232,245],90], ['post',[160,213],0,[2.15]], ['post',[274,213],0,[2.15]], ['post',[568,682],0,[2.15]]
      ]
    },
    {
      id: 'upper', label: 'Upper floor', height: 2.05, elev: 3.2,
      cladding: 'siding', shellTop: 2.75, winTop: 2.3,
      facade: { short: 'Upper', sub: 'Primary suite, two bedrooms, bonus room, laundry', anchor: [197, 2.0, 640] },
      copy: { stats: [['3', 'bedrooms'], ['2', 'baths'], ['1', 'bonus room']], gold: 'The private floor', desc: 'The primary suite with a walk-in closet, two more bedrooms sharing a hall bath, the laundry, and a bonus room beside the landing that looks down over the living room.' },
      polygon: [[197,312],[289,312],[289,290],[570,290],[570,632],[481,632],[481,650],[433,650],[433,727],[313,727],[313,640],[197,640]],
      holes: [[[420,290],[570,290],[570,422],[537,422],[537,488],[467,488],[467,422],[420,422]]],
      patches: [
        { mat: 'marble', poly: [[197,312],[289,312],[289,500],[197,500]] },
        { mat: 'marble', poly: [[313,522],[430,522],[430,577],[313,577]] },
        { mat: 'marble', poly: [[380,455],[430,455],[430,522],[380,522]] }
      ],
      walls: [
        { a:[197,312], b:[289,312], ext:1 },
        { a:[289,312], b:[289,290], ext:1 },
        { a:[289,290], b:[570,290], ext:1, open:[[326,385,'window'],[452,535,'window']] },
        { a:[570,290], b:[570,632], ext:1, clad:'siding2', open:[[442,465,'window'],[589,612,'window']] },
        { a:[570,632], b:[481,632], ext:1, clad:'siding2', open:[[506,552,'window',{ sill:.8, rail:true }]] },
        { a:[481,632], b:[481,650], ext:1, clad:'siding2' },
        { a:[481,650], b:[433,650], ext:1, clad:'siding2', open:[[445,468,'window',{ rail:true }]] },
        { a:[433,650], b:[433,727], ext:1 },
        { a:[433,727], b:[313,727], ext:1, belt:1.0, band:0, open:[[351,395,'window',{ sill:.7, top:2.3, rail:true, awning:true }]] },
        { a:[313,727], b:[313,640], ext:1 },
        { a:[313,640], b:[197,640], ext:1, clad:'siding3', band:0, open:[[218,260,'window',{ sill:.8, rail:true }]] },
        { a:[197,640], b:[197,312], ext:1, clad:'siding3', open:[[595,625,'window'],[415,445,'window']] },
        { a:[289,312], b:[289,468], open:[[440,465,'door']] },
        { a:[289,435], b:[420,435], open:[[295,318,'door'],[398,420,'door']] },
        { a:[420,290], b:[420,435] },
        { a:[420,422], b:[467,422], h:1.0 },
        { a:[537,422], b:[570,422], h:1.0 },
        { a:[537,422], b:[537,488], h:1.0 },
        { a:[467,488], b:[537,488], h:1.0 },
        { a:[197,468], b:[289,468], open:[[232,254,'door']] },
        { a:[255,468], b:[255,500] },
        { a:[197,500], b:[262,500] },
        { a:[262,468], b:[262,522] },
        { a:[289,470], b:[323,470], open:[[298,320,'door']] },   // vestibule into the walk-in closet
        { a:[323,435], b:[323,470] },   // the closet wraps up beside the vestibule, as drawn
        { a:[197,342], b:[289,342], open:[[245,267,'door']] },   // linen closet across the top of the primary bath
        { a:[380,435], b:[380,522] },
        { a:[380,455], b:[430,455] },
        { a:[430,455], b:[430,612], open:[[462,487,'door'],[577,612,'opening']] },
        { a:[197,522], b:[430,522], open:[[207,229,'door'],[229,251,'door']] },   // Bedroom 2 closet doors
        { a:[313,522], b:[313,640], open:[[580,605,'door']] },
        { a:[313,577], b:[430,577], open:[[404,428,'door']] },   // one door into the hall bath, at the vanity end, as drawn
        { a:[376,522], b:[376,577], open:[[548,571,'door']] },   // tub and toilet in their own room behind a door
        { a:[313,612], b:[433,612], open:[[372,398,'door']] },
        { a:[433,612], b:[433,650] }
      ],
      rooms: [
        { id:'primary', n:'Primary bedroom', rect:[289,290,420,435], d:'Across the back of the upper floor, beside the open-to-below living room, with the bath and walk-in closet behind.', p:'img/d-r-p22.jpg', c:'The primary bedroom under a tray ceiling, with windows on two walls.' },
        { id:'pbath', n:'Primary bath', rect:[197,312,289,468], d:'A freestanding tub, a walk-in shower, a long double vanity and a separate toilet room.', p:'img/d-r-p30.jpg', c:'Herringbone tile, a freestanding tub and a glass shower.' },
        { id:'wic', n:'Walk-in closet', rect:[262,470,380,522], d:'A long walk-in closet entered from the primary suite.', p:'img/d-r-p29.jpg', c:'The primary walk-in closet, with hanging rods and shelf towers.' },
        { id:'laundry', n:'Laundry', rect:[380,455,430,522], d:'Upstairs with the bedrooms, off the landing.', p:'img/d-r-p19.jpg', c:'The laundry, with black upper cabinets and a hex tile floor.' },
        { id:'bonus', n:'Bonus room', rect:[430,488,570,632], d:'At the top of the stair, open to the landing that looks down over the living room.', p:'img/d-r-p23.jpg', c:'The bonus room off the upstairs landing.' },
        { id:'hbath', n:'Hall bath', rect:[313,522,430,577], d:'Double vanity, tub and toilet, shared by Bedrooms 2 and 3.', p:'img/d-r-p37.jpg', c:'The hall bath, with a double black vanity and a tub-shower.' },
        { id:'bed2', n:'Bedroom 2', rect:[197,522,313,640], d:'Front-left corner bedroom under its own gable, with a closet.', p:'img/d-r-p35.jpg', c:'Bedroom 2, with a tray ceiling and a wide window.' },
        { id:'bed3', n:'Bedroom 3', rect:[313,612,433,727], d:'Over the garage at the front of the house, with a double-door closet and the big gable window.', p:'img/d-r-p38.jpg', c:'Bedroom 3, with windows on two walls and a double-door closet.' }
      ],
      furniture: [
        ['rug',[345,362],0,[3.0,3.2]], ['bed',[326,362],90,[1.95,2.15,'white','charcoal']],
        ['nightstand',[298,321.8],90], ['nightstand',[298,402.2],90], ['tvWall',[411.4,362],-90,[1.8]], ['armchair',[396,316],-45], ['plant',[300,300],0,[1.2]],
        ['shower',[218,376],0,[1.15,1.6]], ['tub',[217,432],90,[1.6,.78]], ['vanity',[278.2,392],-90,[2.4,2]], ['toilet',[211.2,486],90],
        ['closetRod',[321,511.4],180,[3.2]], ['closetRod',[265.6,496],90,[1.4]], ['closetRod',[351.5,446],0,[1.6]], ['closetRod',[243,323],0,[2.4]], ['closetRod',[229,508],180,[1.6]],
        ['washer',[393,510.3],180], ['washer',[416,510.3],180],
        ['builtTub',[326.2,550],90,[1.55,.72]], ['toilet',[358,534.9],0], ['vanity',[405,533],0,[1.5,2]],
        ['bed',[233.8,585],90,[1.55,2.05,'white','sage']], ['nightstand',[207.3,550.9],90], ['nightstand',[207.3,619.1],90], ['rug',[248,585],0,[2.0,2.6]],
        ['bed',[396.2,672],-90,[1.55,2.05,'white','linen']], ['nightstand',[422.7,637.9],-90], ['nightstand',[422.7,706.1],-90], ['rug',[383,672],0,[2.0,2.6]],
        ['rug',[510,560],0,[3.0,3.2,'rugDark']], ['sectional',[470,560],90,[2.8,2.1,'linen']], ['coffeeRect',[510,560],90,[1.2,.65]], ['tvWall',[560,553],-90,[2.0]], ['plant',[558,500],0,[1.5]]
      ]
    }
  ]
};
