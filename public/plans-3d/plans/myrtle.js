// The Myrtle, traced from Homefront's main and upper floor plan sheets (main-sheet pixels; 1 px = 0.0365 m).
// The optional bonus level sits over the garage; its rooms are placed from the upper sheet in main-sheet coordinates.
export const PLAN = {
  name: 'The Myrtle', short: 'Myrtle', brand: 'Homefront', builder: 'Homefront Builders',
  where: 'The Myrtle \u00b7 One level + bonus \u00b7 Clarksville, TN',
  shownAt: 'a finished Myrtle at Longview, Clarksville',
  sqft: '1,900', beds: '4', baths: '2', garage: '2-car',
  hero: { kicker: 'Homefront Builders \u00b7 The Myrtle', title: 'Four bedrooms <em>on one level,</em> a bonus room if you want it.' },
  cta: 'Request the booklet',
  logo: { light: 'img/hf-seal.png', dark: 'img/hf-seal-ink.png' },
  scale: { S: 0.0365, ox: 373, oy: 490 },
  style: { brick: 'white', mortar: '#d9d3c7', siding: '#e6e4de', batten: '#f1efe9', siding2: '#7a4e32', batten2: '#845537' },
  finish: { cab: 'paintWhite', hood: 'paintWhite', isl: 'paintGreige', van: 'paintGreige', splash: 'subway', pull: 'gold', fixture: 'gold', mirror: 'gold', pendant: 'blackMatte', tap: 'gold', dropZone: 'paintGreige', stoolSeat: 'linen' },   // 52 Longview: white cabinets and hood box, a pale greige island and vanities, gold hardware, dark dome pendants
  exterior: { target: [373, 490], height: 4.6, distance: 33, shift: .2, back: true },
  roofs: [
    { rect: [198, 246, 548, 560], base: 3.2, pitch: 24, oh: .45, floor: 'main' },
    { rect: [198, 540, 305, 692], base: 3.2, pitch: 24, oh: .45, floor: 'main' },
    { rect: [300, 598, 372, 706], base: 4.9, pitch: 28, oh: .35, floor: 'main' },
    { rect: [428, 730, 498, 748], base: 2.95, pitch: 15, oh: .15, floor: 'main' },
    { rect: [358, 143, 505, 260], base: 3.0, pitch: 20, oh: .35, floor: 'main' },
    { rect: [368, 545, 548, 737], base: 5.8, pitch: 40, oh: .4, floor: 'bonus', gable: 'front', end: 'brick' }
  ],
  lights: { coach: [[548, 600, 'e'], [548, 728, 'e'], [343, 640, 's', 3.0]], coachY: 2.4 },
  site: {
    drives: [[548, 560, 770, 745], [650, 745, 770, 1100]],
    walks: [[-700, 1060, 1500, 1095], [318, 700, 360, 780], [318, 760, 650, 780]],
    beds: [[198, 692, 305, 720], [372, 737, 548, 758], [172, 300, 198, 680]],
    steps: [{ rect: [318, 692, 362, 706], n: 2 }]   // brick steps up to the recessed entry
  },
  both: { stats: [['4', 'bedrooms'], ['2', 'baths'], ['2', 'levels']], gold: 'Starting at 1,900 sq ft', desc: 'Both levels, pulled apart: every bedroom on the main floor, with the optional bonus room lifted above the garage.' },
  editorial: {
    h2: 'The <em>Myrtle,</em> in three dimensions.',
    lede: 'Four bedrooms on one level under vaulted ceilings. Add the bonus room over the garage, or leave it off: the main floor works on its own at 1,900 sq ft, or 2,350 sq ft with the bonus.',
    gallery: [['img/y-living.jpg', 'The living room around the fireplace'], ['img/y-kitchen.jpg', 'The white kitchen and long island'], ['img/y-vanity.jpg', 'A double vanity in white cabinetry']],
    numbers: [['1,900', 'square feet'], ['4', 'bedrooms'], ['2', 'baths'], ['2,350', 'sq ft with bonus']],
    closerKicker: 'Build the Myrtle',
    closer: 'Choose your lot and selections, with or without the bonus room, or have the plan adjusted to fit. Call Homefront Builders or request the full plan booklet.',
    phone: '(931) 221-2566',
    fine: 'The 3D model and exterior are built to scale from the Myrtle plan drawings; furniture, landscaping and finishes are illustrative and dimensions are approximate. Photos show a finished Myrtle at Longview, Clarksville; selections vary from home to home.'
  },
  floors: [
    {
      id: 'main', label: 'Main floor', height: 2.15, elev: 0,
      cladding: 'brick', shellTop: 3.2, winTop: 2.6,
      facade: { short: 'Main', sub: 'Four bedrooms, living, kitchen, dining, 2-car garage', anchor: [198, 2.4, 692] },
      copy: { stats: [['4', 'bedrooms'], ['2', 'baths'], ['2-car', 'garage']], gold: 'Starting at 1,900 sq ft', desc: 'Four bedrooms on one level under 10 ft and vaulted ceilings: the primary suite in the back corner, Bedrooms 2 and 3 sharing a hall bath at the front, Bedroom 4 by the kitchen, a walk-in pantry, the laundry and a covered rear porch.' },
      doorLight: [343, 640],
      polygon: [[198,246],[548,246],[548,737],[368,737],[368,640],[305,640],[305,692],[198,692]],
      patches: [
        { mat: 'marble', poly: [[198,350],[290,350],[290,425],[198,425]] },
        { mat: 'marble', poly: [[198,560],[305,560],[305,600],[198,600]] },
        { mat: 'marble', poly: [[368,488],[443,488],[443,540],[368,540]] },
        { mat: 'conc', poly: [[368,572],[548,572],[548,737],[368,737]] }
      ],
      outdoor: [
        { mat: 'paver', poly: [[358,143],[505,143],[505,246],[358,246]] },
        { mat: 'paver', poly: [[305,640],[368,640],[368,700],[305,700]] }
      ],
      walls: [
        { a:[198,246], b:[548,246], ext:1, open:[[230,285,'window'],[365,395,'window'],[405,455,'slider'],[470,500,'window']] },
        { a:[548,246], b:[548,737], ext:1, open:[[290,340,'window'],[485,520,'window'],[605,720,'garage']] },
        { a:[548,737], b:[368,737], ext:1, band:0, open:[[426,500,'window',{ sill: .5, top: 2.3, awning: true }]] },   // 52 Longview: a wide window under a black shed awning
        { a:[368,737], b:[368,640], ext:1 },
        { a:[368,640], b:[305,640], ext:1, top:4.9, open:[[330,356,'front',{ door:'wood', hi:[3.3,4.12] }]] },
        { a:[305,640], b:[305,692], ext:1, top:4.9, clad:'siding2' },
        { a:[305,692], b:[198,692], ext:1, open:[[222,280,'window']] },
        { a:[198,692], b:[198,246], ext:1, open:[[300,345,'window'],[495,530,'window'],[630,665,'window']] },
        { a:[320,246], b:[320,465], open:[[397,425,'door']] },
        { a:[198,350], b:[320,350], open:[[222,245,'door'],[292,318,'door']] },
        { a:[290,350], b:[290,465] },
        { a:[198,425], b:[290,425], open:[[225,252,'door']] },
        { a:[198,465], b:[320,465] },
        { a:[305,465], b:[305,640], open:[[530,555,'door'],[568,592,'door'],[607,630,'door']] },
        { a:[198,560], b:[305,560] },
        { a:[198,600], b:[305,600] },
        { a:[488,378], b:[548,378] },
        { a:[509,378], b:[509,407] },
        { a:[488,407], b:[509,407] },
        { a:[488,407], b:[488,452], open:[[410,431,'door']] },
        { a:[488,436], b:[548,436] },
        { a:[368,452], b:[488,452] },
        { a:[488,455], b:[548,455], open:[[500,530,'door']] },
        { a:[413,452], b:[413,488], open:[[458,485,'door']] },
        { a:[368,488], b:[443,488] },
        { a:[443,488], b:[443,540] },
        { a:[368,488], b:[368,640], open:[[512,538,'door'],[548,572,'door']] },
        { a:[368,540], b:[548,540] },
        { a:[368,572], b:[548,572], open:[[372,398,'opening'],[512,546,'opening']] }
      ],
      rooms: [
        { id:'living', n:'Living', rect:[320,246,460,372], d:'A vaulted ceiling over the fireplace wall, open to the kitchen and dining.', p:'img/y-r-p8.jpg', c:'The living room, with a shiplap fireplace wall and doors to the porch.' },
        { id:'dining', n:'Dining', rect:[460,246,548,372], d:'Vaulted, with sliding doors out to the covered porch.', p:'img/y-r-p10.jpg', c:'The dining area, with windows on two sides.' },
        { id:'kitchen', n:'Kitchen', rect:[320,372,488,452], d:'A long island facing the living room, the range along the back wall and a walk-in pantry in the corner.', p:'img/y-r-p13.jpg', c:'White cabinets, a big island with seating and brass hardware.' },
        { id:'pantry', n:'Pantry', rect:[509,378,548,436], d:'A walk-in pantry off the kitchen, beside the fridge alcove.', p:'img/y-r-p16.jpg', c:'The walk-in pantry, lined with wraparound shelving.' },
        { id:'primary', n:'Primary bedroom', rect:[198,246,320,350], d:'A 10 ft ceiling in the back corner of the house, with the bath and walk-in closet behind.', p:'img/y-r-p19.jpg', c:'The primary bedroom, with a fan and a window.' },
        { id:'pbath', n:'Primary bath', rect:[198,350,290,425], d:'A double vanity, a walk-in shower and a toilet room.', p:'img/y-r-p21.jpg', c:'A long double vanity with a linen tower in the primary bath.' },
        { id:'closet', n:'Walk-in closet', rect:[198,425,290,465], d:'Through the primary bath.', p:'img/y-r-p22.jpg', c:'The primary walk-in closet, with shelving and hanging space.' },
        { id:'laundry', n:'Laundry', rect:[368,488,443,540], d:'Off the entry beside the garage stair, with a sink counter and a drop station.', p:'img/y-r-p35.jpg', c:'The laundry, with upper cabinets and a locker-style bench.' },
        { id:'bed4', n:'Bedroom 4', rect:[443,455,548,540], d:'A 10 ft ceiling, entered down a short hall from the entry, with a double-door closet behind the pantry.', p:'img/y-r-p25.jpg', c:'Bedroom 4, with a fan and a window.' },
        { id:'b4closet', n:'Bedroom 4 closet', rect:[488,436,548,455], d:'A double-door reach-in closet for Bedroom 4.', p:'img/y-r-p29.jpg', c:'A double-door reach-in closet.' },
        { id:'entry', n:'Entry', rect:[305,455,368,640], d:'Open to above, from the tall covered front porch to the living room and both bedroom halls.', p:'img/y-r-p5.jpg', c:'The entry hall, looking from the front door into the house.' },
        { id:'bed3', n:'Bedroom 3', rect:[198,465,305,560], d:'A 10 ft ceiling and a closet, beside the hall bath.', p:'img/y-r-p28.jpg', c:'Bedroom 3, with a fan and a window.' },
        { id:'hbath', n:'Hall bath', rect:[198,560,305,600], d:'Tub, toilet and vanity between Bedrooms 2 and 3.', p:'img/y-r-p27.jpg', c:'The hall bath, with a white vanity and a tub-shower.' },
        { id:'bed2', n:'Bedroom 2', rect:[198,600,305,692], d:'At the front of the house with a 10 ft ceiling and a closet.', p:'img/y-r-p30.jpg', c:'Bedroom 2, with a fan and a window.' },
        { id:'porch', n:'Covered porch', rect:[358,143,505,246], d:'Across the back of the living room and dining room.', p:'img/y-r-p36.jpg', c:'The covered back porch, with a ceiling fan.' },
        { id:'garage', n:'2-car garage', rect:[368,572,548,737], d:'Side-entry, with the stair up to the optional bonus room beside it.', p:'img/y-r-p3.jpg', c:'The front of the house, with the garage on the side.' }
      ],
      furniture: [
        ['panelFireplace',[323.7,305],90,[1.7,2.15,'board']], ['chandelier',[336.5,560],0,[3.6,1.3,'wheel',.36]], ['tvMount',[323.7,305],90,[1.4]],   // TV above the fireplace, facing the sofa
        ['rug',[372,305],0,[2.8,3.0]], ['sectional',[418,305],-90,[2.7,2.1]], ['coffeeRound',[372,305],0,[.45]],
        ['armchair',[348,270],26], ['floorLamp',[371,256],0], ['armchair',[346,348],155], ['plant',[536,258],0,[1.4]],
        ['dining',[504,312],90,[2.0,1.0,3]], ['ringLight',[504,312],0,[2.15,.5]],
        ['island',[416,391],0,[2.8,1.0,4]], ['pendant',[396,391],0,[.55,2.15]], ['pendant',[416,391],0,[.55,2.15]], ['pendant',[436,391],0,[.55,2.15]],
        ['counter',[427,441],180,[4.3,.64,true,2.15,.9]], ['range',[430,441],180], ['fridge',[497.1,392],-90],
        ['pantryShelves',[540.3,407],-90,[2.0,2.1,.32]], ['pantryShelves',[524,384.4],0,[.95,2.1,.32]],
        ['rug',[250,298],0,[3.0,3.0]], ['bed',[232.7,298],90,[1.95,2.15,'white','sage']], ['nightstand',[207.4,261.7],90], ['nightstand',[207.4,334.3],90], ['armchair',[300,268],-45,['cream']],
        ['vanity',[209,387],90,[1.8,2]], ['shower',[270,372],0,[1.0,1.2]], ['toilet',[278.4,414],-90],
        ['closetRod',[244,455.4],180,[3.0]],
        ['washer',[380,498.5],0], ['washer',[403,498.5],0], ['cubbies',[434.9,515],-90,[1.3]],
        ['bed',[507,508],180,[1.55,2.05,'white','linen']], ['nightstand',[476.2,532.2],180], ['nightstand',[537.8,532.2],180], ['rug',[507,506],0,[2.4,2.0]], ['closetRod',[518,445.6],0,[1.5]],
        ['stair',[405,558],0,[12,.27,.27,.85]],
        ['rug',[337,560],0,[1.2,2.6,'rugDark']],
        ['bed',[231.3,512],90,[1.55,2.05,'white','sage']], ['nightstand',[207.3,481.2],90], ['nightstand',[207.3,542.8],90], ['rug',[245,512],0,[2.0,2.4]],
        ['builtTub',[210.9,580],90,[1.35,.7]], ['toilet',[240,571.6],0], ['vanity',[270,569.7],0,[1.0,1]],
        ['bed',[231.3,646],90,[1.55,2.05,'white','charcoal']], ['nightstand',[207.3,615.2],90], ['nightstand',[207.3,676.8],90], ['rug',[245,646],0,[2.0,2.4]],
        ['car',[462,620],90,['carWhite','suv']], ['car',[462,695],90,['carGray','sedan']],
        ['rockers',[395,182],180], ['bistro',[478,195],0], ['post',[361,146],0,[2.15]], ['post',[502,146],0,[2.15]]
      ]
    },
    {
      id: 'bonus', label: 'Bonus level', height: 2.05, elev: 3.2,
      cladding: 'brick', shellTop: 2.6, winTop: 2.2,
      facade: { short: 'Bonus', sub: 'Optional bonus room over the garage, attic access', anchor: [368, 1.8, 737] },
      copy: { stats: [['1', 'bonus room'], ['+', 'attic storage'], ['2,350', 'sq ft with it']], gold: 'Optional bonus level', desc: 'Add the bonus room over the garage, or leave it off: a stair up from the main floor, a toilet and sink, a linen closet, and a doorway left of the stair into the walk-in attic.' },
      polygon: [[368,545],[548,545],[548,737],[368,737]],
      holes: [[[410,542],[505,542],[505,573],[410,573]]],
      patches: [{ mat: 'marble', poly: [[408,573],[468,573],[468,603],[408,603]] }],
      walls: [
        { a:[368,545], b:[548,545], ext:1, open:[[388,406,'door']] },
        { a:[548,545], b:[548,737], ext:1, open:[[632,667,'window']] },
        { a:[548,737], b:[368,737], ext:1, band:0, open:[[435,491,'window',{ sill: .45, top: 2.05, rail: true }]] },   // plain brick gable, the window centred above
        { a:[368,737], b:[368,545], ext:1 },
        { a:[408,545], b:[408,603] },
        { a:[408,573], b:[505,573] },
        { a:[468,573], b:[468,603] },
        { a:[505,573], b:[505,603] },
        { a:[368,603], b:[548,603], open:[[378,402,'door'],[428,452,'door'],[482,499,'door'],[508,543,'opening']] }
      ],
      rooms: [
        { id:'bonus', n:'Bonus room', rect:[368,603,548,737], d:'Over the garage under the front gable, with windows to the front and side. A playroom, office or guest room.', p:'img/y-r-p32.jpg', c:'The bonus room upstairs.' },
        { id:'attic', n:'Attic access', rect:[368,545,408,603], d:'Left of the stair, a doorway through to the walk-in attic storage over the main floor.', p:'img/y-r-p33.jpg', c:'The bonus room, with the attic access beyond.' },
        { id:'bwc', n:'Toilet and sink', rect:[408,573,468,603], d:'Beside the stair, off the bonus room.', p:'img/y-r-p34.jpg', c:'The bonus-level toilet and sink, with a wood vanity.' },
        { id:'linen', n:'Linen closet', rect:[468,573,505,603], d:'A closet between the toilet room and the stair landing.', p:'img/y-r-p31.jpg', c:'A double-door linen closet.' },
        { id:'landing', n:'Stair landing', rect:[505,542,548,603], d:'The stair from the main floor arrives here and steps down into the bonus room.', p:'img/y-r-p33.jpg', c:'The landing at the top of the stair, opening into the bonus room.' }
      ],
      furniture: [
        ['rug',[455,670],0,[3.0,3.0,'rugDark']], ['sectional',[400,670],90,[2.8,2.1,'linen']], ['coffeeRect',[455,670],90,[1.1,.6]], ['tvWall',[539,697],-90,[1.8]],
        ['desk',[468,725.5],180], ['plant',[378,727],0,[1.3]],
        ['toilet',[419.6,588],90], ['vanity',[458.3,588],-90,[.5,1]],
        ['shelves',[487,579.2],0,[.9,1.8,.3]]
      ]
    }
  ]
};
