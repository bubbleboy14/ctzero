zero.core.Appliance.GreaseTrap = CT.Class({
	CLASSNAME: "zero.core.Appliance.GreaseTrap",
	powered: false,
	// a grease trap (a fixture): a steel box on the floor, against the wall - the kitchens' drains come in one side
	// (out of the wall), out the other. front faces local +z; NOTE: position is the BASE (floor level). its grease is
	// its sewer's (opts.sewer - default "building": see Appliance.sewer() - the kitchen sinks, and the building, fill it
	// up): full, every kitchen sink on it drains slowly (see Leaker.drainage()). open() lifts its lid (hinged at the
	// back) - and with it up, a mop, thrust in, scoops some out (see scoop(), Item.mop())
	open: function(cb) {
		this._open = !this._open;
		this.sound("lid");
		this.lid.slides({
			rotation: { x: this._open ? -1.7 : 0 }
		}, cb, 900);
	},
	isOpen: function() {
		return !!this._open;
	},
	// (a mop, thrust in - see Item.mop()): "shut" (its lid's down), "clean" (nothing much in it), or true - a scoop's out
	scoop: function() {
		const s = zero.core.Appliance.sewer(this.opts.sewer);
		if (!this._open) return "shut";
		if (s.grease < this.opts.clean) return "clean";
		s.grease = Math.max(0, s.grease - this.opts.scoop);
		this.sound("drip");
		this.setGrease();
		return true;
	},
	setGrease: function() { // (its top, inside - how full it is)
		const oz = this.opts, g = zero.core.Appliance.sewer(oz.sewer).grease;
		this.grease.group.position.y = 3 + (oz.height - 7) * (0.25 + 0.75 * g);
		this.grease.material.color.setHex(g >= 1 ? 0x8a7230 : 0x6a6040); // (full: a thick yellow cake)
	},
	tick: function(dts) {
		if (!this.isReady()) return;
		if ((this._checked = (this._checked || 0) + dts) > 1) {
			this._checked = 0;
			this.setGrease();
		}
	},
	onremove: function() {
		this.unregTicker();
		this.unambient();
	},
	preassemble: function() {
		const oz = this.opts, pz = oz.parts, roz = zero.core.current.room.opts, W = oz.width, D = oz.depth, H = oz.height,
			t = 1.2, P2 = Math.PI / 2, shad = { castShadow: roz.shadows, receiveShadow: roz.shadows },
			wall = (name, dims, pos) => CT.merge({ name: name, boxGeometry: dims, position: pos, material: oz.steel }, shad);
		// the box: four walls, a floor (open on top - its lid's there), a lip round the top
		pz.push(wall("front", [W, H, t], [0, H / 2, D / 2 - t / 2]));
		pz.push(wall("back", [W, H, t], [0, H / 2, -D / 2 + t / 2]));
		pz.push(wall("left", [t, H, D], [-W / 2 + t / 2, H / 2, 0]));
		pz.push(wall("right", [t, H, D], [W / 2 - t / 2, H / 2, 0]));
		pz.push({
			name: "floor",
			boxGeometry: [W - 2 * t, 1, D - 2 * t],
			position: [0, 0.5, 0],
			material: { color: 0x1a1610 }
		});
		pz.push({ // (what's floating in it - see setGrease())
			name: "grease",
			boxGeometry: [W - 2 * t - 0.2, 0.8, D - 2 * t - 0.2],
			position: [0, H / 2, 0],
			material: { color: 0x6a6040, shininess: 70, specular: 0x554422 }
		});
		pz.push({ // (dark, under the grease: the baffle down the middle)
			name: "baffle",
			boxGeometry: [t, H - 4, D - 2 * t],
			position: [0, H / 2 - 1, 0],
			material: oz.steel
		});
		// the lid (hinged at the back - see open()): a steel plate, its handle out front, a stamped plate
		pz.push({
			name: "lid",
			position: [0, H + 0.6, -D / 2],
			parts: [CT.merge({
				name: "plate",
				boxGeometry: [W + 2, 1.2, D + 2],
				position: [0, 0, D / 2],
				material: oz.steel
			}, shad), {
				name: "handle",
				torusGeometry: [3, 0.6, 6, 12, Math.PI],
				position: [0, 0.6, D - 2],
				material: oz.bolts
			}, {
				name: "stamp", // (GREASE TRAP - more or less)
				boxGeometry: [W * 0.4, 0.3, 4],
				position: [0, 0.7, D / 2],
				material: { color: 0x4a4c4e }
			}].concat([[-1, -1], [1, -1], [-1, 1], [1, 1]].map((c, i) => ({
				name: "bolt" + i,
				cylinderGeometry: [0.8, 0.8, 1.6, 6],
				position: [c[0] * (W / 2 - 2), 0.8, D / 2 + c[1] * (D / 2 - 2)],
				material: oz.bolts
			})))
		});
		// the pipes: in from the wall on the left, out the right - each up, then back into the wall
		[-1, 1].forEach((side, i) => {
			const x = side * (W / 2 + 3);
			pz.push({
				name: "pipe" + i,
				cylinderGeometry: [2.2, 2.2, 6, 10],
				position: [side * (W / 2 + 1.5), H - 8, 0],
				rotation: [0, 0, P2],
				material: oz.pipe
			}, {
				name: "riser" + i,
				cylinderGeometry: [2.2, 2.2, oz.pipeRise, 10],
				position: [x, H - 8 + oz.pipeRise / 2, 0],
				material: oz.pipe
			}, {
				name: "back" + i,
				cylinderGeometry: [2.2, 2.2, D / 2 + oz.wallGap, 10],
				position: [x, H - 8 + oz.pipeRise, -(D / 2 + oz.wallGap) / 2],
				rotation: [P2, 0, 0],
				material: oz.pipe
			});
		});
	},
	init: function(opts) {
		this.opts = CT.merge(opts, {
			width: 56,
			depth: 36,
			height: 26,
			pipeRise: 30, // (the pipes: up from its sides...)
			wallGap: 6, // (... and back into the wall, behind it)
			scoop: 0.25, // (of a full trap - each mop thrust)
			clean: 0.1, // (as clean as it gets)
			steel: { color: 0x5e6264, shininess: 45, specular: 0x333333 },
			bolts: { color: 0x4a4642, shininess: 40 },
			pipe: { color: 0x2e2e2c, shininess: 40, specular: 0x333333 },
			audroot: "zero.core.Appliance"
		}, this.opts);
		this.onReady(() => {
			this.setGrease();
			this.regTicker();
		});
	}
}, zero.core.Appliance);
