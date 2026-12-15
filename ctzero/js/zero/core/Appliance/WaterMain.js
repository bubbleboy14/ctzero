zero.core.Appliance.WaterMain = CT.Class({
	CLASSNAME: "zero.core.Appliance.WaterMain",
	powered: false,
	// a building's water main (a fixture - see Room._fixtures): front faces local +z; NOTE:
	// position is the BASE (floor level) - its pipe comes up out of the floor, against the wall
	// (just behind it - -z), and on up into the ceiling (rise). on it, going up: the water meter
	// (its little red flow star spins while water's going through), the gate valve - its big red
	// handwheel out front (this.controls: turn it - see Wheel, and turn()) - and a pressure gauge
	// (what's past the valve: up, open - down to nothing, shut). shut it and the water's off (for
	// the session - see Appliance.setMain()) to everything on it (opts.main - default "building"),
	// in every zone: faucets run dry, toilets won't refill, washers won't fill, and the plumbing's
	// leaks (eg the drips from the ceiling - see Drip) stop. turn it again to open it back up
	isOpen: function() { // (is it? - not open(): vu.clix would make that a button)
		return zero.core.Appliance.watered(this.opts.main);
	},
	// (the wheel, turned - see Wheel) several turns (turns, over turnTime seconds - see tick()),
	// and then it's open, or shut
	turn: function() {
		if (this._turning) return;
		this._turning = this.opts.turnTime;
		this._dir = this.isOpen() ? -1 : 1; // (righty-tighty: shutting, it turns clockwise - from the front)
		this.sound("lever"); // (a squeal - it hasn't been turned in a while)
	},
	tick: function(dts) {
		if (!this.isReady()) return;
		const oz = this.opts, zca = zero.core.Appliance;
		if (this._turning) {
			this._turning = Math.max(0, this._turning - dts);
			this.controls.group.rotation.z += this._dir * oz.turns * 2 * Math.PI * dts / oz.turnTime;
			if (!this._turning) {
				zca.setMain(oz.main || "building", this._dir > 0);
				this.sound(this._dir > 0 ? "faucet" : "click"); // (water rushing back in - or a dull clunk, shut)
			}
		}
		// the gauge: up (and quivering a little) while it's open - bleeding off, shut
		const on = this.isOpen(), target = on ? 0.62 + Math.random() * 0.04 : 0;
		this._pressure += (target - this._pressure) * Math.min(1, dts * (on ? 1.5 : 0.4));
		this.gauge.needle.group.rotation.z = oz.needleSweep * (0.5 - this._pressure);
		on && (this.meter.flow.group.rotation.z -= oz.flowRate * dts); // (the meter's flow star)
	},
	onremove: function() {
		this.unregTicker();
	},
	preassemble: function() {
		const oz = this.opts, pz = oz.parts, roz = zero.core.current.room.opts, R = oz.radius,
			iron = oz.iron, shad = { castShadow: roz.shadows, receiveShadow: roz.shadows },
			cyl = (name, geo, pos, mat, rot) => CT.merge({ name: name, cylinderGeometry: geo,
				position: pos || [0, 0, 0], rotation: rot || [0, 0, 0], material: mat || iron }, shad),
			flange = (name, y) => ({ // a bolted flange (a pipe joint)
				name: name,
				position: [0, y, 0],
				parts: [cyl("ring", [R + 2.5, R + 2.5, 2.4, 16])].concat([0, 1, 2, 3, 4, 5].map(i => ({
					name: "bolt" + i,
					cylinderGeometry: [0.7, 0.7, 3.4, 6],
					position: [(R + 1.6) * Math.sin(i * Math.PI / 3), 0, (R + 1.6) * Math.cos(i * Math.PI / 3)],
					material: oz.bolts
				})))
			}), P2 = Math.PI / 2, my = oz.meterAt, vy = oz.valveAt, gy = oz.gaugeAt;
		pz.push(cyl("riser", [R, R, oz.rise, 16], [0, oz.rise / 2, 0])); // (floor to ceiling)
		pz.push(cyl("floorflange", [R + 3.5, R + 4, 2, 16], [0, 1, 0]));
		[my - 11, my + 11, vy - 11, vy + 11].forEach((y, i) => pz.push(flange("flange" + i, y)));
		pz.push({ // the meter: a bronze body round the pipe, its register out front - a dial, and a
			// little red star that spins with the flow (see tick())
			name: "meter",
			position: [0, my, 0],
			parts: [cyl("body", [R + 3, R + 3, 14, 16], null, oz.bronze),
				cyl("register", [6, 6, 3, 20], [0, 0, R + 3.5], oz.bronze, [P2, 0, 0]),
				cyl("face", [5, 5, 3.2, 20], [0, 0, R + 3.6], { color: 0xece4cc }, [P2, 0, 0]), {
					name: "flow",
					position: [0, -1.5, R + 5.3],
					parts: [0, 1, 2].map(i => ({
						name: "point" + i,
						boxGeometry: [3.2, 0.7, 0.3],
						rotation: [0, 0, i * Math.PI / 3],
						material: { color: 0xb01010 }
					}))
				}, {
					name: "digits", // (the odometer window)
					boxGeometry: [5, 1.4, 0.3],
					position: [0, 2, R + 5.3],
					material: { color: 0x1a1a1a }
				}]
		});
		pz.push({ // the gate valve: its body, round the pipe - its bonnet, out front, and the stem
			name: "valve",
			position: [0, vy, 0],
			parts: [cyl("body", [R + 3, R + 3, 16, 16]),
				cyl("bonnet", [3.4, 3.8, 10, 12], [0, 0, R + 4], null, [P2, 0, 0]),
				cyl("stem", [0.9, 0.9, 6, 8], [0, 0, R + 11], oz.bolts, [P2, 0, 0]), {
					name: "tag", // (a paper tag, on a string, hanging off the bonnet)
					position: [2.5, -5, R + 7],
					rotation: [0, 0, 0.15],
					parts: [{
						name: "string",
						cylinderGeometry: [0.1, 0.1, 4, 4],
						position: [0, 2, 0],
						material: { color: 0xd8d2c0 }
					}, {
						name: "card",
						boxGeometry: [3.6, 5.5, 0.1],
						position: [0, -1.2, 0],
						material: { color: 0xe8dca8 }
					}, {
						name: "print", // (MAIN SHUT-OFF - more or less)
						boxGeometry: [2.6, 0.5, 0.12],
						position: [0, -0.2, 0],
						material: { color: 0x9a1a10 }
					}]
				}]
		});
		pz.push({ // the handwheel (see Wheel - it turns, see tick())
			name: "controls",
			subclass: zero.core.Appliance.WaterMain.Wheel,
			main: this,
			position: [0, vy, R + 14]
		});
		pz.push({ // the pressure gauge, on a stub out front, up past the valve
			name: "gauge",
			position: [0, gy, R],
			parts: [cyl("stub", [1, 1, 5, 8], [0, 0, 2.5], null, [P2, 0, 0]),
				cyl("rim", [5, 5, 2, 20], [0, 0, 5.5], oz.bolts, [P2, 0, 0]),
				cyl("face", [4.3, 4.3, 2.2, 20], [0, 0, 5.6], { color: 0xf2ecd8 }, [P2, 0, 0]), {
					name: "needle",
					position: [0, 0, 6.9],
					rotation: [0, 0, oz.needleSweep / 2],
					parts: [{
						name: "hand",
						boxGeometry: [0.5, 3.6, 0.3],
						position: [0, 1.6, 0],
						material: { color: 0xb01010 }
					}]
				}]
		});
	},
	init: function(opts) {
		this.opts = CT.merge(opts, {
			rise: 150, // (floor to ceiling)
			radius: 4, // (the pipe's)
			meterAt: 32,
			valveAt: 72,
			gaugeAt: 104,
			turns: 4, // (the wheel's - to open, or shut)
			turnTime: 3, // (seconds)
			needleSweep: 4.4, // (radians - the gauge's full scale: 7 o'clock to 5 o'clock - see Boiler)
			flowRate: 3, // (the meter's star - radians a second)
			iron: { color: 0x3a3430, shininess: 25, specular: 0x222222 }, // (black iron, gone a little rusty)
			bronze: { color: 0x7a5a30, shininess: 50, specular: 0x554422 },
			bolts: { color: 0x5a544e, shininess: 40 },
			audroot: "zero.core.Appliance"
		}, this.opts);
		this._pressure = 0;
		this.onReady(() => {
			this._pressure = this.isOpen() ? 0.64 : 0;
			this.regTicker();
		});
	}
}, zero.core.Appliance);

// the gate valve's handwheel (its controls - so vu.clix's togglable flow, touch controls ->
// controls.toggle(), turns it): a red iron rim, its spokes, its hub
zero.core.Appliance.WaterMain.Wheel = CT.Class({
	CLASSNAME: "zero.core.Appliance.WaterMain.Wheel",
	toggle: function() {
		this.opts.main.turn();
	},
	preassemble: function() {
		const red = { color: 0xa01810, shininess: 40 };
		this.opts.parts.push({
			name: "rim",
			torusGeometry: [9, 1.1, 8, 24],
			material: red
		}, {
			name: "hub",
			cylinderGeometry: [2, 2, 2.5, 12],
			rotation: [Math.PI / 2, 0, 0],
			material: red
		});
		[0, 1, 2].forEach(i => this.opts.parts.push({
			name: "spoke" + i,
			boxGeometry: [17.6, 1.2, 1],
			rotation: [0, 0, i * Math.PI / 3],
			material: red
		}));
	}
}, zero.core.Thing);
