// The Magnolia, traced from Homefront's main and upper floor plan sheets (plan pixels; 1 px = 0.0366 m).
// Everything plan-specific lives in this file; app.js, engine.js and exterior.js are shared by every plan.
export const PLAN = {
  name: 'The Magnolia', short: 'Magnolia', brand: 'Homefront', builder: 'Homefront Builders',
  where: 'The Magnolia \u00b7 Two stories \u00b7 Clarksville, TN',
  shownAt: 'a finished Magnolia at Longview, Clarksville',
  sqft: '2,650', beds: '5', baths: '3', garage: '3-car',
  hero: { kicker: 'Homefront Builders \u00b7 The Magnolia', title: 'Two floors, <em>five bedrooms,</em> one Magnolia.' },
  cta: 'Request the booklet',
  logo: { light: 'img/hf-seal.png', dark: 'img/hf-seal-ink.png' },
  finish: { cab: 'paintOlive', upper: 'paintOlive', hood: 'paintOlive', isl: 'paintOlive', van: 'paintBlueGrey', top: 'blackQuartz', pull: 'black', fixture: 'black', dropZone: 'paintBlack', tap: 'black', stoolSeat: 'leatherBlack' },   // washed-out grey-olive kitchen with black tops; light grey-blue bath vanities
  scale: { S: 0.0366, ox: 380, oy: 470 },              // metres per plan px; plan px at world origin
  style: { brick: 'charcoal', mortar: '#8d8984', siding: '#77797b', batten: '#808285' },   // 44 Longview: mid-grey board-and-batten and lap above charcoal brick                         // exterior.js presets: brick charcoal|red|tan|white, siding/batten hex, trim
  // exterior looks from the floor plan book. A is the photographed home (the base model); B and C change only the outside
  elevations: [
    { id: 'A', name: 'Elevation A', img: 'img/m-elev-a.jpg' },
    { id: 'B', name: 'Elevation B', img: 'img/m-elev-b.jpg',   // modern farmhouse: a white board-and-batten front gable, charcoal lap siding, dark garage doors
      style: { siding: '#f1f0eb', batten: '#fbfbf8', siding2: '#3b4149', siding2Lap: true, garage: 0x2c3036 },
      cladding: { main: 'siding2', upper: 'siding2' },
      walls: [{ floor: 'upper', a: [372, 710], b: [247, 710], set: { clad: 'siding' } }],
      addRoofs: [{ rect: [247, 540, 372, 710], base: 6.05, pitch: 42, oh: .4, floor: 'upper', gable: 'front', end: 'siding' }] },
    { id: 'C', name: 'Elevation C', img: 'img/m-elev-c.jpg',   // craftsman: two cream board-and-batten gables, warm grey lap siding, grey garage doors
      style: { siding: '#d6cbb0', batten: '#e2d8be', siding2: '#76756e', siding2Lap: true, garage: 0x5b5f63 },
      cladding: { main: 'siding2', upper: 'siding2' },
      walls: [{ floor: 'upper', a: [372, 710], b: [247, 710], set: { clad: 'siding' } }],
      addRoofs: [{ rect: [247, 560, 338, 710], base: 6.05, pitch: 45, oh: .4, floor: 'upper', gable: 'front', end: 'siding' }, { rect: [300, 520, 372, 692], base: 6.0, pitch: 45, oh: .35, floor: 'upper', gable: 'front', end: 'siding' }] }
  ],
  exterior: { target: [374, 486], height: 4.2, distance: 30, shift: .16, back: true },
  roofs: [                                              // hip roofs over plan rectangles; floor = which floor a hover selects
    { rect: [247, 189, 537, 710], base: 5.95, pitch: 24, oh: .5, floor: 'upper' },
    { rect: [211, 640, 477, 785], base: 3.2, pitch: 20, oh: .45, floor: 'main' },
    { rect: [211, 266, 283, 712], base: 3.2, pitch: 20, oh: .45, floor: 'main' },
    { rect: [229, 187, 383, 313], base: 3.2, pitch: 20, oh: .45, floor: 'main' }
  ],
  lights: { coach: [[300, 785], [430, 785]], coachY: 2.62 },
  site: {
    drives: [[205, 785, 483, 1085]],
    walks: [[-700, 1090, 1500, 1125], [482, 700, 518, 878]],
    beds: [[186, 640, 211, 760], [522, 640, 548, 700], [525, 700, 600, 728]]
  },
  both: { stats: [['5', 'bedrooms'], ['3', 'baths'], ['2', 'floors']], gold: 'Starting at 2,650 sq ft', desc: 'Both floors, pulled apart so you can see how they stack: living spaces and a guest room below, the bedrooms above.' },
  editorial: {
    h2: 'The <em>Magnolia,</em> in three dimensions.',
    lede: 'Five bedrooms, one of them on the main floor, with 10 ft ceilings through the living and dining rooms. The primary suite, three more bedrooms, a bonus room and the laundry share the upper floor.',
    gallery: [['img/m-living2.jpg', 'The living room and its fluted fireplace wall'], ['img/m-dining.jpg', 'Kitchen and dining in black cabinetry'], ['img/m-bath.jpg', 'The primary bath in marble tile']],
    numbers: [['2,650', 'square feet'], ['5', 'bedrooms'], ['3', 'baths'], ['3-car', 'garage']],
    closerKicker: 'Build the Magnolia',
    closer: 'Choose your lot and selections, or have the plan adjusted to fit. Call Homefront Builders or request the full plan booklet.',
    phone: '(931) 221-2566',
    fine: 'The 3D model and exterior render are built to scale from the Magnolia plan drawings; furniture, landscaping and finishes are illustrative and dimensions are approximate. Photos show a finished Magnolia at Longview, Clarksville; selections vary from home to home.'
  },
  floors: [
    {
      id: 'main', label: 'Main floor', height: 2.15, elev: 0,
      cladding: 'brick', shellTop: 3.2, winTop: 2.5,
      facade: { short: 'Main', sub: 'Living, dining, kitchen, Bedroom 5, 3-car garage', anchor: [211, 2.4, 785] },
      copy: { stats: [['1', 'bedroom'], ['1', 'bath'], ['10 ft', 'ceilings']], gold: 'Starting at 2,650 sq ft', desc: 'An open kitchen, dining and living room under 10 ft ceilings, a guest bedroom and full bath by the entry, and a mud room off the 3-car garage.' },
      doorLight: [500, 626],
      polygon: [[367,187],[522,187],[522,475],[545,475],[545,572],[522,572],[522,626],[477,626],[477,785],[211,785],[211,575],[229,575],[229,266],[367,266]],
      patches: [
        { mat: 'marble', poly: [[297,470],[385,470],[385,575],[297,575]] },
        { mat: 'conc', poly: [[211,575],[457,575],[477,595],[477,785],[211,785]] }
      ],
      outdoor: [
        { mat: 'paver', poly: [[229,187],[365,187],[365,266],[229,266]] },
        { mat: 'paver', poly: [[477,626],[525,626],[525,700],[477,700]] }
      ],
      walls: [
        { a:[367,187], b:[522,187], ext:1, open:[[398,446,'window'],[452,500,'window']] },
        { a:[522,187], b:[522,475], ext:1, open:[[438,471,'window']] },
        { a:[522,475], b:[545,475], ext:1 },
        { a:[545,475], b:[545,572], ext:1 },
        { a:[545,572], b:[522,572], ext:1 },
        { a:[522,572], b:[522,626], ext:1 },
        { a:[522,475], b:[522,572], open:[[492,515,'door'],[532,555,'door']] },
        { a:[522,520], b:[545,520] },
        { a:[522,626], b:[477,626], ext:1, open:[[486,514,'front']] },
        { a:[477,626], b:[477,785], ext:1 },
        { a:[477,785], b:[211,785], ext:1, open:[[222,375,'garage',{ casing: 0xe9e8e4, glassAt: 'e' }],[391,467,'garage',{ casing: 0xe9e8e4, glassAt: 'e' }]] },   // glass-lite column, white trim, like 44 Longview
        { a:[211,785], b:[211,575], ext:1 },
        { a:[211,575], b:[229,575], ext:1 },
        { a:[229,575], b:[229,266], ext:1, open:[[282,330,'window']] },
        { a:[229,266], b:[367,266], ext:1, open:[[262,332,'slider']] },
        { a:[367,266], b:[367,187], ext:1 },
        { a:[229,470], b:[297,470], open:[[262,286,'door']] },
        { a:[297,470], b:[297,575] },
        { a:[297,470], b:[385,470] },
        { a:[385,470], b:[385,575], open:[[480,508,'door'],[530,562,'door']] },
        { a:[297,517], b:[385,517] },
        { a:[229,575], b:[457,575], open:[[300,326,'door']] },
        { a:[457,575], b:[477,595] },
        { a:[477,595], b:[477,626] },
        { a:[428,412], b:[428,519], open:[[489,515,'door']] },
        { a:[418,412], b:[522,412] },
        { a:[428,519], b:[522,519] },
        { a:[418,378], b:[418,412] },
        { a:[418,346], b:[522,346] }
      ],
      rooms: [
        { id:'living', n:'Living', rect:[367,187,522,345], d:'10 ft ceiling and a linear fireplace set into a black fluted feature wall, open to the kitchen and dining.', p:'img/m-r-p6.jpg', c:'A black slat feature wall with a linear fireplace in the living room.' },
        { id:'dining', n:'Dining', rect:[229,266,367,345], d:'10 ft ceiling, between the kitchen and the glass door to the patio, with the stair rising beyond.', p:'img/m-r-p12.jpg', c:'The dining area by the door out to the deck.' },
        { id:'kitchen', n:'Kitchen', rect:[229,345,418,470], d:'A long island with a flat overhang for seating, soft grey-olive cabinetry and a patterned range wall.', p:'img/m-r-p10.jpg', c:'Black cabinets and island, hex tile backsplash and a slatted hood.' },
        { id:'patio', n:'Covered patio', rect:[229,187,365,266], d:'Through the glass door off the dining room, a covered outdoor room across the back.', p:'img/m-r-p42.jpg', c:'The covered deck off the back of the house.' },
        { id:'bed5', n:'Bedroom 5', rect:[428,412,522,519], d:'A main-floor bedroom with a 10 ft ceiling and its own small closet, beside the entry. Works as a guest room or office.', p:'img/m-r-p20.jpg', c:'Bedroom 5 on the main floor.' },
        { id:'hbath1', n:'Hall bath', rect:[297,470,385,517], d:'A full bath with tub on the main floor, next to Bedroom 5.', p:'img/m-r-p22.jpg', c:'The main-floor hall bath, with a black vanity and a tub-shower.' },
        { id:'pantry', n:'Pantry', rect:[229,470,297,575], d:'A walk-in pantry lined with shelves, behind the kitchen.', p:'img/m-r-p18.jpg', c:'The walk-in pantry, with shelving and a black counter run.' },
        { id:'mud', n:'Mud room', rect:[297,517,385,575], d:'The everyday way in from the garage: a drop station with cubbies, hooks and a bench.', p:'img/m-r-p19.jpg', c:'A black board-and-batten drop zone with a wood bench.' },
        { id:'entry', n:'Entry', rect:[428,519,522,626], d:'The front door opens from a small covered porch into a foyer with a 10 ft ceiling.', p:'img/m-r-p5.jpg', c:'The entry, just inside the glass-panel front door.' },
        { id:'garage', n:'3-car garage', rect:[211,575,477,785], d:'A double and a single door across the front, entering the house through the mud room.', p:'img/m-r-p1.jpg', c:'The front of the house, with its 3-car garage.' }
      ],
      furniture: [
        ['flutedFireplace',[517.1,266],-90,[2.6,2.15]], ['tvMount',[517.1,266],-90,[1.4]],   // TV above the fireplace, facing the sofa
        ['rug',[452,266],0,[3.0,3.4]],
        ['sectional',[402,262],90,[2.9,2.2]],
        ['coffeeRound',[452,266],0,[.48]],
        ['armchair',[480,212],-26],
        ['armchair',[480,322],-155],
        ['plant',[378,198],0,[1.6]], ['plant',[511,334],0,[1.2]],
        ['dining',[298,316],0,[2.3,1.0,3]], ['ringLight',[298,316],0,[2.15,.5]], ['plant',[240,278],0,[1.5]],
        ['fridge',[242.1,367],90], ['counter',[241,420],90,[2.9,.64,true,2.15]],
        ['island',[342,396],0,[2.7,1.0,4]],
        ['pendant',[325,396],0,[.55,2.15]], ['pendant',[342,396],0,[.55,2.15]], ['pendant',[359,396],0,[.55,2.15]],
        ['counter',[342,459.2],180,[3.1,.64,true,2.15,.9]], ['range',[342,459.2],180],
        ['stair',[420,362],0,[9,.27,.178,1.05]], ['stair',[486,394],180,[9,.27,.178,1.05,'oak',1.6]],
        ['bed',[475,444],0,[1.55,2.05,'white','sage']], ['nightstand',[444.3,420.1],0], ['nightstand',[505.7,420.1],0], ['rug',[475,455],0,[2.0,2.6]], ['closetRod',[534.2,497],-90,[1.1]], ['closetRod',[534.2,546],-90,[1.2]],
        ['builtTub',[322,505],180,[1.55,.72]], ['vanity',[325,479.7],0,[1.1,1]], ['toilet',[354,481.6],0],
        ['pantryShelves',[237,522],90,[3.2,2.1,.32]], ['pantryShelves',[290.6,530],-90,[2.6,2.1,.32]],
        ['cubbies',[330,525.1],0,[2.2]],
        ['rug',[478,585],0,[1.4,2.2,'rugDark']], ['plant',[513,590],0,[1.1]],
        ['car',[258,700],0,['carSilver','sedan']], ['car',[339,690],0,['carBlack','truck']], ['car',[429,700],0,['carWhite','suv']],
        ['rockers',[351,226],-90], ['bistro',[258,214],0], ['post',[233,191],0,[2.15]], ['post',[361,191],0,[2.15]],
        ['post',[520,696],0,[2.15]], ['plant',[495,690],0,[1.0]]
      ]
    },
    {
      id: 'upper', label: 'Upper floor', height: 2.05, elev: 3.2,
      cladding: 'siding', shellTop: 2.75, winTop: 2.3,
      facade: { short: 'Upper', sub: 'Primary suite, three bedrooms, bonus room, laundry', anchor: [247, 2.0, 710] },
      copy: { stats: [['4', 'bedrooms'], ['2', 'baths'], ['1', 'bonus room']], gold: 'The private floor', desc: 'Every other bedroom is upstairs: the primary suite across the back beside the bonus room, with the laundry steps from the bedrooms.' },
      polygon: [[385,189],[537,189],[537,679],[430,679],[430,700],[372,700],[372,710],[247,710],[247,250],[385,250]],
      holes: [[[421,350],[530,350],[530,407],[421,407]]],
      patches: [
        { mat: 'marble', poly: [[247,398],[343,398],[343,555],[310,555],[310,500],[247,500]] },
        { mat: 'marble', poly: [[247,500],[310,500],[310,582],[247,582]] },
        { mat: 'marble', poly: [[372,582],[430,582],[430,700],[372,700]] }
      ],
      walls: [
        { a:[385,189], b:[537,189], ext:1, open:[[408,448,'window'],[470,515,'window']] },
        { a:[537,189], b:[537,679], ext:1, open:[[238,296,'window'],[458,505,'window'],[600,648,'window']] },
        { a:[537,679], b:[430,679], ext:1, open:[[458,510,'window',{ casing: 0xe9e8e4 }]] },   // white casings like 44 Longview
        { a:[430,679], b:[430,700], ext:1 },
        { a:[430,700], b:[372,700], ext:1 },
        { a:[372,700], b:[372,710], ext:1 },
        { a:[372,710], b:[247,710], ext:1, open:[[285,345,'window',{ casing: 0xe9e8e4 }]] },
        { a:[247,710], b:[247,250], ext:1, open:[[620,676,'window'],[406,446,'windowLow']] },
        { a:[247,250], b:[385,250], ext:1, open:[[288,350,'window']] },
        { a:[385,250], b:[385,189], ext:1 },
        { a:[385,250], b:[385,398], open:[[372,396,'door']] },
        { a:[385,345], b:[537,345], open:[[393,420,'door']] },
        { a:[430,408], b:[537,408] },
        { a:[421,345], b:[421,408], h:1.0 },
        { a:[247,398], b:[343,398], open:[[296,318,'door']] },
        { a:[343,398], b:[343,555], open:[[410,432,'door']] },
        { a:[385,398], b:[385,555] },
        { a:[343,555], b:[385,555] },
        { a:[310,555], b:[343,555] },
        { a:[247,500], b:[310,500] },
        { a:[310,500], b:[310,582], open:[[557,580,'door']] },
        { a:[247,582], b:[430,582], open:[[337,367,'door'],[395,420,'door']] },
        { a:[372,582], b:[372,700] },
        { a:[430,408], b:[430,679], open:[[512,540,'door'],[556,584,'door']] },
        { a:[430,550], b:[537,550] }
      ],
      rooms: [
        { id:'primary', n:'Primary bedroom', rect:[247,250,385,398], d:'Across the back of the house beside the bonus room, with windows to the yard and the bath and closet behind.', p:'img/m-r-p24.jpg', c:'The primary bedroom, with French doors to the upper deck.' },
        { id:'pbath', n:'Primary bath', rect:[247,398,343,500], d:'A freestanding tub under the window, double vanity, glass shower and a private toilet room.', p:'img/m-r-p26.jpg', c:'A long black double vanity beside the glass shower.' },
        { id:'closet', n:'Walk-in closet', rect:[343,398,385,555], d:'A long walk-in closet entered from the primary bath.', p:'img/m-r-p30.jpg', c:'The primary walk-in closet, with a shelf tower and rods.' },
        { id:'laundry', n:'Laundry', rect:[247,500,310,582], d:'Upstairs with the bedrooms, so laundry never travels a flight of stairs.', p:'img/m-r-p41.jpg', c:'The laundry, with white cabinets and a black hex tile floor.' },
        { id:'bonus', n:'Bonus room', rect:[385,189,537,345], d:'At the top of the stairs: a second living room, playroom or office.', p:'img/m-r-p31.jpg', c:'The bonus room, with windows on two walls.' },
        { id:'bed4', n:'Bedroom 4', rect:[430,408,537,550], d:'Double-door closet and room for a desk, across the hall from the primary suite.', p:'img/m-r-p33.jpg', c:'Bedroom 4, under a tray ceiling with a fan.' },
        { id:'bed3', n:'Bedroom 3', rect:[430,550,537,679], d:'Front-right bedroom with a double-door closet.', p:'img/m-r-p35.jpg', c:'Bedroom 3, under a tray ceiling with a fan.' },
        { id:'bed2', n:'Bedroom 2', rect:[247,582,372,710], d:'Front-left corner bedroom with windows on two sides.', p:'img/m-r-p39.jpg', c:'Bedroom 2, under a tray ceiling with a fan.' },
        { id:'hbath2', n:'Hall bath', rect:[372,582,430,700], d:'Double vanity and tub, shared by Bedrooms 2, 3 and 4.', p:'img/m-r-p38.jpg', c:'The upstairs hall bath, with a double black vanity.' }
      ],
      furniture: [
        ['rug',[316,302],0,[3.0,3.2]], ['bed',[316,284.6],0,[1.95,2.15,'white','charcoal']],
        ['nightstand',[279.8,259.3],0], ['nightstand',[352.2,259.3],0], ['bench',[316,325],0,[1.4]],
        ['armchair',[268,368],137], ['plant',[256,259],0,[1.4]],
        ['tub',[264,425],90,[1.6,.78]], ['shower',[268,480],0,[1.05,.95]], ['vanity',[333.3,472],-90,[1.7,2]], ['toilet',[326,543.4],180],
        ['closetRod',[375.4,477],-90,[5.2]],
        ['washer',[259,521],90], ['washer',[259,545],90], ['shelves',[254.4,570],90,[.9,1.6,.3]],
        ['rug',[470,300],0,[3.2,3.4,'rugDark']], ['sectional',[425,296],90,[3.0,2.1,'linen']], ['coffeeRect',[470,300],90,[1.2,.65]],
        ['tvWall',[528,320],-90,[1.6]], ['plant',[397,201],0,[1.7]], ['armchair',[497,226],-20,['cream']],   // TV kept clear of the east window
        ['rug',[407,490],0,[.9,4.8,'rugDark']],
        ['bed',[503.8,479],-90,[1.55,2.05,'white','sage']], ['nightstand',[527.7,448.3],-90], ['nightstand',[527.7,509.7],-90], ['desk',[462,418.2],0], ['rug',[488,481],0,[2.0,2.6]],
        ['bed',[503.8,615],-90,[1.55,2.05,'white','linen']], ['nightstand',[527.7,584.3],-90], ['nightstand',[527.7,645.7],-90], ['rug',[488,617],0,[2.0,2.6]], ['plant',[445,668],0,[1.2]],
        ['bed',[280,640],90,[1.55,2.05,'white','sage']], ['nightstand',[256.1,609.3],90], ['nightstand',[256.1,670.7],90], ['rug',[296,640],0,[2.0,2.6]], ['armchair',[352,690],-135,['cream']],
        ['vanity',[420.3,630],-90,[1.4,2]], ['toilet',[418.4,658],-90], ['builtTub',[400,686.9],180,[1.5,.72]]
      ]
    }
  ]
};
