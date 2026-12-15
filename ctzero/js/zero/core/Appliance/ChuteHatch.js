zero.core.Appliance.ChuteHatch = CT.Class({
	CLASSNAME: "zero.core.Appliance.ChuteHatch",
	powered: false,
	// a trash chute's hatch, in a wall (a fixture - see Room._fixtures): front faces local +z (out of
	// the wall); NOTE: position is the hatch's middle, on the wall's face. a stainless frame, a
	// tilt-out hopper door (hinged at the bottom - its handle along the top: open() pulls it out,
	// held open while you're at it - see Appliance.swing()), the dark throat behind it, and a
	// little sign over it. something carried (a tool, food, a tape - see Person.carry()), thrust
	// at it (see Item.chutes()): the door comes open, and down it goes (see take()) - to the
	// compactor at the bottom of its chute (opts.chute - default "building": see
	// Appliance.Compactor - its hopper, for the session: fish it back out of there, before it's
	// compacted)
	open: function(cb) {
		const door = this.door;
		door._swinging || this.sound("swing");
		this.swing(door, {
			rotation: { x: this.opts.tilt }
		}, cb, () => this.sound("lid")); // (clanging shut)
	},
	// item (an Item, carried - see Item.chutes()): down the chute - out of your hand, into the
	// compactor's hopper (see Compactor.chuted())
	take: function(item) {
		const per = item.person, oz = item.opts, side = item.hand();
		if (oz.piece) // (a carried piece of furniture - eg a chair)
			return per.sayone(["that won't fit", "it's way too big for that", "not a chance"]);
		if (!oz.fakeKey) // (real gear - eg a game's: it's yours)
			return per.sayone(["i'd better hang on to that", "i might need that", "no way - that's mine"]);
		this.open(() => {
			if (!per.held(side)) return; // (gone already - eg dropped)
			per.uncarry(side); // (not home: it's gone - down the chute)
			zero.core.Appliance.Compactor.chuted(this.opts.chute, oz);
			this.sound("slide"); // (rattling all the way down)
			per.sayone(["down it goes", "bye bye", "good riddance", "there it goes", "out with the trash"]);
		});
		return true;
	},
	preassemble: function() {
		const oz = this.opts, pz = oz.parts, W = oz.width, H = oz.height, DW = W - 8, DH = oz.doorHeight,
			steel = oz.steel, by = -H / 2 + 6; // (the door's hinge - near the frame's bottom)
		pz.push({ // the frame: a stainless plate on the wall
			name: "frame",
			boxGeometry: [W, H, 1],
			position: [0, 0, 0.5],
			material: steel
		});
		pz.push({ // the throat: dark, behind the door (into the wall)
			name: "throat",
			boxGeometry: [DW, DH, 0.4],
			position: [0, by + DH / 2, 1.05],
			material: { color: 0x0a0a0a }
		});
		pz.push({ // the door: its front, its handle
			name: "door",
			position: [0, by, 1.6],
			parts: [{
				name: "front",
				boxGeometry: [DW, DH, 0.8],
				position: [0, DH / 2, 0],
				material: steel
			}, {
				name: "handle",
				cylinderGeometry: [0.7, 0.7, DW * 0.6, 8],
				rotation: [0, 0, Math.PI / 2],
				position: [0, DH - 3, 2],
				material: oz.handleLook
			}].concat([-1, 1].map(s => ({ // (its grips' posts)
				name: "post" + (s < 0 ? 0 : 1),
				boxGeometry: [0.8, 0.8, 2],
				position: [s * DW * 0.28, DH - 3, 1],
				material: oz.handleLook
			})))
		});
		pz.push({ // the sign, over it: a dark plate, a red stripe (TRASH CHUTE - more or less)
			name: "sign",
			position: [0, H / 2 + 5, 0.4],
			parts: [{
				name: "plate",
				boxGeometry: [W * 0.7, 6, 0.6],
				material: { color: 0x22262a, shininess: 40 }
			}, {
				name: "stripe",
				boxGeometry: [W * 0.5, 1.2, 0.7],
				material: { color: 0xc8301e }
			}]
		});
	},
	init: function(opts) {
		this.opts = CT.merge(opts, {
			width: 36,
			height: 34,
			doorHeight: 24,
			tilt: 0.8, // (radians - open)
			chute: "building",
			steel: { color: 0xb8bcbe, shininess: 90, specular: 0x666666 },
			handleLook: { color: 0x3a3a3a, shininess: 60 },
			audroot: "zero.core.Appliance"
		}, this.opts);
	}
}, zero.core.Appliance);
