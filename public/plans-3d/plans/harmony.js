// The Harmony, traced from Homefront's main floor plan sheet and the upper floor plan drawing (main-sheet pixels; 1 px = 0.033 m).
// The upper drawing was scaled and shifted onto the main sheet (stair and outside walls line up) before tracing.
export const PLAN = {
  name: 'The Harmony', short: 'Harmony', brand: 'Homefront', builder: 'Homefront Builders',
  where: 'The Harmony \u00b7 Two stories \u00b7 Clarksville, TN',
  shownAt: 'a finished Harmony at Longview, Clarksville',
  sqft: '2,860', beds: '4', baths: '3.5', garage: '2-car',
  hero: { kicker: 'Homefront Builders \u00b7 The Harmony', title: 'The primary suite <em>on the main,</em> room for everyone above.' },
  cta: 'Request the booklet',
  logo: { light: 'img/hf-seal.png', dark: 'img/hf-seal-ink.png' },
  scale: { S: 0.033, ox: 370, oy: 465 },
  style: { brick: 'red', mortar: '#cfc8bd', siding: '#4d4844', batten: '#57524d' },
  finish: { cab: 'maple', hood: 'maple', isl: 'paintSage', van: 'paintSage', splash: 'subway', pull: 'gold', fixture: 'gold', mirror: 'gold', pendant: 'gold', tap: 'gold', locker: 'paintSage', dropZone: 'paintSage', stoolSeat: 'cognac' },   // 41 Longview: maple cabinets and hood, a green island and vanities, gold hardware and drum pendants
  exterior: { target: [370, 465], height: 4.2, distance: 30, shift: .16, back: true },
  roofs: [
    { rect: [168, 292, 575, 637], base: 5.95, pitch: 24, oh: .45, floor: 'upper' },
    { rect: [320, 560, 503, 700], base: 5.95, pitch: 42, oh: .4, floor: 'upper', gable: 'front', end: 'siding' },
    { rect: [168, 560, 265, 640], base: 5.95, pitch: 45, oh: .35, floor: 'upper', gable: 'front', end: 'brick' },
    { rect: [320, 232, 573, 330], base: 3.2, pitch: 20, oh: .45, floor: 'main' },
    { rect: [163, 180, 320, 300], base: 3.0, pitch: 20, oh: .35, floor: 'main' },
    { rect: [320, 688, 512, 712], base: 3.2, pitch: 22, oh: .3, floor: 'main' },
    { rect: [262, 612, 322, 668], base: 3.2, pitch: 22, oh: .3, floor: 'main' }   // porch and garage eyebrow share one eave line
  ],
  lights: { coach: [[330, 700], [502, 700], [270, 620]], coachY: 2.3 },
  site: {
    drives: [[320, 700, 512, 1100]],
    walks: [[-700, 1080, 1500, 1115], [270, 662, 318, 718], [270, 700, 320, 718]],
    beds: [[166, 648, 265, 676], [512, 650, 575, 678], [140, 300, 166, 640]]
  },
  both: { stats: [['4', 'bedrooms'], ['3.5', 'baths'], ['2', 'floors']], gold: 'Starting at 2,860 sq ft', desc: 'Both floors, pulled apart so you can see how they stack: the primary suite and living spaces below, three bedrooms and a bonus room above, with the living room and study open to the upper floor.' },
  editorial: {
    h2: 'The <em>Harmony,</em> in three dimensions.',
    lede: 'The primary suite stays on the main floor beside a study. Three more bedrooms and a bonus room go upstairs, and the living room, foyer and study open up to the floor above.',
    gallery: [['img/h-stair.jpg', 'The stairwell in deep green'], ['img/h-kitchen.jpg', 'A green island under brass pendants'], ['img/h-bath.jpg', 'The primary bath in pale green tile']],
    numbers: [['2,860', 'square feet'], ['4', 'bedrooms'], ['3.5', 'baths'], ['2-car', 'garage']],
    closerKicker: 'Build the Harmony',
    closer: 'Choose your lot and selections, or have the plan adjusted to fit. Call Homefront Builders or request the full plan booklet.',
    phone: '(931) 221-2566',
    fine: 'The 3D model and exterior are built to scale from the Harmony plan drawings; furniture, landscaping and finishes are illustrative and dimensions are approximate. Photos show a finished Harmony at Longview, Clarksville; selections vary from home to home.'
  },
  floors: [
    {
      id: 'main', label: 'Main floor', height: 2.15, elev: 0,
      cladding: 'brick', shellTop: 3.2, winTop: 2.5,
      facade: { short: 'Main', sub: 'Primary suite, living, kitchen, dining, study, 2-car garage', anchor: [166, 2.4, 648] },
      copy: { stats: [['1', 'bedroom'], ['1\u00bd', 'baths'], ['1', 'study']], gold: 'Starting at 2,860 sq ft', desc: 'The primary suite at the back corner with its own bath and long walk-in closet, a two-story living room with a fireplace, the kitchen and dining under a 9 ft ceiling, a study off the foyer, and the laundry, mud room and powder room by the garage.' },
      doorLight: [290, 620],
      polygon: [[166,290],[320,290],[320,232],[573,232],[573,650],[512,650],[512,700],[320,700],[320,620],[265,620],[265,648],[166,648]],
      patches: [
        { mat: 'marble', poly: [[478,385],[573,385],[573,548],[540,548],[540,490],[478,490]] },
        { mat: 'marble', poly: [[320,485],[512,485],[512,545],[320,545]] },
        { mat: 'conc', poly: [[320,545],[512,545],[512,700],[320,700]] }
      ],
      outdoor: [
        { mat: 'paver', poly: [[163,180],[320,180],[320,290],[163,290]] },
        { mat: 'paver', poly: [[265,620],[320,620],[320,662],[265,662]] }
      ],
      walls: [
        { a:[166,290], b:[320,290], ext:1, open:[[188,212,'window'],[232,255,'window'],[275,300,'window']] },
        { a:[320,290], b:[320,232], ext:1, open:[[250,278,'door']] },
        { a:[320,232], b:[573,232], ext:1, open:[[345,420,'window'],[485,530,'window']] },
        { a:[573,232], b:[573,650], ext:1, open:[[278,310,'window'],[398,432,'window']] },
        { a:[573,650], b:[512,650], ext:1, open:[[530,558,'window']] },
        { a:[512,650], b:[512,700], ext:1 },
        { a:[512,700], b:[320,700], ext:1, open:[[338,490,'garage',{ lites: 'top' }]] },   // 41 Longview: carriage door with a row of lites
        { a:[320,700], b:[320,620], ext:1 },
        { a:[320,620], b:[265,620], ext:1, open:[[277,304,'front']] },
        { a:[265,620], b:[265,648], ext:1 },
        { a:[265,648], b:[234,648], ext:1 },
        { a:[234,648], b:[189,648], ext:1, clad:'siding', open:[[199,224,'window',{ sill: .45, top: 2.45, mid: false }]] },   // 41 Longview: a dark board-and-batten strip down the left gable with tall narrow windows
        { a:[189,648], b:[166,648], ext:1 },
        { a:[166,648], b:[166,290], ext:1, open:[[307,333,'window'],[413,440,'window']] },
        { a:[166,451], b:[270,451] },
        { a:[166,520], b:[265,520] },
        { a:[265,451], b:[265,481] },
        { a:[265,520], b:[265,620], open:[[555,590,'door']] },
        { a:[445,232], b:[445,455] },
        { a:[478,385], b:[573,385], open:[[510,533,'door']] },
        { a:[478,385], b:[478,490] },
        { a:[320,455], b:[445,455] },
        { a:[445,425], b:[478,425], open:[[449,473,'door']] },   // primary suite door across the vestibule, as drawn; the vestibule is open to the hall
        { a:[512,490], b:[573,490], open:[[515,537,'door']] },   // starts where the 485 wall ends, so the two never run side by side
        { a:[540,490], b:[540,548], open:[[492,514,'door']] },
        { a:[540,548], b:[573,548] },
        { a:[320,485], b:[512,485], open:[[370,392,'door'],[440,465,'door']] },
        { a:[320,485], b:[320,545], open:[[500,525,'door']] },
        { a:[368,485], b:[368,545] },
        { a:[432,485], b:[432,545] },
        { a:[512,485], b:[512,650] },
        { a:[320,545], b:[512,545], open:[[405,428,'door']] }
      ],
      rooms: [
        { id:'living', n:'Living', rect:[166,290,320,455], d:'Two stories tall, with a fireplace on the outside wall, a row of windows to the covered porch and the stair along one side.', p:'img/h-r-p10.jpg', c:'A two-story wall of windows and a stacked-stone fireplace.' },
        { id:'kitchen', n:'Kitchen', rect:[320,320,445,455], d:'An island facing the living room, with the stovetop and hood along the wall and counter wrapping the corner.', p:'img/h-r-p14.jpg', c:'Maple cabinets around a green island with brass pendants.' },
        { id:'dining', n:'Dining', rect:[320,232,445,320], d:'A 9 ft ceiling, with a door out to the covered porch.', p:'img/h-r-p13.jpg', c:'The dining area under a ring chandelier, by a big window.' },
        { id:'primary', n:'Primary bedroom', rect:[445,232,573,385], d:'The main-floor primary suite at the back corner, entered past the kitchen, with the bath and closet behind.', p:'img/h-r-p20.jpg', c:'The primary bedroom, with a fan and windows on two walls.' },
        { id:'pbath', n:'Primary bath', rect:[478,385,573,490], d:'A long double vanity, a freestanding tub, a walk-in shower and a private toilet room.', p:'img/h-r-p22.jpg', c:'A freestanding tub, green herringbone tile and a walk-in shower.' },
        { id:'wic', n:'Walk-in closet', rect:[512,548,573,650], d:'A long walk-in closet running behind the bath along the side of the garage.', p:'img/h-r-p26.jpg', c:'The primary walk-in closet, lined with shelving.' },
        { id:'laundry', n:'Laundry', rect:[432,485,512,545], d:'Between the mud room and the primary suite, with a sink beside the washer and dryer.', p:'img/h-r-p40.jpg', c:'Green cabinets, a sink and a locker wall in the laundry.' },
        { id:'mud', n:'Mud room', rect:[368,485,432,545], d:'The way in from the garage, with a drop station.', p:'img/h-r-p40.jpg', c:'The drop zone lockers and bench, shared with the laundry.' },
        { id:'powder', n:'Powder room', rect:[320,485,368,545], d:'A half bath off the hall by the foyer.', p:'img/h-r-p42.jpg', c:'The powder room, with a wood vanity and brass fixtures.' },
        { id:'study', n:'Study', rect:[166,520,265,648], d:'Off the foyer behind double doors, open to the floor above with tall windows to the front.', p:'img/h-r-p7.jpg', c:'The study, finished in deep green with picture-frame wall panels.' },
        { id:'foyer', n:'Foyer', rect:[265,455,320,620], d:'From the covered front porch past the study to the stair and living room.', p:'img/h-r-p6.jpg', c:'The foyer hall, with a green door and glass-panel doors.' },
        { id:'porch', n:'Covered porch', rect:[163,180,320,290], d:'Across the back of the living room, reached from the dining room.', p:'img/h-r-p43.jpg', c:'The covered back porch, looking out to the trees.' },
        { id:'garage', n:'2-car garage', rect:[320,545,512,700], d:'A double door at the front, entering through the mud room.', p:'img/h-r-p41.jpg', c:'The 2-car garage.' }
      ],
      furniture: [
        ['panelFireplace',[171.5,370],90,[1.8,2.15,'stone']], ['tvMount',[171.5,370],90,[1.4]],   // TV above the fireplace, facing the sofa
        ['rug',[228,370],0,[3.0,3.2]], ['sectional',[283,370],-90,[2.8,2.2]], ['coffeeRound',[228,370],0,[.48]],
        ['armchair',[204,320],26], ['armchair',[204,420],155], ['plant',[308,302],0,[1.5]],
        ['dining',[382,275],0,[2.0,1.0,3]], ['ringLight',[382,275],0,[2.15,.5]], ['plant',[433,244],0,[1.3]],
        ['island',[363,364],90,[2.6,1.4,3]], ['pendant',[363,345],0,[.55,2.15]], ['pendant',[363,383],0,[.55,2.15]],
        ['fridge',[431.8,338],-90], ['counter',[433,395.2],-90,[2.52,.64,true,2.15,.9,null,[0,.29]]], ['range',[433,395.2],-90], ['counter',[384.6,443],180,[3.83,.64,true,2.15]],   // L: the front run turns the corner, the side run butts into it,
        ['rug',[520,305],0,[3.0,3.2]], ['bed',[534.7,305],-90,[1.95,2.15,'white','sage']], ['nightstand',[562.7,264.8],-90], ['nightstand',[562.7,345.2],-90],
        ['tvWall',[453.6,305],90,[1.8]], ['armchair',[470,256],45], ['plant',[562,244],0,[1.1]],
        ['vanity',[489,438],90,[2.4,2]], ['tub',[555,418],90,[1.5,.78]], ['shower',[556,466],0,[.9,.9]], ['toilet',[557,535.1],180],
        ['closetRod',[522.6,600],90,[3.0]], ['closetRod',[561,600],-90,[3.0]],
        ['washer',[470,533.3],180], ['washer',[492,533.3],180], ['counter',[446,533.6],180,[.8,.6,false,2.15,0,'paintSage']],
        ['cubbies',[423.1,507],-90,[1.0]],
        ['vanity',[356,495.8],0,[.8,1]], ['toilet',[358,532.1],180],
        ['desk',[178.7,585],90], ['shelves',[195,527],0,[1.3,2.1,.32]], ['armchair',[238,624],-137,['cream']], ['rug',[215,585],0,[2.2,2.6]],
        ['rug',[292,580],0,[1.2,2.2,'rugDark']],
        ['stair',[268,496],180,[8,.24,.2,1.0]], ['stair',[200,467],0,[8,.24,.2,1.0,'oak',1.6]],
        ['car',[370,623],0,['carWhite','suv']], ['car',[461,623],0,['carRed','sedan']],
        ['rockers',[215,270],180], ['bistro',[272,213],90], ['post',[170,185],0,[2.15]], ['post',[312,185],0,[2.15]]
      ]
    },
    {
      id: 'upper', label: 'Upper floor', height: 2.05, elev: 3.2,
      cladding: 'brick', shellTop: 2.75, winTop: 2.3,
      facade: { short: 'Upper', sub: 'Three bedrooms, bonus room, two baths', anchor: [168, 2.0, 640] },
      copy: { stats: [['3', 'bedrooms'], ['2', 'baths'], ['1', 'bonus room']], gold: 'Open to below', desc: 'Three bedrooms and two full baths around a landing that looks down into the living room, foyer and study, with a bonus room at the top of the stair.' },
      polygon: [[168,292],[575,292],[575,637],[503,637],[503,700],[320,700],[320,640],[168,640]],
      holes: [
        [[168,292],[320,292],[320,452],[270,452],[270,510],[168,510]],
        [[168,520],[260,520],[260,640],[168,640]],
        [[266,545],[318,545],[318,612],[266,612]]
      ],
      patches: [
        { mat: 'marble', poly: [[470,395],[575,395],[575,505],[470,505]] },
        { mat: 'marble', poly: [[350,520],[445,520],[445,590],[350,590]] }
      ],
      walls: [
        { a:[168,292], b:[575,292], ext:1, open:[[190,212,'window'],[232,255,'window'],[275,300,'window'],[380,410,'window'],[490,540,'window']] },
        { a:[575,292], b:[575,637], ext:1, open:[[322,365,'window'],[466,492,'window'],[560,600,'window']] },
        { a:[575,637], b:[503,637], ext:1, open:[[525,555,'window']] },
        { a:[503,637], b:[503,700], ext:1, clad:'siding' },
        { a:[503,700], b:[320,700], ext:1, clad:'siding', open:[[380,440,'window']] },
        { a:[320,700], b:[320,640], ext:1, clad:'siding' },
        { a:[320,640], b:[234,640], ext:1, open:[[285,305,'window']] },
        { a:[234,640], b:[189,640], ext:1, clad:'siding', open:[[199,224,'window',{ sill: .55, top: 2.2, mid: false }]] },
        { a:[189,640], b:[168,640], ext:1 },
        { a:[168,640], b:[168,292], ext:1, open:[[307,333,'window'],[413,440,'window']] },
        { a:[320,292], b:[320,486] },   // bonus / open-to-below wall continues down the closet side, as drawn
        { a:[170,452], b:[270,452], h:1.0 },
        { a:[270,452], b:[320,452], h:1.0 },
        { a:[270,482], b:[270,510], h:1.0 },
        { a:[168,510], b:[270,510], h:1.0 },
        { a:[318,545], b:[318,590], h:1.0 },
        { a:[266,612], b:[318,612], h:1.0 },
        { a:[168,520], b:[260,520], h:1.0 },
        { a:[260,520], b:[260,640], h:1.0 },
        { a:[266,545], b:[318,545], h:1.0 },
        { a:[266,545], b:[266,612], h:1.0 },
        { a:[320,454], b:[405,454], open:[[345,363,'door'],[363,381,'door']] },   // bonus closet front, double doors
        { a:[320,486], b:[440,486], open:[[409,434,'door']] },   // bonus room door from the hall, at the end of the nook past the closet
        { a:[405,454], b:[405,486] },
        { a:[440,292], b:[440,486] },   // bonus / Bedroom 4 wall runs the full depth of the bonus room
        { a:[440,461], b:[470,461], open:[[448,469,'door']] },   // Bedroom 4 door at the hall end of its entry passage, as drawn
        { a:[470,395], b:[470,637], open:[[482,504,'door'],[531,555,'door']] },
        { a:[470,408], b:[575,408], open:[[505,522,'door'],[522,539,'door']] },   // Bedroom 4 closet front, double doors
        { a:[470,432], b:[575,432] },
        { a:[470,505], b:[575,505] },
        { a:[470,529], b:[575,529], open:[[505,522,'door'],[522,539,'door']] },   // Bedroom 3 closet front, double doors
        { a:[350,520], b:[445,520], open:[[386,412,'door']] },   // one door from the hall alcove, as drawn
        { a:[350,520], b:[350,590] },
        { a:[445,520], b:[445,590] },
        { a:[320,590], b:[470,590], open:[[335,360,'door']] },
        { a:[320,590], b:[320,640] },
        { a:[450,590], b:[450,700], open:[[645,670,'door']] },
        { a:[450,637], b:[503,637] }
      ],
      rooms: [
        { id:'bonus', n:'Bonus room', rect:[320,292,440,454], d:'Across the back beside the open living room, with a double-door closet and its own door from the upstairs hall.', p:'img/h-r-p34.jpg', c:'The bonus room upstairs, with a fan and a window.' },
        { id:'bcloset', n:'Bonus closet', rect:[320,454,405,486], d:'A double-door closet off the bonus room.', p:'img/h-r-p33.jpg', c:'The bonus closet, with rods and a shelf tower.' },
        { id:'landing', n:'Landing', rect:[270,486,440,520], d:'Looks down over the living room on one side and the foyer and study on the other.', p:'img/h-r-p19.jpg', c:'The upstairs landing, with the open railing over the stair.' },
        { id:'bed4', n:'Bedroom 4', rect:[440,292,575,408], d:'Back corner bedroom with a double-door closet along the bath wall.', p:'img/h-r-p27.jpg', c:'Bedroom 4, under a tray ceiling with a fan.' },
        { id:'bath3', n:'Bath 3', rect:[470,432,575,505], d:'A full bath with tub off the hall, between Bedrooms 3 and 4.', p:'img/h-r-p30.jpg', c:'A green vanity and a tub-shower in Bath 3.' },
        { id:'bed3', n:'Bedroom 3', rect:[470,529,575,637], d:'Front corner bedroom on the right with a double-door closet.', p:'img/h-r-p31.jpg', c:'Bedroom 3, under a tray ceiling with a fan.' },
        { id:'bath2', n:'Bath 2', rect:[350,525,445,590], d:'A full bath off the landing, by Bedroom 2.', p:'img/h-r-p38.jpg', c:'Bath 2, with a green vanity and a tub-shower.' },
        { id:'bed2', n:'Bedroom 2', rect:[320,590,450,700], d:'Over the garage under the big front gable, with its own walk-in closet.', p:'img/h-r-p36.jpg', c:'Bedroom 2, under a tray ceiling with a fan.' }
      ],
      furniture: [
        ['sofa',[336,365],90,[2.4]], ['rug',[380,365],0,[2.6,3.0,'rugDark']], ['coffeeRect',[380,365],90,[1.1,.6]], ['tvWall',[431.4,365],-90,[1.8]], ['desk',[418,305],0], ['plant',[330,302],0,[1.4]],
        ['bed',[538.2,340],-90,[1.55,2.05,'white','sage']], ['nightstand',[564.7,305.9],-90], ['nightstand',[564.7,374.1],-90], ['rug',[525,340],0,[2.0,2.6]],
        ['vanity',[479,452],90,[.9,1]], ['closetRod',[522,420],0,[2.9]], ['closetRod',[522,517],180,[2.9]], ['toilet',[560.8,447],-90], ['builtTub',[522,491.8],180,[1.55,.72]],
        ['bed',[538.2,571],-90,[1.55,2.05,'white','linen']], ['nightstand',[564.7,536.9],-90], ['nightstand',[564.7,605.1],-90], ['rug',[525,571],0,[2.0,2.6]],
        ['vanity',[358.2,556],90,[.9,1]], ['toilet',[400,578],180], ['builtTub',[431.8,554],-90,[1.55,.72]],
        ['bed',[356.8,656],90,[1.55,2.05,'white','charcoal']], ['nightstand',[330.3,621.9],90], ['nightstand',[330.3,690.1],90], ['rug',[372,657],0,[2.0,2.6]],
        ['closetRod',[491,668],-90,[1.8]]
      ]
    }
  ]
};
