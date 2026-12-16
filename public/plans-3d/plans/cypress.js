// The Cypress, traced from Homefront's main floor plan sheet (plan pixels; 1 px = 0.0323 m).
// Everything plan-specific lives in this file; app.js, engine.js and exterior.js are shared by every plan.
const W2 = { sill: .6, top: 2.3, rail: true };   // the finished home's black two-over-two windows: a pair of single-hung units, sill low
export const PLAN = {
  name: 'The Cypress', short: 'Cypress', brand: 'Homefront', builder: 'Homefront Builders',
  where: 'The Cypress \u00b7 Single level \u00b7 Clarksville, TN',
  shownAt: 'a finished Cypress at Fawn Meadows, Clarksville',
  sqft: '2,650', beds: '4', baths: '2', garage: '3-car',
  hero: { kicker: 'Homefront Builders \u00b7 The Cypress', title: 'Everything on <em>one level,</em> nothing left out.' },
  cta: 'Request the booklet',
  logo: { light: 'img/hf-seal.png', dark: 'img/hf-seal-ink.png' },
  scale: { S: 0.0323, ox: 380, oy: 428 },
  style: { brick: 'white', mortar: '#d6d2ca', siding: '#e6e4de', batten: '#f1efe9', siding2: '#74492f', batten2: '#7e5034', trim: 0x1b1c1d,
    scan: { stone: ['ledge', 2.5, 1.6, 1.3, 0x6a6c70], siding2: ['cedarh', 1.7, 1.7, 1.2, 0xe6cdb8] } },   // the finished Cypress: white painted brick, horizontal cedar over dark stacked stone, white board-and-batten in the entry gable
  elevations: [
    { id: '1', name: 'Exterior 1: white brick and cedar', img: 'img/c-elev-1.jpg', default: true },
    { id: '2', name: 'Exterior 2: tan brick and charcoal', img: 'img/c-elev-2.jpg',   // the finished Cypress at Fawn Meadows: tan brick gables, charcoal board-and-batten and lap siding, white stacked stone
      style: { brickId: 'myrtle', brickTint: 0xd1c2c4, siding: '#3b3e43', batten: '#34373b', siding2: '#3b3e43', siding2Lap: true, scan: { stone: ['ledgew', 2.5, 1.6, 1.3] } } }
  ],
  finish: { cab: 'paintNavy', hood: 'paintNavy', isl: 'walnutCab', van: 'walnutCab', pull: 'gold', splash: 'quartz', mirror: 'gold', fixture: 'gold', pendant: 'gold', tap: 'gold', dropZone: 'paintNavy', gas: 'black', stoolSeat: 'cognac' },   // the finished Cypress at 24 Fawn Meadows: slate-blue cabinets, a stained island and vanities, quartz slab backsplash, gold hardware
  exterior: { target: [380, 428], height: 4.2, distance: 34, shift: .16, back: true },
  roofs: [   // every roof bears on the 3.0 m wall top so all eaves share one fascia line
    { rect: [53, 133, 706, 578], base: 3.0, pitch: 30, oh: .45, floor: 'main' },
    { rect: [53, 413, 297, 712], base: 3.0, pitch: 30, oh: .45, floor: 'main' },   // garage hip: the cedar bay beside the gable sits under it
    { rect: [53, 470, 207, 723], base: 3.0, pitch: 38, oh: .45, floor: 'main', gable: 'front', end: 'brick' },
    { rect: [297, 560, 392, 640], base: 3.0, pitch: 22, oh: .35, floor: 'main' },
    { rect: [398, 340, 520, 636], base: 3.0, pitch: 48, oh: .3, floor: 'main', gable: 'front', end: 'siding' },   // tall board-and-batten entry gable, its far side tucked behind the study gable (front kept behind the study's gable face so its rake ends at the study roof)
    { rect: [473, 430, 588, 643], base: 3.0, pitch: 38, oh: .45, floor: 'main', gable: 'front', end: 'brick' }
  ],
  lights: { coach: [[53, 428, 'w'], [53, 600, 'w'], [53, 708, 'w'], [400, 592], [464, 592]], coachY: 2.4 },
  site: {
    drives: [[-200, 405, 53, 731], [-200, 731, -70, 1150]],
    walks: [[-700, 1000, 1500, 1040], [414, 659, 450, 1000]],
    steps: [{ rect: [398, 640, 468, 659], n: 2 }],
    beds: [[53, 723, 207, 752], [207, 712, 297, 741], [297, 640, 392, 664], [473, 643, 588, 671], [588, 577, 706, 605], [706, 190, 734, 560]]
  },
  editorial: {
    h2: 'The <em>Cypress,</em> in three dimensions.',
    lede: 'Everything on one level, with the bedrooms split to either side of the living room. The primary suite and its two walk-in closets sit across the back, Bedrooms 2 and 3 share a hall bath on the far side, and a study by the front door works as a fourth bedroom.',
    gallery: [['img/c-f-22.jpg', 'The great room under exposed wood beams'], ['img/c-f-36.jpg', 'The stained island against slate-blue cabinets'], ['img/c-f-55.jpg', 'The primary bath, tub and shower behind glass']],
    numbers: [['2,650', 'square feet'], ['4', 'bedrooms'], ['2', 'baths'], ['3-car', 'garage']],
    closerKicker: 'Build the Cypress',
    closer: 'Choose your lot and selections, or have the plan adjusted to fit. Call Homefront Builders or request the full plan booklet.',
    phone: '(931) 221-2566',
    fine: 'The 3D model and exterior are built to scale from the Cypress plan drawing; furniture, landscaping and finishes are illustrative and dimensions are approximate. Photos show a finished Cypress at Fawn Meadows, Clarksville, whose exterior is the second Exterior option; selections vary from home to home.'
  },
  floors: [
    {
      id: 'main', label: 'Main floor', height: 2.15, elev: 0,
      cladding: 'brick', shellTop: 3.0, winTop: 2.45,
      facade: { short: 'One level', sub: 'Four bedrooms, living, kitchen, dining, 3-car garage', anchor: [175, 3.6, 723] },
      copy: { stats: [['4', 'bedrooms'], ['2', 'baths'], ['3-car', 'garage']], gold: 'Starting at 2,650 sq ft', desc: 'Everything on one level: the primary suite on one side of the living room, two bedrooms and a hall bath on the other, a study by the front door, covered patios front and back, and a side-entry 3-car garage.' },
      doorLight: [432, 592],
      polygon: [[53,170],[153,170],[153,133],[297,133],[297,173],[413,173],[413,250],[585,250],[585,172],[706,172],[706,577],[588,577],[588,643],[473,643],[473,592],[392,592],[392,578],[297,578],[297,712],[207,712],[207,723],[53,723]],
      patches: [
        { mat: 'marble', poly: [[53,170],[153,170],[153,351],[53,351]] },
        { mat: 'marble', poly: [[53,351],[155,351],[155,371],[201,371],[201,412],[53,412]] },
        { mat: 'marble', poly: [[620,332],[706,332],[706,418],[620,418]] },
        { mat: 'conc', poly: [[53,413],[253,413],[253,578],[297,578],[297,712],[207,712],[207,723],[53,723]] }
      ],
      outdoor: [
        { mat: 'paver', poly: [[413,168],[585,168],[585,250],[413,250]] },
        { mat: 'paver', poly: [[297,578],[392,578],[392,640],[297,640]] },
        { mat: 'paver', poly: [[392,592],[473,592],[473,640],[392,640]] }
      ],
      walls: [
        // exterior, clockwise from the primary bath
        { a:[53,170], b:[153,170], ext:1 },
        { a:[153,170], b:[153,133], ext:1 },
        { a:[153,133], b:[297,133], ext:1, open:[[180,268,'window']] },
        { a:[297,133], b:[297,173], ext:1 },
        { a:[297,173], b:[413,173], ext:1, open:[[312,385,'window']] },
        { a:[413,173], b:[413,250], ext:1, open:[[199,226,'door']] },
        { a:[413,250], b:[585,250], ext:1, open:[[438,470,'windowLow'],[482,516,'windowLow'],[528,560,'windowLow']] },
        { a:[585,250], b:[585,172], ext:1 },
        { a:[585,172], b:[706,172], ext:1, open:[[618,675,'window']] },
        { a:[706,172], b:[706,577], ext:1, open:[[367,390,'window']] },
        { a:[706,577], b:[588,577], ext:1, clad:'siding2', wain:.6, open:[[624,678,'window',W2]] },
        { a:[588,577], b:[588,643], ext:1 },
        { a:[588,643], b:[473,643], ext:1, band:0, open:[[503,557,'window',W2]] },
        { a:[473,643], b:[473,592], ext:1 },
        { a:[473,592], b:[392,592], ext:1, clad:'siding2', open:[[408,456,'double']] },
        { a:[392,592], b:[392,578], ext:1 },
        { a:[392,578], b:[297,578], ext:1, open:[[324,346,'window',{ sill:.6, top:2.3, mid:false, rail:true }]] },
        { a:[297,578], b:[297,712], ext:1, clad:'siding2', wain:1.55 },
        { a:[297,712], b:[207,712], ext:1, clad:'siding2', wain:1.55, open:[[230,280,'windowHigh',{ sill:1.9, top:2.42, mid:false }]] },
        { a:[207,712], b:[207,723], ext:1 },
        { a:[207,723], b:[53,723], ext:1, band:0, open:[[103,157,'window',W2]] },
        { a:[53,723], b:[53,170], ext:1, open:[[438,588,'garage'],[612,697,'garage'],[373,400,'window'],[240,278,'window']] },
        // primary suite
        { a:[153,170], b:[153,371], open:[[252,280,'door']] },
        { a:[115,233], b:[153,233] },
        { a:[120,283], b:[153,283], open:[[124,148,'door']] },
        { a:[120,283], b:[120,351] },
        { a:[53,351], b:[155,351] },
        { a:[153,283], b:[297,283], open:[[203,236,'opening']] },
        { a:[201,283], b:[201,412], open:[[300,325,'door'],[378,405,'door']] },
        { a:[238,283], b:[238,371], open:[[300,325,'door']] },
        { a:[155,371], b:[297,371], open:[[208,234,'door']] },
        // back hall, mud, pantry, garage
        { a:[297,173], b:[297,490], open:[[432,462,'opening']] },
        { a:[53,413], b:[253,413] },
        { a:[253,413], b:[253,578] },
        { a:[253,470], b:[297,470], open:[[262,287,'door']] },
        { a:[253,578], b:[297,578], open:[[262,290,'door']] },
        { a:[297,490], b:[412,490], open:[[323,348,'door']] },
        { a:[312,490], b:[312,578] },
        { a:[392,490], b:[392,578] },
        // study
        { a:[473,490], b:[473,592], open:[[518,543,'door']] },
        { a:[473,490], b:[588,490] },
        { a:[588,455], b:[588,577] },
        // bedroom wing
        { a:[585,250], b:[585,455], open:[[423,455,'opening']] },
        { a:[585,304], b:[706,304], open:[[590,616,'door'],[646,684,'door']] },
        { a:[620,304], b:[620,455], open:[[360,386,'door']] },
        { a:[620,332], b:[706,332] },
        { a:[620,418], b:[706,418] },
        { a:[585,455], b:[706,455], open:[[590,616,'door'],[646,684,'door']] }
      ],
      rooms: [
        { id:'living', n:'Living', rect:[410,250,585,490], d:'The middle of the house, open to the kitchen and dining, with a fireplace on the bedroom-wing wall and windows to the covered patio.', p:'img/c-f-19.jpg', c:'The living room under exposed wood beams and a brass ring chandelier, with a painted fireplace.' },
        { id:'kitchen', n:'Kitchen', rect:[297,292,410,490], d:'A long island facing the living room, a stovetop with hood vent and a wall oven combo along the back wall, and the pantry behind.', p:'img/c-f-35.jpg', c:'Slate-blue cabinets, double wall ovens and a quartz backsplash around a stained island under brass pendants.' },
        { id:'dining', n:'Dining', rect:[297,173,413,292], d:'At the back of the house beside the kitchen, with a door out to the covered patio.', p:'img/c-f-41.jpg', c:'The dining area, with three windows and a glass door to the patio.' },
        { id:'patio', n:'Covered patio', rect:[413,168,585,250], d:'Across the back of the living room, under the main roof, reached from the dining room.', p:'img/c-f-14.jpg', c:'The back of the house, with the covered patio across the rear.' },
        { id:'primary', n:'Primary bedroom', rect:[153,133,297,283], d:'In the back corner, away from the other bedrooms, reached down its own short hall between two walk-in closets.', p:'img/c-f-53.jpg', c:'The primary bedroom under a tray ceiling and fan, with three windows.' },
        { id:'pbath', n:'Primary bath', rect:[53,170,153,351], d:'A freestanding tub under the window between two vanities, a walk-in shower and a separate toilet room.', p:'img/c-f-58.jpg', c:'The primary bath as built in this home: stained vanities, brass mirrors and marble tile. Its tub and shower were arranged differently from the plan.' },
        { id:'wic1', n:'Walk-in closet', rect:[155,283,201,371], d:'The first of two walk-in closets off the primary suite hall.', p:'img/c-f-62.jpg', c:'A walk-in closet with built-in shelving and black hanging rods.' },
        { id:'wic2', n:'Second walk-in closet', rect:[238,283,297,371], d:'The second walk-in closet, across the hall from the first.', p:'img/c-f-60.jpg', c:'The two walk-in closets either side of the primary suite hall.' },
        { id:'laundry', n:'Laundry', rect:[53,351,201,412], d:'Beside the primary suite, with a sink counter under the window.', p:'img/c-f-64.jpg', c:'The laundry, with stained cabinets, a sink under the window and floating wood shelves.' },
        { id:'mud', n:'Mud room', rect:[253,470,312,578], d:'The way in from the garage, with a drop station along one wall.', p:'img/c-f-66.jpg', c:'A slate-blue drop zone with a wood bench, hooks and cubbies.' },
        { id:'pantry', n:'Pantry', rect:[312,490,392,578], d:'A walk-in pantry entered from the kitchen.', p:'img/c-f-69.jpg', c:'The pantry: a slate-blue cabinet run with a built-in microwave, facing white shelving.' },
        { id:'entry', n:'Entry', rect:[392,490,473,592], d:'Double front doors from the covered porch, opening straight into the living room.', p:'img/c-f-15.jpg', c:'The entry, looking back at the glass front doors.' },
        { id:'study', n:'Study / Bedroom 4', rect:[473,490,588,643], d:'Off the entry at the front of the house, with a closet and built-in bookshelf so it works as a study or a fourth bedroom.', p:'img/c-f-17.jpg', c:'The study, with a double-door closet, so it can serve as a fourth bedroom.' },
        { id:'bed3', n:'Bedroom 3', rect:[585,172,706,304], d:'Back corner of the bedroom wing, with a double-door closet.', p:'img/c-f-47.jpg', c:'Bedroom 3, under a tray ceiling with a fan.' },
        { id:'hbath', n:'Hall bath', rect:[620,332,706,418], d:'Between Bedrooms 2 and 3: vanity, tub and toilet.', p:'img/c-f-45.jpg', c:'The hall bath, with a stained double vanity, brass fixtures and a tiled tub-shower.' },
        { id:'bed2', n:'Bedroom 2', rect:[585,455,706,577], d:'Front corner of the bedroom wing, with a double-door closet.', p:'img/c-f-50.jpg', c:'Bedroom 2, under a tray ceiling with a fan.' },
        { id:'fpatio', n:'Front covered patio', rect:[297,578,392,640], d:'A second covered patio at the front, between the garage and the entry porch.', p:'img/c-f-06.jpg', c:'The front entry, between tan brick gables and charcoal board-and-batten.' },
        { id:'garage', n:'3-car garage', rect:[53,413,297,723], d:'Side-entry, with a double and a single door, entering the house through the mud room.', p:'img/c-f-09.jpg', c:'The side-entry garage, with black carriage doors on a wide concrete drive.' }
      ],
      furniture: [
        // living
        ['plainFireplace',[581,369],-90,[1.7,2.15]], ['tvMount',[581,369],-90,[1.4]],   // TV above the fireplace, facing the sofa ['ringLight',[497,369],0,[2.15,.6]],
        ['rug',[512,369],0,[3.0,3.4]], ['sectional',[468,369],90,[2.9,2.2]], ['coffeeRound',[512,369],0,[.48]],
        ['armchair',[545,318],-26], ['armchair',[540,410],-155],
        ['plant',[574,262],0,[1.6]], ['plant',[422,262],0,[1.3]],
        // dining
        ['dining',[350,232],0,[2.2,1.0,3]], ['plant',[306,183],0,[1.5]],
        // kitchen
        ['ovenTower',[308.9,305.3],90,[2.15]], ['counter',[309.2,369.5],90,[3.34,.64,true,2.15,.9]], ['range',[309.2,369.5],90],   // double wall ovens at the dining end, the cooktop and hood centred on the run
        ['island',[376,369],-90,[3.3,1.25,4]],
        ['pendant',[376,345],0,[.55,2.15]], ['pendant',[376,393],0,[.55,2.15]],
        ['fridgeSurround',[381,477.8],180,[1.75,2.15]],
        // patio
        ['rockers',[499,232],180], ['bistro',[560,206],0], ['post',[418,166],0,[2.15]], ['post',[580,166],0,[2.15]],
        // primary suite
        ['rug',[225,190],0,[3.0,3.2]], ['bed',[225,172],0,[1.95,2.15,'white','charcoal']],
        ['nightstand',[184,143.4],0], ['nightstand',[266,143.4],0], ['bench',[225,214],0,[1.4]],
        ['armchair',[274,256],-137], ['plant',[285,146],0,[1.3]],
        ['vanity',[65.4,200],90,[1.0,1]], ['tub',[72,259],90,[1.6,.78]], ['vanity',[65.4,318],90,[1.0,1]],
        ['shower',[134,201],0,[1.1,1.8]], ['toilet',[137,337.8],180],
        ['closetRod',[163.8,328],90,[2.5]], ['closetRod',[286.2,328],-90,[2.5]], ['closetRod',[262,360.2],180,[1.0]],
        // laundry, mud, pantry
        ['washer',[113,362.9],0], ['washer',[135,362.9],0], ['wallCab',[124,358.6],0,[1.36,2.15,'walnutCab']],
        ['counter',[66,390],90,[1.2,.6,false,2.15,0,'walnutCab',[0,0],0]], ['sink',[66,390],90], ['floatShelves',[80,356.9],0,[1.1]],   // stained sink cabinet under the window, wall cabinets over the machines, floating shelves beside them
        ['cubbies',[302.9,534],-90,[2.6]],
        ['pantryShelves',[319.9,548],90,[1.9,2.1,.36]], ['pantryRun',[380.4,533.4],-90,[2.62,.62,2.15,'paintNavy',-1]],   // white built-in shelving facing a navy cabinet run with the microwave by the door; front wall left clear for the pantry window
        // entry + study
        ['rug',[432,555],0,[1.6,2.0,'rugDark']], ['plant',[462,502],0,[1.1]],
        ['shelves',[497,497],0,[1.5,2.1,.32]], ['desk',[575,580],-90], ['rug',[530,575],0,[2.2,2.8]], ['armchair',[497,618],137,['cream']],
        // bedroom wing
        ['bed',[668.4,238],-90,[1.55,2.05,'white','sage']], ['nightstand',[695.5,203.2],-90], ['nightstand',[695.5,272.8],-90], ['rug',[655,238],0,[2.0,2.6]],
        ['vanity',[663,343],0,[1.8,2,true]], ['builtTub',[648,404.5],180,[1.55,.72,'r']], ['toilet',[690,404.8],180],
        ['bed',[668.4,521],-90,[1.55,2.05,'white','linen']], ['nightstand',[695.5,486.2],-90], ['nightstand',[695.5,555.8],-90], ['rug',[655,521],0,[2.0,2.6]], ['plant',[597,566],0,[1.1]],
        // front patios + garage
        ['post',[392,637],0,[2.15]],
        ['car',[158,478],-90,['carGray','truck']], ['car',[150,552],-90,['carWhite','suv']], ['car',[150,655],-90,['carBlue','sedan']]
      ]
    }
  ]
};
