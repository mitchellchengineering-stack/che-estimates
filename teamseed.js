/* Starting SOPs, training records, induction checklist and PPE record for the Team tab. First drafts: check against your machines and the manufacturers' manuals. */
window.TEAM_SEED = [
{
"id": "doc-induction",
"type": "checklist",
"title": "New starter induction",
"sub": "Induction checklist",
"group": "New starters",
"applies": [],
"version": 1,
"sections": [
{
"h": "The site",
"kind": "ul",
"text": "Site layout, entrances and exits, where visitors and vehicles go\nEmergency exits, assembly point, fire extinguishers and alarms\nFirst aid kit, eye wash, first aiders, and how to report an injury"
},
{
"h": "Rules",
"kind": "ul",
"text": "No phones while operating machines; no drugs or alcohol; hours, breaks, timesheets and leave\nHousekeeping: keep walkways clear, offcuts in the scrap bins\nHazard and incident reporting: tell your supervisor straight away"
},
{
"h": "Machines",
"kind": "ul",
"text": "You may only use machines you've been signed off on (see the authorised operator lists)\nIsolation and lock-out: never work on a machine that isn't locked out\nForklift: only Davin drives it (he has the forklift licence); keep clear when it's moving"
},
{
"h": "PPE and health",
"kind": "ul",
"text": "PPE issued and how to wear it (see the PPE issue record)\nNoise areas and hearing protection; manual handling and lifting long frames\nHazardous substances and where the safety data sheets are"
}
],
"declEmp": "I have been through this induction and understand it.",
"seedRev": 2
},
{
"id": "doc-ppe",
"type": "ppe",
"title": "PPE issue record",
"sub": "Signed record",
"group": "New starters",
"applies": [],
"version": 1,
"sections": [
{
"h": "Items",
"kind": "ul",
"text": "Safety glasses\nHearing protection (earmuffs or plugs)\nCut-resistant gloves\nSteel-capped boots\nHi-vis vest or shirt"
}
],
"declEmp": "I have been given the PPE above and shown how to wear and look after it. I will wear it where it's needed, and ask for a replacement when it's worn or damaged."
},
{
"id": "sop-frames",
"type": "sop",
"title": "Screwing off and assembling frames",
"sub": "Assembly tables · for everyone, from day one",
"group": "New starters",
"applies": [],
"version": 1,
"ppe": [
"gloves",
"glasses",
"hearing",
"boots"
],
"sections": [
{
"h": "What it covers",
"kind": "p",
"text": "Laying out roll-formed members and screwing them together into wall frames and trusses on the assembly tables, to the FRAMECAD detailing. This is the first job everyone learns, before any machine."
},
{
"h": "Hazards",
"kind": "ul",
"text": "Sharp edges and burrs on members: cuts\nThe screw gun slipping, or the screw coming through: hand and finger injuries\nNoise from screw guns and impact drivers: hearing damage\nLifting and turning frames: back injuries, crushing\nFrames falling off the table or a stack: crushing\nOffcuts, screws and leads on the floor: trips"
},
{
"h": "PPE (must be worn)",
"kind": "p",
"text": "Cut-resistant gloves, safety glasses, hearing protection, steel-capped boots."
},
{
"h": "Tools and screws",
"kind": "ol",
"text": "Use the screw gun set up for frames, with the right bit, and the clutch or depth set so screws seat without stripping\nUse only the screw type and size the detailing or your supervisor gives you\nCheck the gun, lead or battery before you start (see the hand-held power tools SOP)"
},
{
"h": "Laying out",
"kind": "ol",
"text": "Get the detailing for the frame you're building, and find its members by their labels\nLay each member where the detailing shows, the right way round, with labels and dimples lined up\nPut nogs, studs and trimmers at the positions on the detailing"
},
{
"h": "Screwing off",
"kind": "ol",
"text": "Hold or clamp members tight together first, with no gaps\nScrew through the dimples or pre-punched holes, with the number of screws the detailing shows for each joint\nKeep the gun square, and don't over-drive or strip the screw. Replace a stripped screw beside it\nKeep your other hand well clear of the screw line, and never behind where the screw comes through"
},
{
"h": "Checking and finishing",
"kind": "ol",
"text": "Check the frame is square (the diagonals match) and the sizes and openings match the detailing\nCheck every screw is in and seated\nLabel the frame and tick it off on the factory checklist"
},
{
"h": "Lifting and stacking",
"kind": "ol",
"text": "Turn and lift frames with two people, more for big frames and trusses\nStack frames flat and stable, in delivery order, and not too high"
},
{
"h": "Never",
"kind": "ul",
"text": "Put your fingers behind or under where a screw is going\nSkip screws or use the wrong screw to save time\nLift a big frame on your own, or stand or climb on frames"
}
],
"skills": "Reads the detailing and finds members by their labels\nSets up the screw gun and uses the right screws\nLays out and holds or clamps members correctly\nScrews off correctly: right number of screws, square, not over-driven\nKeeps hands clear of the screw line at all times\nChecks the frame is square and matches the detailing, and fixes errors\nLabels, ticks off, lifts and stacks frames safely"
},
{
"id": "sop-howick-90-mm-framing-machine",
"type": "sop",
"title": "Howick 90 mm framing machine",
"sub": "FRAMECAD software",
"group": "Machines",
"applies": [
"Howick 1",
"Howick 2"
],
"version": 1,
"sections": [
{
"h": "What it does",
"kind": "p",
"text": "Roll-forms 90 mm light gauge steel from coil into studs, plates, nogs and truss members, punching, dimpling and cutting each one to the FRAMECAD job file."
},
{
"h": "Hazards",
"kind": "ul",
"text": "Moving rolls, punch and cut-off tooling: crushing, amputation and entanglement\nSharp edges, burrs and offcuts: cuts\nMembers coming off the outfeed at speed: strikes\nNoise from punching and cutting: hearing damage\nCoil strapping springing when cut, and the weight of the coil: cuts and crushing\nElectrical and hydraulic energy, including stored pressure"
},
{
"h": "PPE (must be worn)",
"kind": "p",
"text": "Safety glasses, hearing protection, cut-resistant gloves (off for the controls and touch screen), steel-capped boots, hi-vis. No loose clothing, jewellery, or long hair out."
},
{
"h": "Before you start",
"kind": "ol",
"text": "Check all guards and covers are in place and undamaged. Never run with a guard off\nTest every emergency stop, and check the warning beacon and horn work\nCheck the coil matches the job (90 mm, correct gauge) and is seated and clamped on the decoiler\nCheck the lubrication level and that there are no hydraulic or air leaks\nClear the outfeed table, the walkway and the area around the machine\nLoad the FRAMECAD job, check it's the right job and frameset, and check the coil length left"
},
{
"h": "Running it",
"kind": "ol",
"text": "Run the first member and check its length, punching and label against the detailing\nStay at the controls while it's running and watch the outfeed\nTake members off the outfeed only once they've stopped moving\nStack members by frame, and keep stacks stable and clear of walkways\nStop straight away if anything sounds or looks wrong, and tell your supervisor"
},
{
"h": "Jams, adjustments and cleaning",
"kind": "ol",
"text": "Before clearing a jam: stop the machine, make sure it's off and in manual mode, then isolate and lock out (see the Isolation and lock-out SOP). Do the same before changing tooling or cleaning\nRelease stored hydraulic or air pressure before working on tooling\nUse pliers or a hook to remove offcuts, never your fingers\nOnly trained people adjust tooling or settings"
},
{
"h": "Never",
"kind": "ul",
"text": "Clear a jam without making sure the machine is off and in manual mode\nReach past a guard or into the machine while it's running or powered\nLeave it running unattended\nUse it if you haven't been signed off as competent on it"
}
],
"skills": "Can explain the hazards and PPE for this machine\nDoes the pre-start checks and tests the e-stops\nChecks the coil matches the job, and loads the FRAMECAD job correctly\nRuns and checks a first member against the detailing\nTakes members off safely and stacks them by frame\nBefore clearing a jam, makes sure the machine is off and in manual mode, then isolates and locks out\nKnows what to do if something goes wrong, and who to tell",
"ppe": [
"glasses",
"hearing",
"gloves",
"boots",
"hivis"
],
"cover": {
"jam": "Make sure it's off and in manual mode, then isolate and lock it out."
}
},
{
"id": "sop-howick-30-mm-top-hat-purlin-machine",
"type": "sop",
"title": "Howick 30 mm top hat purlin machine",
"sub": "Top hat purlins and battens",
"group": "Machines",
"applies": [
"Top hat machine"
],
"version": 1,
"sections": [
{
"h": "What it does",
"kind": "p",
"text": "Roll-forms 30 mm top hat sections from coil for purlins and battens, and cuts them to length from the job list or the machine file."
},
{
"h": "Hazards",
"kind": "ul",
"text": "Moving rolls and the cut-off: crushing, amputation and entanglement\nSharp ends and burrs on the cut lengths: cuts\nLong lengths swinging as they're handled: strikes to you and others\nNoise from the cut-off: hearing damage\nCoil strapping and coil weight when loading: cuts and crushing"
},
{
"h": "PPE (must be worn)",
"kind": "p",
"text": "Safety glasses, hearing protection, cut-resistant gloves, steel-capped boots, hi-vis. No loose clothing or jewellery."
},
{
"h": "Before you start",
"kind": "ol",
"text": "Check guards are on and undamaged, and test the emergency stops\nCheck the coil is the right width and gauge for top hat, and is seated and clamped\nCheck the lengths and quantities on the job list or machine file\nClear the run-out area so long lengths have room, and warn people nearby"
},
{
"h": "Running it",
"kind": "ol",
"text": "Run one length first and check its length and profile\nStay at the controls and watch the run-out\nTake lengths off only once they've stopped, and carry long lengths with two people\nBundle and label lengths by job, and keep bundles off walkways"
},
{
"h": "Jams and cleaning",
"kind": "ol",
"text": "Stop, isolate and lock out before clearing a jam or cleaning\nUse pliers to remove offcuts, never your fingers\nOnly trained people adjust the rolls or the cut-off"
},
{
"h": "Never",
"kind": "ul",
"text": "Reach into the rolls or cut-off while it's powered\nRun it with a guard off\nUse it if you haven't been signed off on it"
}
],
"skills": "Can explain the hazards and PPE\nDoes the pre-start checks and tests the e-stops\nChecks the coil and the job list before running\nRuns and checks a first length\nHandles long lengths safely, with help when needed\nIsolates and locks out before clearing a jam",
"ppe": [
"glasses",
"hearing",
"gloves",
"boots",
"hivis"
]
},
{
"id": "sop-murata-wiedemann-centrum-1000-cnc-punch",
"type": "sop",
"title": "Murata Wiedemann Centrum 1000 CNC punch",
"sub": "CNC turret punch press",
"group": "Machines",
"applies": [
"CNC punch"
],
"version": 1,
"sections": [
{
"h": "What it does",
"kind": "p",
"text": "Punches holes, slots and shapes in flat sheet using a turret of tools, following a CNC program."
},
{
"h": "Hazards",
"kind": "ul",
"text": "The punching head and moving turret: crushing and amputation\nThe sheet table and clamps moving at speed: crushing and strikes\nSharp sheet edges and punched slugs: cuts\nNoise from punching: hearing damage\nHandling heavy or large sheets: back injuries and cuts\nStored energy (hydraulic, air, electrical)"
},
{
"h": "PPE (must be worn)",
"kind": "p",
"text": "Safety glasses, hearing protection, cut-resistant gloves for handling sheet (not near moving parts), steel-capped boots."
},
{
"h": "Before you start",
"kind": "ol",
"text": "Check the guards, light curtains and safety mats work, and test the emergency stops\nCheck the right program is loaded and the tools in the turret match it\nCheck the sheet size and thickness match the program, and the clamps are set\nCheck the slug and scrap bins aren't full, and the area is clear"
},
{
"h": "Running it",
"kind": "ol",
"text": "Load the sheet against the stops, clamp it, and step out of the danger area before starting\nRun the first part and check it against the drawing\nStay out of the guarded area while it's running\nUnload parts only when the machine has stopped and the table is still\nStack sheet and parts safely, using help or lifting gear for heavy sheets"
},
{
"h": "Tool changes, jams and cleaning",
"kind": "ol",
"text": "Stop, isolate and lock out before changing tools, clearing a jam or cleaning\nUse the correct tool for changing punches and dies, and check they're seated\nOnly trained people set up tools or change programs"
},
{
"h": "Never",
"kind": "ul",
"text": "Bypass a guard, light curtain or safety mat\nReach into the punching area or near the clamps while it's powered\nUse it if you haven't been signed off on it"
}
],
"skills": "Can explain the hazards and the guarded areas\nDoes the pre-start checks and tests the e-stops and light curtains\nChecks the program and tools match the job\nLoads and clamps a sheet correctly\nRuns and checks a first part\nUnloads safely and handles sheet safely\nIsolates and locks out for a tool change or jam",
"ppe": [
"glasses",
"hearing",
"gloves",
"boots"
]
},
{
"id": "sop-metal-master-2-5-m-hydraulic-pan-folder",
"type": "sop",
"title": "Metal Master 2.5 m hydraulic pan folder",
"sub": "Up to 4 mm, 2.5 m wide",
"group": "Machines",
"applies": [
"Pan folder"
],
"version": 1,
"sections": [
{
"h": "What it does",
"kind": "p",
"text": "Folds sheet steel up to 4 mm thick and 2.5 m long into flashings, channels and trays using a hydraulic folding beam."
},
{
"h": "Hazards",
"kind": "ul",
"text": "The clamping beam and folding beam: crushing and amputation of fingers and hands\nSheet edges and the sheet swinging up as it folds: cuts and strikes\nHandling long or heavy sheets: back injuries and cuts\nHydraulic pressure and hose failure: injection injuries"
},
{
"h": "PPE (must be worn)",
"kind": "p",
"text": "Safety glasses, cut-resistant gloves, steel-capped boots. Keep sleeves rolled or tight."
},
{
"h": "Before you start",
"kind": "ol",
"text": "Check the guards and the foot control work, and test the emergency stop\nCheck for hydraulic leaks or damaged hoses\nCheck the sheet thickness is within the machine's rating (4 mm maximum) and the right fingers are fitted\nClear the area in front and behind the folder"
},
{
"h": "Running it",
"kind": "ol",
"text": "Position the sheet against the back stops with your hands clear of the clamp\nKeep both hands away from the clamping and folding beams before operating the foot control\nStand clear of the sheet as it lifts during the fold\nUse two people for long or heavy sheets\nCheck the first fold against the drawing"
},
{
"h": "Setting up and cleaning",
"kind": "ol",
"text": "Isolate and lock out before changing fingers or cleaning\nNever put your hands under the clamping beam unless it's isolated and locked out"
},
{
"h": "Never",
"kind": "ul",
"text": "Fold material thicker than the machine is rated for\nOperate it with someone else's hands near the beams\nUse it if you haven't been signed off on it"
}
],
"skills": "Can explain the crush points and hazards\nDoes the pre-start checks and tests the e-stop\nChecks the sheet thickness and sets up correctly\nPositions the sheet with hands clear and folds safely\nUses help for long or heavy sheets\nIsolates and locks out to change fingers",
"ppe": [
"glasses",
"gloves",
"boots"
]
},
{
"id": "sop-coil-gantry-crane",
"type": "sop",
"title": "Coil gantry crane",
"sub": "Lifting coils onto the Howick machines",
"group": "Machines",
"applies": [
"Coil gantry crane"
],
"version": 1,
"sections": [
{
"h": "What it does",
"kind": "p",
"text": "Lifts steel coils from storage and lowers them onto the Howick decoilers."
},
{
"h": "Hazards",
"kind": "ul",
"text": "A falling or swinging load (coils are very heavy): crushing and death\nOverloading the crane or lifting gear: failure\nBeing caught between the coil and the machine or racking: crushing\nDamaged slings, hooks or the hoist: failure\nPeople walking under the load"
},
{
"h": "PPE (must be worn)",
"kind": "p",
"text": "Steel-capped boots, gloves, hi-vis, safety glasses."
},
{
"h": "Before you start",
"kind": "ol",
"text": "Check the crane's rated capacity (safe working load) and know the coil's weight. Never lift more than the rated load\nCheck the hoist, hook and safety latch, chains or slings for damage, and that they're tagged and in date\nTest the pendant controls and the emergency stop\nClear the lift path and tell people nearby you're lifting"
},
{
"h": "Lifting",
"kind": "ol",
"text": "Use only the approved lifting gear for coils\nLift slowly, just clear of the ground first, and check it's balanced\nKeep the load low and move it smoothly. Never let it swing\nNever stand or walk under the load, and keep others out of the area\nLower it onto the decoiler slowly, with your hands and feet clear, and secure the coil before unhooking"
},
{
"h": "After lifting",
"kind": "ol",
"text": "Park the hook up high and out of the way\nReport any damage or faults straight away and tag the crane out of service"
},
{
"h": "Never",
"kind": "ul",
"text": "Lift over people or let anyone under the load\nUse damaged or untagged lifting gear\nUse it if you haven't been signed off on it"
}
],
"skills": "Can explain the hazards and the safe working load\nChecks the hoist, hook and lifting gear before use\nTests the controls and e-stop\nLifts, moves and lowers a coil smoothly and safely\nKeeps the area clear and never goes under the load\nSecures the coil before unhooking, and parks the crane",
"ppe": [
"glasses",
"gloves",
"boots",
"hivis"
]
},
{
"id": "sop-bench-drop-saw",
"type": "sop",
"title": "Bench drop saw",
"sub": "Cutting timber",
"group": "Machines",
"applies": [
"Drop saw"
],
"version": 1,
"sections": [
{
"h": "What it does",
"kind": "p",
"text": "Cuts timber to length with a fixed bench-mounted drop saw."
},
{
"h": "Hazards",
"kind": "ul",
"text": "The spinning blade: cuts and amputation\nKickback and pieces thrown from the blade: strikes\nDust: eye and breathing problems\nNoise: hearing damage"
},
{
"h": "PPE (must be worn)",
"kind": "p",
"text": "Safety glasses, hearing protection, dust mask for long cutting runs. No gloves near the blade, and no loose clothing or jewellery."
},
{
"h": "Before you start",
"kind": "ol",
"text": "Check the blade guard moves freely and returns, and the blade is sharp and undamaged\nCheck the saw is secure on the bench and the fence is set\nCheck the timber for nails, screws or metal\nSupport long lengths on stands or rollers"
},
{
"h": "Cutting",
"kind": "ol",
"text": "Hold the timber firmly against the fence, with your hand well clear of the blade path\nLet the blade reach full speed before lowering it\nLower the saw smoothly, let the blade stop before lifting, and keep the guard down\nClear offcuts only when the blade has stopped"
},
{
"h": "After use",
"kind": "ol",
"text": "Unplug or isolate before changing the blade or cleaning\nClean up sawdust and offcuts"
},
{
"h": "Never",
"kind": "ul",
"text": "Cut metal on the timber drop saw\nHold small pieces by hand near the blade\nRemove or tie back the guard"
}
],
"skills": "Can explain the hazards and PPE\nChecks the guard, blade and timber before cutting\nHolds the work correctly with hands clear\nMakes safe cuts and lets the blade stop before lifting\nIsolates before changing the blade or cleaning",
"ppe": [
"glasses",
"hearing",
"dust"
]
},
{
"id": "sop-hand-held-power-tools",
"type": "sop",
"title": "Hand-held power tools",
"sub": "Grinders, impact drivers, skill saws, drills",
"group": "Tasks and site",
"applies": [],
"version": 1,
"sections": [
{
"h": "What it covers",
"kind": "p",
"text": "Using angle grinders, impact drivers, skill saws, drills and other hand-held power tools in the factory and on site."
},
{
"h": "Hazards",
"kind": "ul",
"text": "Grinder and cutting discs shattering or kicking back: serious cuts and eye injuries\nSkill saw kickback and the blade: cuts\nSparks and hot metal: burns and fire\nNoise and vibration: hearing damage and hand-arm injuries\nDamaged leads and batteries: electric shock and fire"
},
{
"h": "PPE (must be worn)",
"kind": "p",
"text": "Safety glasses, plus a face shield for grinding and cutting. Hearing protection, gloves (not for drills or saws with a spinning bit or blade near the hand), steel-capped boots."
},
{
"h": "Before you start",
"kind": "ol",
"text": "Check the tool, lead and plug or battery for damage, and that leads are tested and tagged\nCheck guards are fitted (grinder guard, saw guard returns freely)\nUse the right disc or blade for the job, rated for the tool's speed and undamaged\nClamp or support the work, and check there's nothing flammable near grinding"
},
{
"h": "Using it",
"kind": "ol",
"text": "Hold the tool with both hands where it's designed for two\nKeep your body out of the line of the disc or blade\nLet the tool stop before putting it down\nUnplug or remove the battery before changing discs, blades or bits"
},
{
"h": "Afterwards",
"kind": "ol",
"text": "Put tools away and coil leads, and report or tag out any damaged tool"
},
{
"h": "Never",
"kind": "ul",
"text": "Remove a guard or use a grinder without one\nUse a cutting disc for grinding or the wrong-sized disc\nUse a tool with a damaged lead or plug"
}
],
"skills": "Can explain the hazards and PPE for each tool\nChecks the tool, lead or battery and guards before use\nFits the right disc or blade correctly, with the tool unplugged\nUses each tool safely with the work secured\nPuts tools away and tags out damaged ones",
"ppe": [
"glasses",
"face",
"hearing",
"gloves",
"boots"
]
},
{
"id": "sop-changing-coils",
"type": "sop",
"title": "Changing coils",
"sub": "Howick 90 mm and 30 mm machines",
"group": "Tasks and site",
"applies": [],
"version": 1,
"sections": [
{
"h": "What it covers",
"kind": "p",
"text": "Taking off a finished or wrong coil and loading a new one onto the Howick decoilers, including logging it in the coil register."
},
{
"h": "Hazards",
"kind": "ul",
"text": "Coil weight: crushing\nSteel strapping springing when cut: cuts and eye injuries\nThe coil end springing loose: cuts and strikes\nPinch points on the decoiler and machine entry"
},
{
"h": "PPE (must be worn)",
"kind": "p",
"text": "Safety glasses or face shield, cut-resistant gloves, steel-capped boots, hi-vis."
},
{
"h": "Before you start",
"kind": "ol",
"text": "Stop and isolate the machine\nCheck the new coil is the right width and gauge for the job, and scan it out in the coil register\nHave the gantry crane and lifting gear ready (see the gantry crane SOP)"
},
{
"h": "Changing the coil",
"kind": "ol",
"text": "Lift the coil on with the gantry crane and secure it on the decoiler\nStand to the side when cutting strapping, and hold the strap end\nHold and control the coil end as you feed it into the machine\nThread the strip into the entry guides with the machine isolated, then remove locks only when your hands are clear"
},
{
"h": "Afterwards",
"kind": "ol",
"text": "Put the strapping straight into the scrap bin\nWrite the coil ID on the job's coil ID sheet"
},
{
"h": "Never",
"kind": "ul",
"text": "Cut strapping while standing in front of it\nFeed the strip in with the machine running"
}
],
"skills": "Isolates the machine before changing the coil\nChecks and scans the right coil\nLifts and secures the coil using the gantry crane safely\nCuts strapping and controls the coil end safely\nThreads the strip with the machine isolated\nRecords the coil on the coil ID sheet",
"ppe": [
"face",
"gloves",
"boots",
"hivis"
]
},
{
"id": "sop-manual-handling",
"type": "sop",
"title": "Manual handling",
"sub": "Frames, trusses, steel lengths and sheet",
"group": "Tasks and site",
"applies": [],
"version": 1,
"sections": [
{
"h": "What it covers",
"kind": "p",
"text": "Lifting, carrying and moving frames, trusses, steel lengths, sheet and other loads by hand."
},
{
"h": "Hazards",
"kind": "ul",
"text": "Heavy, long or awkward loads: back, shoulder and knee injuries\nSharp edges: cuts\nDropping loads: crushed feet and hands\nLong lengths swinging: strikes to others"
},
{
"h": "PPE (must be worn)",
"kind": "p",
"text": "Cut-resistant gloves, steel-capped boots."
},
{
"h": "Before you lift",
"kind": "ol",
"text": "Check the weight, size and grip, and get help or lifting gear if it's heavy or awkward\nCheck your path is clear and where it's going\nAgree who's calling the lift when lifting with others"
},
{
"h": "Lifting and carrying",
"kind": "ol",
"text": "Get close, bend your knees, keep your back straight, and lift with your legs\nKeep the load close to your body and don't twist; turn your feet\nCarry long lengths with one person at each end, and watch the ends around corners and people\nPut it down the same way you lifted it"
},
{
"h": "If you're hurt",
"kind": "ol",
"text": "Stop and tell your supervisor, and report it, even if it seems minor"
},
{
"h": "Never",
"kind": "ul",
"text": "Lift more than you can manage safely on your own\nCarry long lengths alone through busy areas"
}
],
"skills": "Assesses a load before lifting\nLifts and carries with good technique\nAsks for help or uses lifting gear when needed\nCarries long lengths safely with a partner",
"ppe": [
"gloves",
"boots"
]
},
{
"id": "sop-loading-and-unloading-trucks",
"type": "sop",
"title": "Loading and unloading trucks (A-frames)",
"sub": "Frames stood upright on A-frames",
"group": "Tasks and site",
"applies": [],
"version": 1,
"seedRev": 2,
"ppe": [
"hivis",
"boots",
"gloves",
"glasses",
"hardhat"
],
"sections": [
{
"h": "What it covers",
"kind": "p",
"text": "Loading frames onto the A-frames on our trucks and trailers, and unloading them on site. Frames are stood upright and leaned against the A-frame. Only Davin drives the forklift, as he has a forklift licence."
},
{
"h": "Hazards",
"kind": "ul",
"text": "Frames falling off the A-frame: crushing, serious injury or death\nWind catching frames like a sail and pushing them over\nLifting and carrying frames: back injuries, cuts and crushed hands\nThe forklift and truck moving: being struck or crushed\nFalls from the truck deck\nStraps under tension, and ratchet handles springing when released\nSoft, sloping or uneven ground on site"
},
{
"h": "PPE (must be worn)",
"kind": "p",
"text": "Hi-vis, steel-capped boots, gloves, safety glasses, and a hard hat when anything is lifted overhead."
},
{
"h": "Before you start",
"kind": "ol",
"text": "Check the A-frame is secured to the deck and isn't damaged, bent or cracked\nCheck the truck is on firm, level ground with the handbrake on (chock the wheels on any slope)\nCheck the wind. Don't load or unload frames in strong or gusty wind; tell your supervisor\nCheck the delivery order: load so the frames needed first come off first\nAgree the plan: who carries, who is the spotter, and the hand signals for stop and go\nSet up an exclusion zone and keep everyone else out, including the builder's crew on site\nHave enough straps ready and checked (see the ratchet straps SOP)"
},
{
"h": "Loading",
"kind": "ol",
"text": "Every frame is carried and placed by two people, never one\nA spotter watches the load the whole time and calls stop if anything moves\nStand each frame upright and lean it firmly against the A-frame, largest and heaviest first\nLoad both sides evenly, swapping sides as you go, so the A-frame stays balanced\nStrap frames to the A-frame as you go. Never leave a stack standing unstrapped\nKeep out of the fall zone: never stand on the open side of frames that aren't strapped yet\nBefore the truck leaves, check every strap is tight and locked, and recheck after the first few kilometres"
},
{
"h": "Unloading on site",
"kind": "ol",
"text": "Check the ground where frames will go is firm and level, and agree with the builder where they're stacked\nSet up the exclusion zone again, and the spotter watches the load the whole time\nTwo people hold the frames before any strap is released\nRelease one strap at a time, only for the frames you're taking off. Keep the rest strapped\nCarry each frame off with two people, and lay it flat or stand it against something solid where the builder wants it\nIf the load has moved during the trip, stop and work out a safe plan with your supervisor before releasing anything"
},
{
"h": "Never",
"kind": "ul",
"text": "Load or unload a frame on your own\nRelease all the straps at once, or a strap with no one holding the frames\nStand in the fall zone when straps are being released\nLoad or unload in strong or gusty wind\nWalk under a raised load, or ride on the forklift or a load"
}
],
"skills": "Checks the A-frame, the truck's position and the wind before starting\nAgrees the plan, the spotter and the hand signals\nLoads frames with two people, balanced on both sides\nStraps frames to the A-frame as they go\nUnloads safely: frames held, one strap released at a time\nActs as the spotter: watches the load the whole time and calls stop\nStays out of the fall zone and the forklift's path"
},
{
"id": "sop-ratchet-straps",
"type": "sop",
"title": "Ratchet straps and tying down loads",
"sub": "How they work, checking them, and using them",
"group": "Tasks and site",
"applies": [],
"version": 1,
"seedRev": 2,
"ppe": [
"gloves",
"glasses",
"boots"
],
"sections": [
{
"h": "What it covers",
"kind": "p",
"text": "How ratchet straps work, how to check them, and how to use them to tie down frames, steel and other loads on our trucks, trailers and A-frames."
},
{
"h": "How they work",
"kind": "ul",
"text": "A ratchet strap is webbing with a hook at each end and a ratchet in between\nThe loose end goes through the slot in the ratchet's spindle (the mandrel). Working the handle winds the webbing on and tightens it\nThe release lever unlocks the ratchet so it can be opened and the strap let off\nThe label shows the strap's lashing capacity (LC), the most it's rated to hold. No label, don't use it"
},
{
"h": "Hazards",
"kind": "ul",
"text": "A strap or hook failing: the load moving or falling off\nThe ratchet handle springing open when released: hand and face injuries\nFingers caught in the ratchet\nWebbing cut on sharp edges, so it fails"
},
{
"h": "PPE (must be worn)",
"kind": "p",
"text": "Gloves, safety glasses, steel-capped boots."
},
{
"h": "Check it first",
"kind": "ol",
"text": "The label is there and you can read the lashing capacity\nThe webbing has no cuts, fraying, burns, knots or chemical damage\nThe ratchet works smoothly and locks\nThe hooks aren't bent, cracked or opened out\nIf anything is wrong, tag it out and give it to your supervisor"
},
{
"h": "Tying down",
"kind": "ol",
"text": "Hook onto the proper tie-down points on the deck or A-frame, never onto something that could bend or break\nLay the webbing flat over the load, with no twists\nPut edge protectors on sharp corners so the webbing isn't cut, and the frames aren't crushed\nThread the loose end through the mandrel slot and pull it tight by hand\nWork the handle until the strap is firm. Don't over-tighten so it bends or crushes frames\nHave at least two, and no more than about four, wraps on the mandrel\nClose the handle fully so it locks, then tie off or tuck away the loose tail\nUse enough straps for the weight and length of the load, as your supervisor has shown you and the NZ Truck Loading Code says\nCheck the straps again after the first few kilometres and at every stop"
},
{
"h": "Letting it off",
"kind": "ol",
"text": "Make sure the load is held or supported and won't fall when the strap is released\nKeep your hands and face clear of the handle\nPull the release lever and open the handle fully, then pull the webbing out\nNever cut a strap that's under tension"
},
{
"h": "Looking after them",
"kind": "ul",
"text": "Roll straps up after use and keep them dry and away from chemicals\nReplace straps that are worn or damaged"
},
{
"h": "Never",
"kind": "ul",
"text": "Use a strap that's knotted, damaged or has no label\nTie a knot in the webbing to shorten it\nUse a ratchet strap for lifting\nStand in line with a strap as it's released"
}
],
"skills": "Explains how a ratchet strap works and what the LC label means\nChecks a strap before use, and tags out damaged ones\nHooks onto proper points, with the webbing flat and edge protection used\nTightens and locks the ratchet correctly, and tidies the tail\nLets a strap off safely, with the load supported\nRolls up and stores straps properly"
},
{
"id": "sop-isolation-and-lock-out",
"type": "sop",
"title": "Isolation and lock-out",
"sub": "Before working on any machine",
"group": "Tasks and site",
"applies": [],
"version": 1,
"sections": [
{
"h": "What it covers",
"kind": "p",
"text": "Stopping and isolating machines so they can't start or move while you clear a jam, clean, adjust or repair them."
},
{
"h": "Hazards",
"kind": "ul",
"text": "A machine starting or moving unexpectedly: crushing, amputation and death\nStored energy (hydraulic, air, springs, gravity)\nElectric shock"
},
{
"h": "PPE (must be worn)",
"kind": "p",
"text": "As for the machine you're working on."
},
{
"h": "Isolating",
"kind": "ol",
"text": "Tell the people around you that you're isolating the machine\nStop the machine with the normal controls\nTurn off the main isolator, and put your own lock and tag on it\nRelease or block stored energy (hydraulic and air pressure, raised parts)\nTry to start the machine to prove it's isolated, then return the controls to off"
},
{
"h": "Doing the work",
"kind": "ol",
"text": "Keep your key with you the whole time\nIf more than one person is working on it, each puts on their own lock"
},
{
"h": "Restoring",
"kind": "ol",
"text": "Remove tools, refit all guards and check everyone is clear\nRemove your own lock and tag, then start the machine and check it"
},
{
"h": "Never",
"kind": "ul",
"text": "Remove someone else's lock\nWork on a machine that's only stopped, not isolated and locked"
}
],
"skills": "Can explain why and when to isolate\nIsolates and locks out a machine correctly\nReleases stored energy and proves isolation\nRestores the machine correctly",
"ppe": [
"glasses",
"gloves",
"boots"
]
},
{
"id": "sop-working-at-height",
"type": "sop",
"title": "Working at height",
"sub": "Ladders, truck decks and stacks",
"group": "Tasks and site",
"applies": [],
"version": 1,
"sections": [
{
"h": "What it covers",
"kind": "p",
"text": "Working anywhere you could fall from: ladders, truck decks, mezzanines and stacks."
},
{
"h": "Hazards",
"kind": "ul",
"text": "Falls from ladders, trucks or stacks: serious injury and death\nLadders slipping or tipping\nDropping tools or materials on people below"
},
{
"h": "PPE (must be worn)",
"kind": "p",
"text": "Steel-capped boots with good grip, plus a hard hat if work is happening overhead."
},
{
"h": "Before you start",
"kind": "ol",
"text": "Ask whether the job can be done from the ground first\nUse the right gear: a platform ladder or scaffold for longer jobs\nCheck the ladder for damage and set it up on firm, level ground"
},
{
"h": "Doing the work",
"kind": "ol",
"text": "Keep three points of contact on a ladder, and face it\nDon't overreach: move the ladder\nUse the steps or ladder to get on and off truck decks\nKeep the area below clear"
},
{
"h": "Afterwards",
"kind": "ol",
"text": "Put ladders away, and tag out and report damaged ones"
},
{
"h": "Never",
"kind": "ul",
"text": "Stand on the top two steps of a stepladder\nClimb on frame or truss stacks\nJump off a truck deck"
}
],
"skills": "Chooses the right access for the job\nChecks and sets up a ladder correctly\nUses a ladder and truck deck safely\nKeeps the area below clear",
"ppe": [
"boots",
"hardhat"
]
},
{
"id": "sop-housekeeping-offcuts-and-scrap",
"type": "sop",
"title": "Housekeeping, offcuts and scrap",
"sub": "Keeping the factory clear",
"group": "Tasks and site",
"applies": [],
"version": 1,
"sections": [
{
"h": "What it covers",
"kind": "p",
"text": "Keeping walkways, work areas and around machines clear, and getting rid of offcuts, strapping and scrap steel safely."
},
{
"h": "Hazards",
"kind": "ul",
"text": "Trips and slips: injuries\nSharp offcuts and strapping: cuts\nOverfilled scrap bins: cuts and falling steel\nBlocked exits and fire equipment"
},
{
"h": "PPE (must be worn)",
"kind": "p",
"text": "Cut-resistant gloves, steel-capped boots."
},
{
"h": "Every day",
"kind": "ol",
"text": "Keep walkways and the yellow lines clear\nPut offcuts and strapping straight into the scrap bins\nSweep up screws, swarf and offcuts around machines and tables\nKeep exits, extinguishers and the first aid kit clear"
},
{
"h": "Scrap bins",
"kind": "ol",
"text": "Don't overfill bins; tell your supervisor when they're getting full\nCut long scrap down so it fits safely"
},
{
"h": "Never",
"kind": "ul",
"text": "Leave offcuts or strapping on the floor\nBlock an exit, extinguisher or switchboard"
}
],
"skills": "Keeps their area and walkways clear\nDisposes of offcuts and strapping safely\nKnows where exits and fire equipment are and keeps them clear",
"ppe": [
"gloves",
"boots"
]
},
{
"id": "sop-hazardous-substances",
"type": "sop",
"title": "Hazardous substances",
"sub": "Paints, lubricants, solvents and gas",
"group": "Tasks and site",
"applies": [],
"version": 1,
"sections": [
{
"h": "What it covers",
"kind": "p",
"text": "Using and storing hazardous substances in the factory, such as paints, lubricants, solvents, cleaners and gas bottles."
},
{
"h": "Hazards",
"kind": "ul",
"text": "Fumes: breathing problems and dizziness\nSplashes: skin and eye injuries\nFire and explosion\nSpills: slips and pollution"
},
{
"h": "PPE (must be worn)",
"kind": "p",
"text": "As the safety data sheet (SDS) says, usually gloves and safety glasses, and a respirator for some products."
},
{
"h": "Before you use it",
"kind": "ol",
"text": "Read the label and the SDS (in the Health and safety tab, and the SDS folder)\nUse it only in a well-ventilated area\nKeep it away from heat, sparks and grinding"
},
{
"h": "Using and storing",
"kind": "ol",
"text": "Use only what you need, and put lids back on straight away\nStore it in its proper place, in its labelled container\nClean up spills straight away with the spill kit, and report big spills"
},
{
"h": "If you're exposed",
"kind": "ol",
"text": "Follow the first aid on the SDS, use the eye wash if needed, and tell your supervisor"
},
{
"h": "Never",
"kind": "ul",
"text": "Put chemicals in unlabelled or food containers\nUse solvents near grinding or naked flames"
}
],
"skills": "Can find and read the SDS for a product\nUses the right PPE for the substance\nStores substances correctly\nKnows how to deal with a spill or exposure",
"ppe": [
"glasses",
"gloves"
]
},
{
"id": "sop-emergencies-first-aid-and-reporting",
"type": "sop",
"title": "Emergencies, first aid and reporting",
"sub": "What to do when something goes wrong",
"group": "Tasks and site",
"applies": [],
"version": 1,
"sections": [
{
"h": "What it covers",
"kind": "p",
"text": "What to do in a fire, injury or other emergency, and how to report incidents, near misses and hazards."
},
{
"h": "Emergency",
"kind": "ol",
"text": "Make the area safe if you can do it safely (stop machines with the e-stop)\nCall 111 for fire, ambulance or police if needed\nRaise the alarm and tell your supervisor\nGo to the assembly point and wait to be counted"
},
{
"h": "Fire",
"kind": "ol",
"text": "Only use an extinguisher if it's small and you've been shown how\nOtherwise get out, close doors behind you, and go to the assembly point"
},
{
"h": "First aid",
"kind": "ol",
"text": "Know where the first aid kit and eye wash are, and who the first aiders are\nGet first aid for any injury, however small"
},
{
"h": "Reporting",
"kind": "ol",
"text": "Tell your supervisor about every injury, near miss or hazard straight away\nIt gets logged in Health and safety (Incidents), and serious ones may need to be notified to WorkSafe\nDon't move anything at the scene of a serious incident unless it's to help someone or make it safe"
},
{
"h": "Never",
"kind": "ul",
"text": "Ignore a near miss: it's a warning\nGo back into a building on fire"
}
],
"skills": "Knows the exits, assembly point and how to raise the alarm\nKnows where the first aid kit and eye wash are, and who the first aiders are\nKnows how and when to report an incident, near miss or hazard",
"ppe": []
}
];
