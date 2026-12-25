// Guided ship tour: the camera goes from part to part, with a short card for each. Texts and sources for Texas: claude/tour-texas.md in the project.
// This file only looks. It never writes to the design (ST.d), so touring can't change it.
//
// TO ADD A SHIP: add an entry to TOURS under her template id.
//   sources  links this tour needs that the game's own list (SRC in index.html) lacks: {key:{t:title, s:publisher, u:address}}
//   short    the few words a source goes by on the card; its full title and publisher show on hover
//   notes    one extra line under "How do we know?" on every card of a version: {version:text}
//   places   where each part is: {part:[{v:[versions], at:[f, y, z], cam:[yaw, pitch, distance], tur:[turret numbers from 0], box:[f0, f1, y0, y1, z0, z1]}]}
//            f = share of the length from the bow, y = meters above the water, z = meters from the centerline (starboard), as in the ship models.
//            yaw 0 looks from ahead, 1.57 from starboard, 3.14 from astern. tur and box say which taps lead here; the smallest box wins.
//   cards    the stops in order: {part, v:[versions], title, what, why, change, know, src:[keys], est:true if something on the card is an estimate}
// A part without a card for a version has no stop there, so a card can't show something the ship did not have that year.
// "Why did she change?" can read the change lines of one part across versions: window.__BSD_TOURS.
window.__BSD_TOURS = (() => {
  const A = ['1914'], B = ['1918'], C = ['1927'], D = ['1944'], E = ['1944d', '1945'], OLD = [...A, ...B], WAR = [...D, ...E], ALL = [...OLD, ...C, ...WAR];
  const texas = {
    // no Wikipedia here (Randy, 25 Dec 2026): Navy, museum, Naval Institute and archive pages, and dated photos and plans
    sources:{
      navy:{t:'Texas II, ship history', s:'Naval History and Heritage Command', u:'https://history.navy.mil/research/histories/ship-histories/danfs/t/texas-ii.html'},
      navyClass:{t:'New York class', s:'Naval Historical Center', u:'https://ibiblio.org/hyperwar/OnlineLibrary/photos/usnshtp/bb/bb34cl.htm'},
      rodman:{t:'Rear Admiral Rodman, report of 14 September 1918', s:'Naval History and Heritage Command', u:'https://www.history.navy.mil/research/publications/documentary-histories/wwi/september-1918/rear-admiral-hugh-ro-1.html'},
      radarBook:{t:'Shipborne search sets, wartime Navy handbook', s:'HyperWar', u:'https://ibiblio.org/hyperwar/USN/ref/Radar/Radar-1.html'},
      cageMast:{t:'Great Idea Defeated by Physics', s:'Naval History magazine, U.S. Naval Institute', u:'https://www.usni.org/magazines/naval-history/2022/february/great-idea-defeated-physics'},
      backFleet:{t:'On the Back of the Fleet', s:'Naval History magazine, U.S. Naval Institute', u:'https://www.usni.org/magazines/naval-history/1990/april/back-fleet'},
      museum:{t:'History of the ship', s:'Battleship Texas Foundation', u:'https://battleshiptexas.org/?p=68'},
      txRefit:{t:'Modernization, 1925 to 1927', s:'battleshiptexas.info', u:'https://battleshiptexas.info/html/History/1925-1927.html'},
      txNormandy:{t:'Normandy, June 1944', s:'battleshiptexas.info', u:'https://battleshiptexas.info/html/History/1944-06-06.html'},
      txCherbourg:{t:'Cherbourg, 25 June 1944', s:'battleshiptexas.info', u:'https://battleshiptexas.info/html/History/1944-06-25.html'},
      rangeClock:{t:'What the "clock" on battleships was', s:'Hoover Library, National Archives', u:'https://hoover.blogs.archives.gov/2019/12/04/viva-hoover-exhibit-but-whats-that-thing-that-looks-like-a-clock'},
      txAsme:{t:'USS Texas engines, landmark booklet', s:'American Society of Mechanical Engineers', u:'https://www.asme.org/wwwasmeorg/media/ResourceFiles/AboutASME/Who%20We%20Are/Engineering%20History/Landmarks/10-USS-Texas-Reciprocating-Steam-Engines-1914.pdf'},
      oerlikon:{t:'The Oerlikon 20 mm', s:'Naval History and Heritage Command', u:'https://usnhistory.navylive.dodlive.mil/Recent/Article-View/Article/2686834/the-oerlikon-20-mm-the-right-tool-for-the-job'}
    },
    // the short name each source goes by on the card
    short:{navy:'Navy ship history', navyClass:'Navy class page', rodman:'Admiral\u2019s report, 1918', radarBook:'Navy radar handbook', cageMast:'Naval Institute', backFleet:'Naval Institute', museum:'Ship\u2019s museum', txRefit:'Refit history', txNormandy:'Normandy history', txCherbourg:'Cherbourg history', rangeClock:'National Archives', txAsme:'Engineers\u2019 booklet', oerlikon:'Navy history of the gun',
      phTx13:'photo, 1913', phTx14:'photo, 1914', phTx18:'photo, November 1918', phTx18n:'photo, winter 1918\u201319', phTx19c:'photo, 1919', phTx27:'photo, June 1927', phTx28:'photo, January 1928', phTx35:'photo, 1935', phTx44d:'photo, December 1944', phTx45:'photo, February 1945', txOP:'plan, 1944', txSpec:'visitor guide', txGuns:'gun list by date', txRadar:'radar list by date', txAir:'aircraft list by date', txProfile14:'changes by date, 1914\u201325', txProfile:'changes by date, 1941\u201345'},
    notes:{'1944':'For June 1944 she is drawn from photos of March 1943 and November 1944.'},
    places:{
      guns:[{v:ALL, at:[0.235, 11.5, 0], cam:[0.62, 0.2, 66], tur:[0, 1, 3, 4]}],
      platform:[{v:B, at:[0.258, 13.2, 0], cam:[0.7, 0.42, 48], tur:[1]}],
      endguns:[{v:A, at:[0.1465, 6.2, 7.5], cam:[0.95, 0.1, 44], box:[0.115, 0.23, 4.4, 7.6, 4, 14]}],
      ct:[{v:OLD, at:[0.326, 14, 0], cam:[0.6, 0.3, 40], box:[0.312, 0.336, 11.5, 16.2, 0, 3.6]}, {v:C, at:[0.326, 14, 0], cam:[0.6, 0.24, 40], box:[0.31, 0.336, 11.5, 15.8, 0, 3.6]}, {v:WAR, at:[0.334, 14, 0], cam:[0.95, 0.12, 40], box:[0.318, 0.345, 9.2, 16.6, 0, 3.4]}],
      bridge:[{v:OLD, at:[0.344, 16, 0], cam:[0.75, 0.22, 44], box:[0.325, 0.362, 14.4, 20, 0, 7]}, {v:C, at:[0.34, 18.5, 0], cam:[0.75, 0.16, 48], box:[0.31, 0.385, 15.8, 25, 0, 9]}, {v:WAR, at:[0.338, 19, 0], cam:[0.75, 0.14, 48], box:[0.31, 0.385, 16.6, 27, 0, 7]}],
      foremast:[{v:OLD, at:[0.357, 27, 0], cam:[0.9, 0.06, 84], box:[0.33, 0.385, 16, 46, 0, 9]}, {v:[...C, ...WAR], at:[0.363, 30, 0], cam:[0.9, 0.04, 76], box:[0.335, 0.4, 24, 50, 0, 12]}],
      clock:[{v:B, at:[0.341, 23.4, 0], cam:[0.35, -0.12, 28], box:[0.33, 0.35, 22, 24.9, 0, 1.2]}, {v:C, at:[0.3505, 30.4, 0], cam:[0.35, -0.2, 30], box:[0.34, 0.354, 29.3, 31.4, 0, 1.2]}],
      five:[{v:OLD, at:[0.431, 5.4, 14.2], cam:[1.2, 0.09, 58], box:[0.31, 0.55, 3.4, 6.9, 9, 16]}, {v:[...C, ...WAR], at:[0.3945, 7.6, 13.5], cam:[1.05, 0.12, 50], box:[0.31, 0.47, 5, 9.1, 5, 16]}],
      aa3:[{v:C, at:[0.403, 10, 12.5], cam:[1.2, 0.4, 52], box:[0.33, 0.46, 8.6, 11.6, 8, 16]}],
      aa40:[{v:WAR, at:[0.447, 11, 12.2], cam:[1.15, 0.4, 36], box:[0.435, 0.459, 8.9, 13.5, 9, 16]}],
      aa20:[{v:WAR, at:[0.269, 14.8, 0], cam:[0.95, 0.38, 30], tur:[]}],
      funnel:[{v:OLD, at:[0.434, 17, 0], cam:[1.2, 0.1, 82], box:[0.375, 0.495, 9, 25, 0, 3]}, {v:[...C, ...WAR], at:[0.456, 18, 0], cam:[1.15, 0.12, 66], box:[0.435, 0.478, 9, 26, 0, 3.6]}],
      cranes:[{v:A, at:[0.46, 13, 9.45], cam:[1.25, 0.16, 52], box:[0.445, 0.52, 7, 21, 6, 13]}, {v:B, at:[0.46, 17, 9.45], cam:[1.2, 0.22, 40], box:[0.445, 0.52, 7, 21, 6, 13]}, {v:[...C, ...E], at:[0.505, 14.5, 8.3], cam:[1.7, 0.18, 62], box:[0.458, 0.57, 9.2, 21, 5.5, 11]}],
      turret3:[{v:[...OLD, ...D], at:[0.62, 9.5, 0], cam:[1.95, 0.3, 54], tur:[2]}, {v:[...C, ...E], at:[0.62, 11, 0], cam:[1.95, 0.3, 58], tur:[2]}],
      mainmast:[{v:OLD, at:[0.534, 24, 0], cam:[2.0, 0.06, 80], box:[0.505, 0.56, 12, 46, 0, 9]}, {v:C, at:[0.7105, 20, 0], cam:[2.0, 0.08, 74], box:[0.68, 0.745, 8, 46, 0, 9]}],
      radar:[{v:D, at:[0.705, 27.5, 0], cam:[1.25, -0.22, 42], box:[0.67, 0.76, 8, 46, 0, 9]}, {v:E, at:[0.709, 29, 0], cam:[1.25, -0.22, 46], box:[0.67, 0.76, 8, 46, 0, 9]}],
      side:[{v:OLD, at:[0.6, 1.2, 14.3], cam:[1.15, 0.06, 78], box:[0, 1, -20, 4.4, 0, 20]}, {v:[...C, ...WAR], at:[0.6, 2.2, 15.2], cam:[1.0, 0.1, 66], box:[0, 1, -20, 4.4, 0, 20]}]
    },
    cards:[
      {part:'endguns', v:A, title:'The foremost 5-inch guns', what:'One gun sits on each side near the bow. One more points out of the stern.', why:'They were there to stop destroyers and torpedo boats.', change:'The stern gun went in October 1917 and this pair in January 1918. Our sources don\u2019t say why.', know:'The forward openings show in photos of 1913 and 1914. The exact place of the stern gun is an estimate.', src:['phTx13', 'phTx14', 'txGuns', 'navyClass', 'rodman'], est:true},
      {part:'guns', v:ALL, title:'The main guns', what:'Ten 14-inch guns stand in five turrets. Turret 2 is higher, so it can fire over Turret 1.', why:'She and her sister ship were the first U.S. battleships with guns this big.', change:'She had all ten from 1914 to 1945.', know:'The turret places are measured on a plan of her outside from 1944.', src:['txOP', 'navyClass', 'txSpec']},
      {part:'platform', v:B, title:'The flying-off platform', what:'A wooden runway about 44 feet long lies over Turret 2 and its guns.', why:'It let a small plane take off from the ship. On 10 March 1919 one did, the first plane flown off a U.S. battleship.', change:'It was new in autumn 1918 and came off in 1922.', know:'A photo of 21 November 1918 shows it without a plane. How it rests on the guns is an estimate.', src:['phTx18', 'txAir', 'navy'], est:true},
      {part:'aa20', v:D, title:'The 20 mm guns', what:'She has 42 of these small guns. Six are up here on Turret 2.', why:'They were for aircraft that got close.', change:'The first 14 came in spring 1942. The ones on Turrets 2 and 4 came in June 1943.', know:'The numbers come from lists of her guns by date. Many of the places on the main deck are estimates.', src:['txGuns', 'txProfile', 'oerlikon'], est:true},
      {part:'aa20', v:E, title:'The 20 mm guns', what:'She has 44 of these small guns. Six are up here on Turret 2.', why:'They were for aircraft that got close.', change:'The first 14 came in spring 1942. The ones on Turrets 2 and 4 came in June 1943.', know:'The numbers come from lists of her guns by date. Many of the places on the main deck are estimates.', src:['txGuns', 'txProfile', 'oerlikon'], est:true},
      {part:'ct', v:OLD, title:'The conning tower', what:'This is a small armored room with sides 12 inches thick.', why:'The captain was meant to command from here in battle, behind the armor.', change:'The view through its narrow openings was poor. At Cherbourg in 1944 her captain stayed on the bridge.', know:'The shape is drawn from a photo of March 1914.', src:['phTx14', 'txAsme', 'txCherbourg']},
      {part:'ct', v:C, title:'The conning tower', what:'This is a small armored room with sides 12 inches thick.', why:'The captain was meant to command from here in battle, behind the armor.', change:'The view through its narrow openings was poor. At Cherbourg in 1944 her captain stayed on the bridge.', know:'The shape is drawn from a photo of January 1928, entering Havana.', src:['phTx28', 'txAsme', 'txCherbourg']},
      {part:'ct', v:WAR, title:'The conning tower', what:'This armored room, with sides 12 inches thick, was meant for the captain in battle.', why:'The armor kept him safe, but he could see little from inside.', change:'On 25 June 1944 a German shell hit the top of it and wrecked the pilot house above. The helmsman, Christen Christensen, died.', know:'Sources agree on the hit but not on the shell: some say 240 mm, some 280 mm.', src:['txCherbourg', 'museum', 'txAsme'], before:{change:'It has been part of her since 1914.', know:'The thickness of the armor comes from an engineers\u2019 booklet about the ship.', src:['txAsme', 'phTx14']}},
      {part:'bridge', v:A, title:'The bridge', what:'It is an open platform with a canvas screen and an awning.', why:'Officers steered the ship and kept watch from here.', change:'A closed pilot house came only in autumn 1918.', know:'She is drawn from a photo of March 1914. The small house underneath is an estimate.', src:['phTx14', 'txProfile14'], est:true},
      {part:'bridge', v:B, title:'The bridge', what:'The closed pilot house is brand new.', why:'It gave cover to the men steering the ship.', change:'It replaced an open bridge, in dry dock near Newcastle, England, from 20 October to 4 November 1918.', know:'A photo of 21 November 1918 shows it. No source gives the reason; "cover" is our own reading.', src:['phTx18', 'txProfile14'], est:true},
      {part:'bridge', v:C, title:'The bridge', what:'The top level is the flag bridge, a place for an admiral.', why:'Texas became flagship of the U.S. Fleet on 1 September 1927.', change:'It was added above the navigation bridge that summer.', know:'A photo of 4 June 1927 shows her without it. One of January 1928 shows it in place. Widths are right to about half a meter.', src:['phTx27', 'phTx28', 'txRefit']},
      {part:'bridge', v:WAR, title:'The bridge', what:'The pilot house is on the navigation bridge. The admiral\u2019s flag bridge is above it.', why:'From here the captain could see shells land and turn the ship away, as he did at Cherbourg on 25 June 1944.', change:'A shell wrecked the pilot house that day. She was repaired in England by 4 July.', know:'Heights come from the 1944 plan. The size of each level is partly an estimate.', src:['txOP', 'txCherbourg', 'museum'], est:true, before:{why:'From here the captain can see shells land and turn the ship away.', change:'She had no closed pilot house until autumn 1918.', src:['txOP', 'txProfile14', 'museum']}},
      {part:'clock', v:B, title:'The range clock', what:'This dial looks like a clock, but it shows distance, not time.', why:'It told the ships ahead and behind how far away the enemy was, so they could fire even if they could not see it.', change:'The Royal Navy invented it in the war. Texas had none on this mast in October 1917.', know:'It shows in a photo of 21 November 1918.', src:['phTx18', 'rangeClock', 'txProfile14']},
      {part:'clock', v:C, title:'The range clock', what:'This dial looks like a clock, but it shows distance, not time.', why:'It told the ships ahead and behind how far away the enemy was, so they could fire even if they could not see it.', change:'In 1918 it hung much lower on the mast. Here it is just below the fire-control station.', know:'The change shows when photos of November 1918 and January 1928 are compared.', src:['phTx18', 'phTx28', 'rangeClock']},
      {part:'foremast', v:A, title:'The foremast', what:'This tall "cage" mast is woven from thin steel tubes, with a lookout post on top.', why:'From up there men could see where the shells fell. The open weave was light and could take hits.', change:'Cage masts shook as engines and guns grew more powerful. A three-legged mast replaced this one in 1925 to 1926.', know:'She is drawn from photos of October 1913 and March 1914.', src:['phTx13', 'phTx14', 'cageMast']},
      {part:'foremast', v:B, title:'The foremast', what:'This tall "cage" mast is woven from thin steel tubes. The post on top was closed in this autumn.', why:'From up there men could see where the shells fell. The open weave was light and could take hits.', change:'Cage masts shook as engines and guns grew more powerful. A three-legged mast replaced this one in 1925 to 1926.', know:'A photo of 21 November 1918 shows the closed top. The sizes of the platforms are estimates.', src:['phTx18', 'txProfile14', 'cageMast'], est:true},
      {part:'foremast', v:C, title:'The foremast', what:'This is a tripod: three thick legs with a closed fire-control station on top.', why:'It shook less than a cage mast and could carry heavier instruments.', change:'It replaced the lighter cage mast of 1914. She and her sister were the first U.S. battleships with tripods.', know:'She is drawn from an aerial photo of 4 June 1927. Heights are right to about 0.4 meters.', src:['phTx27', 'navyClass', 'cageMast']},
      {part:'foremast', v:WAR, title:'The foremast', what:'The station that aimed the main guns is near the top of this tripod mast.', why:'Height let the men see farther. The small antenna at the top is SG radar, which looked for ships.', change:'That radar moved up here in early 1944, in place of an older set.', know:'Heights come from the 1944 plan. Her radar is listed by date.', src:['txOP', 'txRadar', 'radarBook']},
      {part:'five', v:A, title:'The 5-inch guns', what:'She has 21 of these smaller guns. Most fire through openings in the hull.', why:'They were meant to stop destroyers and torpedo boats before they came close.', change:'By early 1918 five of them were gone.', know:'The openings are measured on a photo of her trials in October 1913.', src:['phTx13', 'navyClass', 'txGuns', 'rodman']},
      {part:'five', v:B, title:'The 5-inch guns', what:'She has 16 left of 21. The empty opening on each side had a gun until October 1917.', why:'The guns guard against destroyers.', change:'The stern gun went in October 1917 too, and the foremost pair in January 1918.', know:'A photo taken off New York in the winter of 1918 to 1919 shows the empty opening.', src:['phTx18n', 'txGuns', 'rodman']},
      {part:'five', v:C, title:'The 5-inch guns', what:'Six guns stand in this new deckhouse, called the "air castle." Two are on its roof and eight are still in the hull.', why:'Up here they are higher above the water than they were in the hull.', change:'They moved up in the refit of 1925 to 1926.', know:'Her guns are listed by date, and an aerial photo of 4 June 1927 shows the two on the roof. No source gives the reason for the move outright.', src:['phTx27', 'txGuns', 'navyClass', 'txSpec']},
      {part:'five', v:WAR, title:'The 5-inch guns', what:'Only six are left, three on each side in this deckhouse.', why:'They were made to fight destroyers.', change:'The last eight in the hull came out in spring 1942. Her first 20 mm anti-aircraft guns came in the same yard visit.', know:'Her guns are listed by date. The deckhouse is measured on a photo of February 1945.', src:['phTx45', 'txGuns', 'txProfile', 'rodman']},
      {part:'aa3', v:C, title:'The 3-inch anti-aircraft guns', what:'Eight guns stand on the deckhouse roof, four on each side.', why:'They are there to shoot at aircraft.', change:'Before the refit of 1925 to 1926 most of them stood on the boat cranes and on Turrets 3 and 4.', know:'They show in an aerial photo of 4 June 1927. Their exact spacing comes from a photo of 1935, so it is an estimate.', src:['phTx27', 'phTx35', 'txGuns'], est:true},
      {part:'aa40', v:WAR, title:'The 40 mm guns', what:'She has ten of these mounts, each with four guns.', why:'They were there to shoot at aircraft.', change:'They came in June 1943 and replaced older 1.1-inch guns.', know:'Their places along the ship come from the 1944 plan. How far in from the side they stand is an estimate.', src:['txOP', 'txGuns', 'txProfile'], est:true},
      {part:'funnel', v:OLD, title:'The two funnels', what:'They carry off the smoke of 14 boilers.', why:'The boilers burned coal, with oil added for high speed.', change:'The refit of 1925 to 1926 gave her six oil-burning boilers and a single funnel.', know:'Both funnels are placed from photos of 1913 and 1914.', src:['phTx13', 'phTx14', 'txRefit', 'txSpec']},
      {part:'funnel', v:[...C, ...WAR], title:'The funnel', what:'One funnel serves six oil-burning boilers.', why:'Oil was cleaner than coal and more than doubled how far she could sail.', change:'In 1925 to 1926 it replaced two funnels and 14 boilers. About 140 men who handled coal were no longer needed.', know:'The size of the funnel comes from the 1944 plan.', src:['txOP', 'txRefit', 'txSpec']},
      {part:'cranes', v:A, title:'The boat cranes', what:'There are two, one on each side.', why:'They lift the ship\u2019s boats in and out of the water.', change:'In July 1916 each got an anti-aircraft gun on top.', know:'They are placed from photos of 1913 and 1914.', src:['phTx13', 'phTx14', 'txProfile14', 'txGuns']},
      {part:'cranes', v:B, title:'Guns on the boat cranes', what:'Each of the two boat cranes has a 3-inch gun on top.', why:'The guns were for shooting at aircraft. She had none when she was new.', change:'They came in July 1916. The refit of 1925 to 1926 moved them to a deckhouse roof.', know:'They are drawn from photos of the winter of 1918 to 1919.', src:['phTx18n', 'phTx19c', 'txGuns']},
      {part:'cranes', v:[...C, ...E], title:'The boat and aircraft cranes', what:'There are two long cranes, one on each side.', why:'They lift boats, and also floatplanes that have landed on the water.', change:'From 1923 to 1925 a crane also set a plane on the water to take off. The catapult took over that job.', know:'Their places come from photos of 1927 and 1928 and from the 1944 plan.', src:['phTx27', 'phTx28', 'txOP', 'txAir', 'txSpec']},
      {part:'mainmast', v:OLD, title:'The mainmast', what:'This is the second cage mast, behind the funnels.', why:'Like the foremast, it was a high post for seeing where the shells fell.', change:'The refit of 1925 to 1926 put a tripod in its place, farther aft, in front of Turret 4.', know:'It is placed from photos of 1913 and 1914.', src:['phTx13', 'phTx14', 'cageMast', 'txRefit']},
      {part:'turret3', v:OLD, title:'Turret 3', what:'This is the middle turret, alone behind the mainmast.', why:'It gave her two more 14-inch guns. Our sources don\u2019t say why it was put here.', change:'In the refit of 1925 to 1926 its roof got a catapult for planes.', know:'It shows in photos of 1913 and 1914. Its place is measured on the 1944 plan.', src:['phTx13', 'phTx14', 'txOP', 'navyClass', 'txRefit']},
      {part:'turret3', v:C, title:'The catapult on Turret 3', what:'A powder charge throws a floatplane into the air from here.', why:'From a plane men could see where the shells fell. A test in 1919 showed they judged it far better than men on the ship.', change:'Before the refit a crane set the plane on the water, and it took off from there.', know:'Sources disagree on which plane she carried that autumn, so the type shown is an estimate.', src:['txAir', 'txRefit', 'backFleet'], est:true},
      {part:'turret3', v:D, title:'The bare roof of Turret 3', what:'The catapult and planes that belong here are gone.', why:'They were taken off at Belfast on 22 May 1944, to get ready for the invasion of Normandy.', change:'The catapult was back later that summer.', know:'Her aircraft are listed by date. Sources give July or August for the catapult\u2019s return.', src:['txAir', 'txProfile']},
      {part:'turret3', v:E, title:'The catapult on Turret 3', what:'It carries two Kingfisher floatplanes. A powder charge throws them into the air.', why:'From a plane men could judge better where the shells fell.', change:'It was taken off for Normandy in May 1944 and was back that summer. It went for good in December 1945.', know:'A photo of December 1944 shows both planes.', src:['phTx44d', 'txAir', 'backFleet']},
      {part:'mainmast', v:C, title:'The mainmast', what:'This shorter tripod stands in front of Turret 4.', why:'Tripods shook less than cage masts. Our sources don\u2019t say why this one was moved.', change:'The old mast stood farther forward, on top of the crew\u2019s galley.', know:'She is drawn from photos of June 1927 and January 1928.', src:['phTx27', 'phTx28', 'txRefit', 'cageMast']},
      {part:'radar', v:D, title:'The radar mast', what:'The big frame is SK radar, which looked for aircraft. The small antenna below it is SG radar, which looked for ships.', why:'SK could find a bomber about 100 miles away.', change:'Both came in summer 1943. She had carried other radars since October 1941.', know:'Her radar is listed by date.', src:['txRadar', 'radarBook']},
      {part:'radar', v:E, title:'The radar mast', what:'The big frame is SK radar, which looked for aircraft. The small antenna above it is SG radar, which looked for ships.', why:'SK could find a bomber about 100 miles away.', change:'Both came in summer 1943. The small one moved above the big one in autumn 1944.', know:'Her radar is listed by date, and a photo of February 1945 shows both.', src:['phTx45', 'txRadar', 'radarBook']},
      {part:'side', v:OLD, title:'The armor belt', what:'A belt of steel up to 12 inches thick runs along the waterline.', why:'It was there to stop shells.', change:'She has no extra outer hull against torpedoes yet. That came in 1925 to 1926.', know:'The thickness is documented. The height of the belt is an estimate.', src:['txAsme', 'txRefit'], est:true},
      {part:'side', v:C, title:'The torpedo blister', what:'A second, outer hull runs along each side.', why:'Torpedoes had become more dangerous, and this gave extra protection.', change:'It was added in the refit of 1925 to 1926 and made her almost 11 feet wider.', know:'The shape forward comes from an aerial photo of 4 June 1927.', src:['phTx27', 'txRefit', 'navyClass']},
      {part:'side', v:WAR, title:'The torpedo blister', what:'A second, outer hull runs along each side.', why:'It gave extra protection against torpedoes.', change:'It dates from 1925 to 1926. In June 1944 her crew flooded the one on the right side to tilt the ship two degrees, so her guns could reach farther inland.', know:'The shape forward comes from a photo of February 1945.', src:['phTx45', 'txRefit', 'txNormandy'], before:{change:'It dates from 1925 to 1926. This month her crew will find another use for it.', src:['phTx45', 'txRefit']}}
    ]
  };
  return {texas};
})();

window.__BSD_TOUR = api => {
  const {$, ST, SC, CAM, DF, LN, BT, M4, SRC, TEMPLATES, rayHit, modelOf, esc, dNarrow, pLand, dOn, cwOn} = api, TOURS = window.__BSD_TOURS;
  const S = {on:false, before:false, ver:null, stops:[], i:0, know:false, cam:null, was:'', pins:[]};

  // ----- which dated version is this? null if the design no longer matches one. Name, year, paint and weathering don't count -----
  const PARTS = ['hull', 'mach', 'main', 'sec', 'aa', 'torp', 'armor', 'fc', 'radar', 'air', 'deck'], none = x => x === undefined || x === null || x === 0 || x === false || x === '' || (typeof x === 'object' && !Object.keys(x).length);
  const same = (a, b) => { if (none(a) && none(b)) return true; if (typeof a === 'number' && typeof b === 'number') return Math.abs(a - b) < 1e-3; if (typeof a !== 'object' || typeof b !== 'object' || !a || !b) return a === b; return [...new Set([...Object.keys(a), ...Object.keys(b)])].every(k => same(a[k], b[k])); };
  const made = {}, refOf = (id, s) => made[id + s] || (made[id + s] = TEMPLATES.find(t => t.id === id).make(s));
  const tourId = () => { const m = ST.d && ST.d.meta; return m && TOURS[m.template] && TEMPLATES.some(t => t.id === m.template) ? m.template : null; };
  function versionOf(){
    const id = tourId(); if (!id) return null; const d = ST.d, snaps = TEMPLATES.find(t => t.id === id).snaps.map(s => s.s), own = d.meta.snap, fit = modelOf(d);
    return (snaps.includes(own) ? [own, ...snaps.filter(s => s !== own)] : snaps).find(s => fit && fit.key === id + s && PARTS.every(k => same(d[k], refOf(id, s)[k]))) || null;
  }
  // before: a story is about to tell what happened in June 1944, so cards that give it away show their other lines
  const stopsOf = (id, v, before) => TOURS[id].cards.filter(c => c.v.includes(v)).map(c => ({...c, ...(before && v === '1944' ? c.before : null), ...TOURS[id].places[c.part].find(p => p.v.includes(v))}));

  // a dated version that no card tells of (Texas in June 1941): no Tour button, rather than a card that calls her changed
  const untold = () => { const id = tourId(), v = id && ST.d.meta.snap; return !!v && !TOURS[id].cards.some(c => c.v.includes(v)); };

  // ----- the button and the card -----
  const css = document.createElement('style'); css.textContent = `
#tourBtn[hidden],#tour[hidden],#tourPins[hidden]{display:none!important}
#tour{position:absolute;z-index:6;right:12px;bottom:12px;width:360px;max-height:calc(100% - 96px);display:flex;flex-direction:column;border-radius:12px;border:1px solid var(--line);background:var(--sheet);color:var(--ink)}
#tour header{display:flex;align-items:center;gap:8px;padding:8px 8px 0 16px}#tour header span{flex:1;color:var(--muted);font-variant-numeric:tabular-nums}
#tour .tx{padding:0 8px 0 0}
#tour .tb{padding:0 16px 12px;overflow-y:auto;overscroll-behavior:contain}#tour h2{margin:0 0 8px;font:600 24px/28px var(--cond)}#tour h2:focus{outline:none}
#tour p{margin:0 0 8px;font-size:16px;line-height:23px}#tour .hk{margin-top:4px;padding:12px;border-radius:8px;background:var(--sheet2)}#tour .hk p{font-size:14px;line-height:20px}#tour .hk .sr{margin:0;font-size:13px;line-height:26px;color:var(--muted)}#tour .hk a{color:inherit;text-decoration-color:var(--edge);white-space:nowrap}@media(hover:hover){#tour .hk a:hover{color:var(--ink)}}body.touch #tour .hk .sr{line-height:34px}body.touch #tour .hk a{padding:7px 0}
#tour footer{display:flex;gap:8px;padding:12px 16px;border-top:1px solid var(--line)}#tour footer .btn{flex:1}#tour .btn{min-height:44px}#tour .btn.icon{width:44px}
#tourPins{position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:1}#tourPins i{position:absolute;left:-11px;top:-11px;width:22px;height:22px;border-radius:50%;display:grid;place-items:center;background:rgba(16,22,28,.78);border:1px solid rgba(255,255,255,.75);color:#fff;font:600 13px/1 var(--cond);font-style:normal}#tourPins i.on{top:-45px;background:#f2f4f2;color:#14181b;border-color:#14181b;z-index:1}#tourPins i.on::after{content:"";position:absolute;top:22px;left:9px;width:2px;height:12px;background:#f2f4f2;outline:1px solid rgba(20,24,27,.6)}
body.tour :is(.tools,.drawer,.guns,.warns,.legend,#strip,.plan,.tabs,.tabbody){display:none!important}
@media(max-width:480px){body.dfull .guns #tourBtn:not([hidden]),body.dfull .guns #tourBtn:not([hidden])~.fire{padding:0 5px}}
@media(max-width:1023px){body.tour .bar{display:none}#tour{left:8px;right:8px;bottom:max(8px,env(safe-area-inset-bottom,0px));width:auto;max-height:50%}#tour p{font-size:15px;line-height:21px}#tour .tb{padding-bottom:8px}#tour footer{padding:8px 12px}}
body.pland #tour{left:auto;right:max(8px,env(safe-area-inset-right,0px));top:8px;width:min(350px,44vw);max-height:none}body.pland #tour .tb{flex:1}`;
  document.head.appendChild(css);
  const btn = document.createElement('button'); btn.id = 'tourBtn'; btn.className = 'fire'; btn.textContent = 'Tour'; btn.hidden = true; const guns = document.querySelector('.guns'); guns.insertBefore(btn, guns.firstChild);
  const pins = document.createElement('div'); pins.id = 'tourPins'; pins.hidden = true; pins.setAttribute('aria-hidden', 'true');
  const box = document.createElement('section'); box.id = 'tour'; box.hidden = true; box.setAttribute('aria-label', 'Guided tour'); $('#stage').append(pins, box);
  const X = '<button class="btn icon" data-t="close" title="Close the tour" aria-label="Close the tour"><svg class="ic" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button>';

  function card(focus){
    const id = tourId();
    if (!S.stops.length){ box.innerHTML = `<header><span>Tour</span>${X}</header><div class="tb"><h2 tabindex="-1">This ship has been changed</h2><p>The tour shows her as she really was in one year. Undo your changes, or open one of her dated versions, and the tour is back.</p></div>`; }
    else { const s = S.stops[S.i], n = S.stops.length, T = TOURS[id], note = (T.notes || {})[S.ver], src = s.src.map(k => [k, T.sources[k] || SRC[k]]).filter(q => q[1]);
      box.innerHTML = `<header><span>Stop ${S.i + 1} of ${n}</span>${X}</header><div class="tb"><h2 tabindex="-1">${esc(s.title)}</h2><p>${esc(s.what)} ${esc(s.why)}</p><p>${esc(s.change)}</p><button class="btn" data-t="know" aria-expanded="${S.know}">How do we know?</button>${S.know ? `<div class="hk"><p>${s.est ? '<b>Partly an estimate.</b> ' : ''}${esc(s.know)}${note ? ' ' + esc(note) : ''}</p><p class="sr">See: ${src.map(([k, x]) => `<a href="${esc(x.u)}" target="_blank" rel="noopener" title="${esc(x.t + ', ' + x.s)}">${esc((T.short || {})[k] || x.t)}</a>`).join(', ')}</p></div>` : ''}</div>
        <footer><button class="btn" data-t="back"${S.i ? '' : ' disabled'}>Back</button><button class="btn pri" data-t="next">${S.i === n - 1 ? 'Finish' : 'Next'}</button></footer>`; }
    if (focus) box.querySelector(focus).focus({preventScroll:true});
  }
  const spot = s => [(0.5 - s.at[0]) * ST.d.hull.L, s.at[1], s.at[2]];
  function look(goal){ if (matchMedia('(prefers-reduced-motion:reduce)').matches){ Object.assign(CAM, goal); CAM.goal = null; } else CAM.goal = goal; }
  function go(i, focus){
    S.i = i; S.know = false; const s = S.stops[i], p = spot(s); look({yaw:s.cam[0], pitch:s.cam[1], dist:s.cam[2], tx:p[0], ty:p[1], tz:p[2]});
    card(focus); S.pins.forEach((e, k) => e.classList.toggle('on', k === i)); }
  function open(o){
    if (S.on || !tourId() || untold() || BT.active || LN.on) return; if (ST.view.cut) cwOn(false); // the tour shows the whole ship
    S.on = true; S.before = !!(o && o.before === true); S.ver = versionOf(); S.stops = S.ver ? stopsOf(tourId(), S.ver, S.before) : []; const c = CAM.goal || CAM; S.cam = {yaw:c.yaw, pitch:c.pitch, dist:c.dist, tx:c.tx, ty:c.ty, tz:c.tz};
    document.body.classList.add('tour'); box.hidden = false; pins.hidden = false; pins.innerHTML = S.stops.map((s, k) => `<i>${k + 1}</i>`).join(''); S.pins = [...pins.children];
    if (S.stops.length) go(0, 'h2'); else card('h2'); requestAnimationFrame(place); }
  function close(back){ if (!S.on) return; S.on = false; S.stops = []; document.body.classList.remove('tour'); box.hidden = pins.hidden = true; $('#dTip').classList.remove('on'); if (back){ look(S.cam); if (!btn.hidden) btn.focus({preventScroll:true}); } }
  btn.addEventListener('click', () => open());
  box.addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (!b) return; const t = b.dataset.t;
    if (t === 'close') close(true); else if (t === 'back') go(S.i - 1, S.i > 1 ? '[data-t=back]' : '[data-t=next]'); else if (t === 'next'){ if (S.i === S.stops.length - 1) close(true); else go(S.i + 1, '[data-t=next]'); }
    else { S.know = !S.know; card('[data-t=know]'); if (S.know) box.querySelector('.hk').scrollIntoView({block:'nearest'}); } });
  document.addEventListener('keydown', e => { if (!S.on || e.target.closest('input,select,textarea,dialog')) return; const n = S.stops.length;
    if (e.key === 'Escape') close(true); else if (e.key === 'ArrowRight' && n && S.i < n - 1) go(S.i + 1); else if (e.key === 'ArrowLeft' && n && S.i) go(S.i - 1); else return; e.preventDefault(); e.stopImmediatePropagation(); }, true);

  // ----- numbered marks on the ship -----
  function screenOf(s){ if (!SC.lastVP) return null; const p = spot(s); if (SC.lastEye && SC.lastEye[2] < 0) p[2] = -p[2];
    const w = M4.pt(SC.lastM, p), m = SC.lastVP, c = [0, 1, 3].map(j => m[j] * w[0] + m[4 + j] * w[1] + m[8 + j] * w[2] + m[12 + j]); if (c[2] <= 0.1) return null; const r = $('#view'); return [(c[0] / c[2] + 1) / 2 * r.clientWidth, (1 - c[1] / c[2]) / 2 * r.clientHeight]; }
  function place(){ if (!S.on) return; S.stops.forEach((s, k) => { const q = screenOf(s), e = S.pins[k]; e.style.visibility = q ? 'visible' : 'hidden'; if (q) e.style.transform = `translate(${q[0].toFixed(1)}px,${q[1].toFixed(1)}px)`; }); requestAnimationFrame(place); }

  // ----- which stop is under a point on the screen? a mark first, then the part itself -----
  function stopAt(cx, cy, reach){
    const r = $('#view').getBoundingClientRect(); let k = -1, b = reach; S.stops.forEach((s, i) => { const q = screenOf(s); if (!q) return; const d = Math.hypot(q[0] - (cx - r.left), q[1] - (cy - r.top)); if (d < b){ b = d; k = i; } }); if (k >= 0) return k;
    if (!SC.lastVP || !SC.built || !SC.lastTMs) return -1;
    const x = (cx - r.left) / r.width * 2 - 1, y = 1 - (cy - r.top) / r.height * 2, I = M4.inv(SC.lastVP), v = [0, 1, 2, 3].map(j => I[j] * x + I[4 + j] * y + I[8 + j] * 0.5 + I[12 + j]), o = SC.lastEye, a = [0, 1, 2].map(j => v[j] / v[3] - o[j]), l = Math.hypot(...a), dir = a.map(q => q / l), into = M => { const J = M4.inv(M); return [M4.pt(J, o), M4.dir(J, dir)]; };
    let best = 1e9, T = -1; SC.tMeshes.forEach((m, i) => [m.t.body, m.t.guns].forEach((g, h) => { const [p, d] = into(SC.lastTMs[i][h]), t = rayHit(g.p, p, d, best); if (t < best){ best = t; T = i; } }));
    const [p, d] = into(SC.lastM), t = rayHit(SC.built.static.p, p, d, best); if (t >= best) return T < 0 ? -1 : S.stops.findIndex(s => (s.tur || []).includes(T));
    const h = [0, 1, 2].map(j => p[j] + d[j] * t), f = 0.5 - h[0] / ST.d.hull.L, z = Math.abs(h[2]); let vol = 1e12, hit = -1;
    S.stops.forEach((s, i) => { const q = s.box; if (!q || f < q[0] || f > q[1] || h[1] < q[2] || h[1] > q[3] || z < q[4] || z > q[5]) return; const n = (q[1] - q[0]) * (q[3] - q[2]) * (q[5] - q[4]); if (n < vol){ vol = n; hit = i; } }); return hit;
  }
  // wired before the designer's own picking, which stands aside while the tour is open
  const st = $('#stage'), cv = $('#view'), tip = $('#dTip'); let down = null, last = 0;
  st.addEventListener('pointerdown', e => { down = S.on && e.target === cv && !e.button && e.isPrimary ? [e.clientX, e.clientY, e.timeStamp] : null; }, true);
  st.addEventListener('pointerup', e => { if (!S.on) return; DF.down = null; const q = down; down = null; const finger = e.pointerType === 'touch'; if (!q || Math.hypot(e.clientX - q[0], e.clientY - q[1]) > (finger ? 12 : 5) || e.timeStamp - q[2] > 500) return; const k = stopAt(e.clientX, e.clientY, finger ? 24 : 14); if (k >= 0) go(k); }, true);
  st.addEventListener('pointermove', e => { if (!S.on) return; e.stopImmediatePropagation(); if (e.pointerType !== 'mouse' || e.buttons || e.target !== cv){ tip.classList.remove('on'); return; } if (e.timeStamp - last < 110) return; last = e.timeStamp;
    const k = stopAt(e.clientX, e.clientY, 14), r = st.getBoundingClientRect(); cv.style.cursor = k >= 0 ? 'pointer' : 'grab'; tip.classList.toggle('on', k >= 0); if (k >= 0){ tip.textContent = `${k + 1}. ${S.stops[k].title}`; tip.style.transform = `translate(${Math.min(e.clientX - r.left + 16, r.width - 220)}px,${e.clientY - r.top + 16}px)`; } });
  // the home screen, a battle or a lesson ends the tour
  new MutationObserver(() => { const c = document.body.classList; if (S.on && ['home', 'battle', 'lessonon', 'gunl'].some(k => c.contains(k))) close(false); }).observe(document.body, {attributes:true, attributeFilter:['class']});

  return {
    get on(){ return S.on; }, open, close, versionOf, stopsOf, stopAt, state:S,
    // called whenever the designer redraws: shows or hides the button, and follows an undo made during the tour
    sync(){ btn.hidden = !dOn() || !tourId() || untold() || !!LN.on; if (!S.on) return; if (!tourId() || untold()) return close(false); const v = versionOf(); if (v === S.ver) return; const part = S.stops.length ? S.stops[S.i].part : ''; close(false); open({before:S.before}); const k = S.stops.findIndex(s => s.part === part); if (k > 0) go(k); },
    // how far the ship moves out from under the card: share of the screen, across and up
    shift(){ const w = innerWidth, h = innerHeight; return pLand() ? [(Math.min(350, w * 0.44) + 12) / w, 0] : dNarrow() ? [0, 0.42] : [380 / w, 0]; }
  };
};
