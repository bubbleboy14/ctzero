zero.core.Appliance.Sump = CT.Class({
	CLASSNAME: "zero.core.Appliance.Sump",
	// a sump pit and its (pedestal) pump: front faces local +z; NOTE: position is the BASE (floor
	// level), not the center - so set y to the floor's y. (a building's lowest point - groundwater
	// seeps in, through its drain tile: the stub out its back.) the pit's a poured concrete collar
	// (depth tall - its bottom's dark: it reads as deep), its water rising (inflow - a fraction of
	// the pit a second) - and the pump stands in it: a column, its motor up top, a float on a rod
	// riding the water. once the water's up to onLevel, the float trips the switch (its lever, on the
	// column): the motor hums, the water drops (pumpRate), out the discharge pipe (back to the wall,
	// up the riser, into the wall) - down to offLevel, and it shuts off (the check valve thunks).
	// no power (off, tripped, shorted - see Appliance.short(): fix it with a screwdriver) and it
	// fills to the rim, and over: an overflow puddle spreads out from the pit (spillRate, up to
	// maxSpill - see Puddle), till it's pumping again. (the puddle stays - mop it up.) its panel's
	// button (on the column) is a test run. its water, and its spill, are kept for the session (see
	// Sump.state) - come back later and it's caught up (if it's been off, it's flooded)
	setPower: function(p) {
		this.power = p;
		p || this.stop(true);
		this.setMode();
	},
	do: function(order) {
		if (!this.power) return this.log("do(", order, ") aborted - no power!");
		if (order == "toggle") { // (a test run: it pumps down - a few seconds, at least)
			this._test = this.opts.testRun;
			this._running || this.start();
		}
	},
	start: function(quiet) {
		this._running = true;
		if (!quiet) {
			this.sound("click"); // (the float switch)
			this.sound("flush"); // (the first gulp, up the riser)
			this.ambience("fan"); // (the motor)
		}
		this.setMode();
	},
	stop: function(quiet) {
		if (!this._running) return;
		this._running = false;
		this._test = 0;
		if (!quiet) {
			this.sound("click");
			this.sound("lid"); // (the check valve, slamming shut)
		}
		this.ambience(null);
		this.setMode();
	},
	setMode: function() {
		if (!this.isReady()) return;
		this.diode.setColor(this.power ? (this.spilling() ? 0xffaa00 : 0x00ff00) : 0x000000);
		// the switch's lever: up (on) or down (off)
		this.adjust("rotation", "z", this._running ? -0.35 : 0.35, false, this.pump.switchbox.lever.group);
	},
	spilling: function() {
		return this.level >= 1;
	},
	// a moment's worth (dts seconds) of seeping in, and pumping out - and spilling over. (quiet:
	// catching up - see catchUp(): no sounds)
	step: function(dts, quiet) {
		const oz = this.opts;
		this.level += oz.inflow * dts;
		if (this.power && !this._running && this.level >= oz.onLevel)
			this.start(quiet);
		if (this._running) {
			this.level -= oz.pumpRate * dts;
			this._test = Math.max(0, this._test - dts);
			if (this.level <= oz.offLevel && !this._test)
				this.stop(quiet);
			this.level = Math.max(0, this.level);
		}
		if (this.level > 1) { // (over the rim)
			this.level = 1;
			this.spill(oz.spillRate * dts, quiet);
		}
	},
	spill: function(amount, quiet) {
		const oz = this.opts, pud = this.puddle;
		if (!pud) return this.makePuddle(amount);
		if (!pud.isReady() || pud.group.scale.x >= oz.maxSpill) return;
		pud.drip(Math.min(amount, oz.maxSpill - pud.group.scale.x));
		if (!quiet && Date.now() > (this._splashed || 0)) { // (spilling over the rim - now and then)
			this.sound("drip");
			this._splashed = Date.now() + 2500 + Math.random() * 2500;
		}
	},
	// the overflow puddle, around the pit (scale: how far out it's spread - see Puddle)
	makePuddle: function(scale) {
		const r = zero.core.current.room, p = this.position();
		this.puddle = r.addObject(CT.merge(this.opts.puddle, {
			thing: "Puddle",
			name: this.name + "_puddle",
			kind: "puddle", // (the room's puddle{} - eg for mopping: see Item.mop())
			secondary: true,
			scale: [scale, 0.05, scale],
			position: [p.x, this.getBounds().min.y, p.z]
		}));
	},
	// how long it's been since it was last seen (see Sump.state) - up to catchUp seconds - played
	// out (quietly), with the power it's got now
	catchUp: function() {
		const st = zero.core.Appliance.Sump.state[this.stateKey()],
			secs = st ? Math.min(this.opts.catchUp, (Date.now() - st.at) / 1000) : 0;
		for (let t = 0; t < secs; t++)
			this.step(1, true);
		this._running && this.ambience("fan");
	},
	save: function() {
		const pud = this.puddle;
		zero.core.Appliance.Sump.state[this.stateKey()] = {
			level: this.level,
			spill: (pud && pud.isReady()) ? pud.group.scale.x : this._spill,
			at: Date.now()
		};
	},
	tick: function(dts) {
		if (!this.isReady()) return;
		if (!this._caughtUp) { // (the first tick: its power's in by now)
			this._caughtUp = true;
			this.catchUp();
		}
		this.step(dts);
		this.save();
		// the water's surface (and the float, riding it)
		const oz = this.opts, wy = oz.low + (oz.depth - 2 - oz.low) * this.level;
		this.water.group.position.y = wy;
		this.pump.float.group.position.y = wy + 0.5; // (riding half in)
		this._running && this.adjust("rotation", "y", (Math.random() - 0.5) * 0.04, false, this.pump.motor.fins.group); // (a hum)
		if (this._wasSpilling != this.spilling()) {
			this._wasSpilling = this.spilling();
			this.setMode();
		}
	},
	onremove: function() {
		this.save();
		this.unregTicker();
		this.unambient();
		this.unplug();
	},
	preassemble: function() {
		const oz = this.opts, pz = oz.parts, roz = zero.core.current.room.opts,
			R = oz.radius, D = oz.depth, T = oz.collar, H = oz.column,
			back = -(R + T + oz.pipeLength), py = oz.discharge,
			shad = { castShadow: roz.shadows, receiveShadow: roz.shadows },
			pipe = (name, len, pos, rot, r) => ({
				name: name,
				cylinderGeometry: [r || 2.2, r || 2.2, len, 10],
				position: pos,
				rotation: rot || [0, 0, 0],
				material: oz.pipe
			});
		// the pit: a concrete collar (outside, inside - open-ended, so each one's material is its own,
		// sided: CT.merge() is shallow - and a rounded rim), its dark bottom
		pz.push(CT.merge({
			name: "collar",
			cylinderGeometry: [R + T, R + T, D, 24, 1, true],
			position: [0, D / 2, 0],
			material: CT.merge({ side: THREE.DoubleSide }, oz.concrete.material)
		}, oz.concrete, shad));
		pz.push(CT.merge({
			name: "lining", // (darker - damp)
			cylinderGeometry: [R, R, D, 24, 1, true],
			position: [0, D / 2, 0],
			material: CT.merge({ color: 0x6a665e, side: THREE.DoubleSide }, oz.concrete.material)
		}, oz.concrete));
		pz.push(CT.merge(oz.concrete, {
			name: "rim",
			torusGeometry: [R + T / 2, T / 2, 6, 24],
			rotation: [Math.PI / 2, 0, 0],
			position: [0, D, 0]
		}));
		pz.push({
			name: "bottom",
			cylinderGeometry: [R, R, 0.4, 24],
			position: [0, 0.3, 0],
			material: { color: 0x0b0a08, shininess: 0 }
		});
		pz.push({ // (see tick())
			name: "water",
			cylinderGeometry: [R - 0.2, R - 0.2, 0.6, 24],
			position: [0, oz.low, 0],
			material: oz.waterLook
		});
		// the drain tile: from just inside the pit, back through the collar, to the wall
		pz.push(pipe("tile", T + oz.pipeLength + 1, [-R / 2, 5, (back - R + 1) / 2], [Math.PI / 2, 0, 0], 3.5));
		// the pump: its column (up from the pit's bottom), its motor up top, the switch (a box, its
		// lever, the panel's button, the diode), and the float on its rod (see tick())
		pz.push({
			name: "pump",
			parts: [CT.merge(pipe("column", H, [0, H / 2, 0], null, 2.8), shad), {
				name: "motor",
				position: [0, H + 9, 0],
				parts: [CT.merge({
					name: "housing",
					cylinderGeometry: [8, 8, 16, 16],
					material: oz.paint
				}, shad), {
					name: "cap",
					cylinderGeometry: [6, 8, 3, 16],
					position: [0, 9.5, 0],
					material: oz.paint
				}, {
					name: "fins", // (cooling ribs, round the housing - they buzz, running: see tick())
					parts: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(i => ({
						name: "fin" + i,
						boxGeometry: [1.2, 13, 1.2],
						position: [8.2 * Math.sin(i * Math.PI / 6), 0, 8.2 * Math.cos(i * Math.PI / 6)],
						material: oz.trim
					}))
				}, {
					name: "cord", // (its plug's in the wall - see opts.circuit)
					cylinderGeometry: [0.6, 0.6, 18, 6],
					position: [-8, -2, 0],
					rotation: [0, 0, 0.5],
					material: { color: 0x111111 }
				}]
			}, {
				name: "switchbox",
				position: [3.5, H - 14, 2],
				parts: [{
					name: "box",
					boxGeometry: [6, 9, 6],
					material: oz.trim
				}, {
					name: "lever", // (up: on - down: off - see setMode())
					position: [3, 0, 0],
					parts: [{
						name: "arm",
						boxGeometry: [6, 0.8, 1.6],
						position: [3, 0, 0],
						material: oz.pipe
					}]
				}]
			}, {
				name: "float", // (its y: the water's - see tick())
				position: [9.5, oz.low, 0],
				parts: [{
					name: "ball",
					sphereGeometry: 3.5,
					sphereSegs: 10,
					material: { color: 0xd8d2c0, shininess: 30 }
				}, {
					name: "rod",
					cylinderGeometry: [0.5, 0.5, H - 8, 6],
					position: [0, (H - 8) / 2, 0],
					material: oz.pipe
				}, {
					name: "stop0",
					cylinderGeometry: [1.2, 1.2, 1.5, 8],
					position: [0, H - 28, 0],
					material: oz.trim
				}, {
					name: "stop1",
					cylinderGeometry: [1.2, 1.2, 1.5, 8],
					position: [0, H - 16, 0],
					material: oz.trim
				}]
			}]
		});
		pz.push(CT.merge(oz.controls, { // (on the column, under the switch - top level: see Room._togglable)
			thing: "Panel",
			name: "controls",
			position: [0, H - 26, 4.5],
			baseColor: 0x222222,
			button: [{
				appliance: this.name, order: "toggle"
			}]
		}));
		pz.push({
			name: "diode",
			intensity: 0.2,
			color: 0x000000,
			position: [0, H - 19.5, 5],
			circuit: oz.circuit,
			diode: true, // (a glowing dot, not a light - see Bulb.diodeParts())
			subclass: zero.core.Appliance.Bulb
		});
		// the discharge: back from the column (py up), to the wall, up the riser (a check valve on
		// it), and into the wall (riser: its top)
		pz.push(pipe("discharge", -back, [0, py, back / 2], [Math.PI / 2, 0, 0]));
		pz.push(pipe("riser", oz.riser - py, [0, (oz.riser + py) / 2, back + 3]));
		pz.push(pipe("valve", 9, [0, py + 16, back + 3], null, 3.6));
		pz.push(pipe("outlet", 6, [0, oz.riser, back], [Math.PI / 2, 0, 0]));
		[py, oz.riser].forEach((y, i) => pz.push({ // (elbows)
			name: "elbow" + i,
			sphereGeometry: 2.8,
			sphereSegs: 8,
			position: [0, y, back + 3],
			material: oz.pipe
		}));
	},
	init: function(opts) {
		this.opts = CT.merge(opts, {
			radius: 22, // (the pit's, inside)
			collar: 4, // (its concrete collar's thickness)
			depth: 22, // (the collar's height - the pit, as far as you can see)
			low: 2, // (the water's lowest - its surface, over the pit's bottom)
			column: 64, // (the pump's column - the motor's on top)
			pipeLength: 14, // (from the collar's back to the wall)
			discharge: 40, // (the discharge pipe's height, out the column)
			riser: 110, // (the riser's top - where it goes into the wall)
			level: 0.35, // (its water, to start: 0 - low - to 1 - the rim)
			inflow: 0.01, // (a fraction of the pit a second - seeping in)
			pumpRate: 0.12, // (... and pumped out)
			onLevel: 0.7,
			offLevel: 0.15,
			testRun: 3, // (seconds - at least - see do())
			spillRate: 0.02, // (the overflow puddle's spread, a second - see Puddle.drip())
			maxSpill: 7,
			catchUp: 900, // (seconds - at most - see catchUp())
			puddle: {
				halfSphere: 30,
				material: { shininess: 100, color: 0x8a9a90 } // (murky)
			},
			concrete: { texture: "/maps/one/cement.jpg", material: { color: 0xa8a49a } },
			waterLook: { color: 0x2c3a32, shininess: 120, specular: 0x667766, transparent: true, opacity: 0.88 },
			paint: { color: 0x3a5872, shininess: 35, specular: 0x333333 }, // (faded blue)
			trim: { color: 0x1c1c1c, shininess: 30 },
			pipe: { color: 0x2e2e2c, shininess: 40, specular: 0x333333 }, // (black iron)
			ambients: ["fan"],
			ambon: false,
			audroot: "zero.core.Appliance"
		}, this.opts);
		this.level = this.opts.level;
		this._spill = 0;
		this._test = 0;
		this.onReady(() => { // (as it was left, this session - see save(), catchUp())
			const st = zero.core.Appliance.Sump.state[this.stateKey()];
			if (st) {
				this.level = st.level;
				this._spill = st.spill;
			}
			this._spill && this.makePuddle(this._spill);
			this.setMode();
			this.regTicker();
		});
	}
}, zero.core.Appliance);

zero.core.Appliance.Sump.state = {}; // (this session - stateKey() -> { level, spill, at })
