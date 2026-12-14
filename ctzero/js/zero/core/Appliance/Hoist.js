zero.core.Appliance.Hoist = CT.Class({
	CLASSNAME: "zero.core.Appliance.Hoist",
	// an elevator's traction machine (in its machine room, under the shaft): on a steel bedplate
	// (position: its center - y: floor + bed / 2; front faces local +z), a motor, its brake (a drum,
	// two shoes, a solenoid), a gearbox, and the drive sheave - the hoist ropes over it, up into the
	// ceiling (the shaft), the car's side out front (+z) and the counterweight's at the back. a
	// controller cabinet (cabinet: [x, z] - from the machine's center) has its relays (they flicker
	// as it runs), its diode (green: ready - red: no power), and a button: a trip, now (an
	// inspection run). someone's always riding it (the car's off in another zone): while it's
	// powered, it makes a trip (trip seconds: as long as an Elevator's ride) every wait[0] to
	// wait[1] seconds - the brake lets go, the motor spins up, the sheave turns (one way going up,
	// the other going down - the rope marks going with it), then it slows, and the brake sets. a
	// power cut stops it dead. and its gearbox weeps oil (see Leaker: mop it, or tighten it up)
	setPower: function(p) {
		this.power = p;
		p ? this.schedule() : this.halt();
		this.setMode();
	},
	do: function(order) {
		if (!this.power) return this.log("do(", order, ") aborted - no power!");
		if (order == "toggle") { // (an inspection run - unless it's going already)
			this.sound("button");
			this._dir || this.trip();
		}
	},
	// the next trip, wait[0] to wait[1] seconds out
	schedule: function() {
		const w = this.opts.wait;
		clearTimeout(this._waiter);
		if (!this.power || this.removed) return;
		this._waiter = setTimeout(this.trip, 1000 * (w[0] + Math.random() * (w[1] - w[0])));
	},
	// a ride: to another floor (up or down - the sheave's way), trip seconds, then the brake
	trip: function() {
		const oz = this.opts;
		clearTimeout(this._waiter);
		if (!this.power || this.removed || this._dir) return;
		let to = Math.floor(Math.random() * (oz.floors - 1));
		if (to >= this._floor) to += 1; // (any floor but this one)
		this._dir = to > this._floor ? 1 : -1;
		this._floor = to;
		this.sound("click"); // (the brake, letting go)
		this.sound("elevator");
		this.ambience("fan"); // (the motor's hum)
		this.setMode();
		this._stopper = setTimeout(this.stop, oz.trip * 1000);
	},
	stop: function() { // (slowing - tick() brings it to a stop: then the brake sets)
		delete this._stopper;
		this._slowing = true;
	},
	halt: function() { // (a power cut: the brake grabs - dead stop)
		clearTimeout(this._waiter);
		clearTimeout(this._stopper);
		this._speed = 0;
		this._dir && this.setBrake();
	},
	setBrake: function() { // (not brake() - that's its brake part)
		delete this._dir;
		delete this._slowing;
		this.ambience(null);
		this.sound("click");
		this.setMode();
		this.schedule();
	},
	setMode: function() {
		if (!this.isReady()) return;
		this.diodeColor(this.power ? 0x00ff00 : 0xff0000); // (shorting, and live: it flashes - see Appliance.fritz())
		this.relays(this._dir ? 0.5 : 0);
	},
	relays: function(odds) { // the cabinet's relay lights: dark - or (odds) some lit
		const rz = this.cabinet && this.cabinet.relays;
		if (!rz) return;
		Object.values(rz).forEach(function(r) {
			const mat = r.material;
			if (!mat || !mat.emissive) return;
			mat.emissive.setHex(Math.random() < odds ? 0xffb040 : 0x000000);
		});
	},
	tick: function(dts) {
		if (!this.isReady() || !this._dir) return;
		const oz = this.opts, top = this._slowing ? 0 : 1;
		this._speed += (top - this._speed) * Math.min(1, dts * oz.ramp);
		if (this._slowing && this._speed < 0.03)
			return this.setBrake();
		const turn = this._dir * this._speed * dts;
		this.sheave.group.rotation.x -= turn * oz.sheaveRate;
		this.coupling.group.rotation.x -= turn * oz.sheaveRate * oz.ratio;
		this.drum.group.rotation.x -= turn * oz.sheaveRate * oz.ratio;
		// the ropes' marks: up on the car's side (going up), down the counterweight's - and wrapping
		const rope = oz.ropes, run = turn * oz.sheaveRate * oz.sheave;
		["car", "counter"].forEach((side, s) => {
			this._marks[side].forEach(function(m) {
				let y = m.position.y + (s ? -run : run);
				y = ((y % rope) + rope) % rope;
				m.position.y = y;
			});
		});
		Math.random() < dts * 6 && this.relays(0.5); // (relays clacking)
	},
	onremove: function() {
		clearTimeout(this._waiter);
		clearTimeout(this._stopper);
		clearTimeout(this.dripper); // (see Leaker)
		this.unfritz();
		this.unregTicker();
		this.unambient();
		this.unplug();
	},
	preassemble: function() {
		const oz = this.opts, pz = oz.parts, roz = zero.core.current.room.opts,
			L = oz.length, W = oz.width, B = oz.bed, b2 = B / 2, R = oz.sheave,
			sy = b2 + R + 6, shad = { castShadow: roz.shadows, receiveShadow: roz.shadows },
			sx = L / 2 - 20, cab = oz.cabinet, ch = oz.cabinetHeight;
		oz.leakAt = oz.leakAt || [sx - 34, 0, W / 2 + 18]; // (the gearbox's oil - out front: see Leaker)
		// the ropes' length: from the sheave's center up to the ceiling (the shell's top)
		if (!oz.ropes) {
			const sh = roz.shell && roz.shell.dimensions;
			oz.ropes = sh ? Math.max(40, sh[1] / 2 - (oz.position[1] + sy)) : 200;
		}
		pz.push(CT.merge({ // the bedplate - a steel channel frame, on the floor
			name: "bed",
			boxGeometry: [L, B, W],
			material: oz.steel
		}, shad));
		pz.push(CT.merge({ // the motor: a drum along x, end bells, a few cooling bands
			name: "motor",
			position: [-L / 2 + 38, b2 + 24, 0],
			parts: [CT.merge({
				name: "frame",
				cylinderGeometry: [22, 22, 56, 20],
				rotation: [0, 0, Math.PI / 2],
				material: oz.paint
			}, shad), {
				name: "bell0",
				cylinderGeometry: [16, 20, 8, 20],
				rotation: [0, 0, Math.PI / 2],
				position: [-31, 0, 0],
				material: oz.paint
			}, {
				name: "bell1",
				cylinderGeometry: [20, 16, 8, 20],
				rotation: [0, 0, Math.PI / 2],
				position: [31, 0, 0],
				material: oz.paint
			}, {
				name: "box", // (the terminal box, on top)
				boxGeometry: [14, 8, 12],
				position: [0, 25, 0],
				material: oz.steel
			}, {
				name: "feet",
				boxGeometry: [40, 8, 34],
				position: [0, -20, 0],
				material: oz.steel
			}].concat([-14, 0, 14].map((x, i) => ({
				name: "band" + i,
				torusGeometry: [22.3, 0.9, 6, 24],
				rotation: [0, Math.PI / 2, 0],
				position: [x, 0, 0],
				material: oz.steel
			})))
		}, shad));
		pz.push({ // the coupling (between the motor and the brake - it spins, fast: see tick())
			name: "coupling",
			position: [-L / 2 + 74, b2 + 24, 0],
			parts: [{
				name: "disc",
				cylinderGeometry: [9, 9, 6, 12],
				rotation: [0, 0, Math.PI / 2],
				material: oz.steel
			}].concat([0, 1, 2, 3].map(i => ({
				name: "bolt" + i,
				boxGeometry: [7, 2, 2],
				position: [0, Math.sin(i * Math.PI / 2) * 6, Math.cos(i * Math.PI / 2) * 6],
				material: { color: 0xd0c060, shininess: 60 } // (painted - so you can see it turn)
			})))
		});
		const bx = -L / 2 + 92;
		pz.push({ // the brake drum (it turns with the coupling)
			name: "drum",
			position: [bx, b2 + 24, 0],
			parts: [{
				name: "rim",
				cylinderGeometry: [15, 15, 12, 20],
				rotation: [0, 0, Math.PI / 2],
				material: { color: 0x9a9a98, shininess: 90, specular: 0x666666 }
			}, {
				name: "stripe", // (a paint mark - to see it turn)
				boxGeometry: [12.4, 3, 1],
				position: [0, 0, 14.8],
				material: { color: 0xe8e0c0 }
			}]
		});
		pz.push({ // ... and the brake: its shoes (an arm each side), its solenoid on top
			name: "brake",
			position: [bx, b2, 0],
			parts: [-1, 1].map((s, i) => ({
				name: "arm" + i,
				boxGeometry: [6, 46, 5],
				position: [0, 23, s * 19],
				material: oz.paint
			})).concat([{
				name: "solenoid",
				boxGeometry: [14, 12, 16],
				position: [0, 50, 0],
				material: oz.steel
			}, {
				name: "spring",
				cylinderGeometry: [2, 2, 40, 6],
				rotation: [Math.PI / 2, 0, 0],
				position: [0, 44, 0],
				material: { color: 0x6a6a68 }
			}])
		});
		pz.push(CT.merge({ // the gearbox (worm gear) - the sheave on its output shaft
			name: "gearbox",
			boxGeometry: [34, 46, 44],
			position: [sx - 34, b2 + 23, 0],
			material: oz.paint
		}, shad));
		pz.push({
			name: "shaft",
			cylinderGeometry: [5, 5, 34, 10],
			rotation: [0, 0, Math.PI / 2],
			position: [sx - 14, sy, 0],
			material: oz.steel
		});
		pz.push({ // the drive sheave: a big grooved wheel (it turns - see tick()), spokes on its face
			name: "sheave",
			position: [sx, sy, 0],
			parts: [CT.merge({
				name: "wheel",
				cylinderGeometry: [R, R, oz.ropeCount * 4 + 8, 28],
				rotation: [0, 0, Math.PI / 2],
				material: { color: 0x58595a, shininess: 70, specular: 0x555555 }
			}, shad), {
				name: "hub",
				cylinderGeometry: [8, 8, oz.ropeCount * 4 + 12, 12],
				rotation: [0, 0, Math.PI / 2],
				material: oz.steel
			}].concat([0, 1, 2].map(i => ({
				name: "spoke" + i,
				boxGeometry: [2, R * 2 - 8, 5],
				rotation: [i * Math.PI / 3, 0, 0],
				position: [oz.ropeCount * 2 + 4.5, 0, 0],
				material: { color: 0xc8b048, shininess: 40 }
			}))).concat(this.ropeX().map((x, i) => ({ // (the grooves - the ropes' wraps)
				name: "wrap" + i,
				torusGeometry: [R, 1.1, 6, 32],
				rotation: [0, Math.PI / 2, 0],
				position: [x, 0, 0],
				material: oz.rope
			})))
		});
		["car", "counter"].forEach((side, s) => { // the ropes, up to the ceiling - car's side out front
			const z = s ? -R : R, rope = oz.ropes;
			pz.push({
				name: side + "ropes",
				position: [sx, sy + rope / 2, z],
				parts: this.ropeX().map((x, i) => ({
					name: "rope" + i,
					cylinderGeometry: [1.1, 1.1, rope, 6],
					position: [x, 0, 0],
					material: oz.rope
				}))
			});
			pz.push({ // ... their marks (paint dabs - they move with the ropes: see tick())
				name: side + "marks",
				position: [sx, sy, z],
				parts: [0, 1, 2, 3].map(i => ({
					name: "mark" + i,
					boxGeometry: [oz.ropeCount * 4, 3, 2.8],
					position: [0, (i + (s ? 0.5 : 0)) * rope / 4, 0],
					material: { color: 0xe8e0c0 }
				}))
			});
			pz.push({ // ... and the hole they go up through
				name: side + "hole",
				boxGeometry: [oz.ropeCount * 4 + 14, 1, 12],
				position: [sx, sy + rope - 0.4, z],
				material: { color: 0x050505 }
			});
		});
		pz.push(CT.merge({ // the controller cabinet, on the floor (cab: [x, z] - its relays, a diode, a button)
			name: "cabinet",
			position: [cab[0], -b2 + ch / 2, cab[1]],
			parts: [{
				name: "case",
				boxGeometry: [60, ch, 24],
				material: { color: 0x5c6266, shininess: 30 }
			}, {
				name: "relays",
				position: [-6, 18, 12.3],
				parts: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(i => ({
					name: "relay" + i,
					sphereGeometry: 1.3,
					sphereSegs: 6,
					position: [(i % 4) * 9 - 13, -Math.floor(i / 4) * 9 + 18, 0],
					material: { color: 0x3a2a10, emissive: 0x000000 }
				}))
			}, {
				name: "plate", // (the label plate)
				boxGeometry: [26, 7, 0.5],
				position: [0, ch / 2 - 10, 12.2],
				material: { color: 0xc8c0a0 }
			}]
		}, shad));
		pz.push(CT.merge(oz.controls, {
			thing: "Panel",
			name: "controls",
			position: [cab[0] + 20, -b2 + ch / 2 - 8, cab[1] + 13],
			button: [{
				appliance: this.name, order: "toggle"
			}]
		}));
		pz.push({
			name: "diode",
			intensity: 0.2,
			color: 0xff0000,
			position: [cab[0] + 20, -b2 + ch / 2 + 2, cab[1] + 13],
			circuit: oz.circuit,
			diode: true, // (a glowing dot - see Bulb.diodeParts())
			subclass: zero.core.Appliance.Bulb
		});
	},
	// what its bounds (and so what bumps into it) are figured from: the machine - not its ropes,
	// which go on up to the ceiling (eg through a grate - a floor over it: see one.elevatorroom)
	getBounder: function() {
		const g = this.group, skip = ["car", "counter"].reduce((sk, side) => sk.concat(["ropes",
			"marks", "hole"].map(p => this[side + p] && this[side + p].group)), []).filter(o => o);
		if (!skip.length) return g;
		return { // (a stand-in for Box3.expandByObject(): the group, but those subtrees)
			updateMatrixWorld: force => g.updateMatrixWorld(force),
			traverse: function(cb) {
				(function walk(node) {
					if (skip.includes(node)) return;
					cb(node);
					node.children.forEach(walk);
				})(g);
			}
		};
	},
	ropeX: function() { // the ropes' x (on the sheave - across its face)
		const n = this.opts.ropeCount, xz = [];
		for (let i = 0; i < n; i++)
			xz.push((i - (n - 1) / 2) * 4);
		return xz;
	},
	init: function(opts) {
		this.opts = CT.merge(opts, {
			length: 190,
			width: 64,
			bed: 10,
			sheave: 30, // (its radius)
			ropeCount: 5,
			ropes: 0, // (their length - default: up to the ceiling)
			cabinet: [-60, -64], // (behind the motor - close: the machine bumps as one box)
			cabinetHeight: 110,
			floors: 4,
			trip: 3, // (seconds - an Elevator's ride)
			wait: [12, 40],
			ramp: 1.6, // (how fast it gets up to speed - and slows)
			sheaveRate: 2.2, // (radians a second, at speed)
			ratio: 8, // (the motor's turns to the sheave's)
			paint: { color: 0x3f5a4a, shininess: 25, specular: 0x222222 }, // (machinery green)
			steel: { color: 0x2a2c2e, shininess: 40 },
			rope: { color: 0x8a8478, shininess: 60, specular: 0x444444 },
			// its leak (see Leaker): oil - dark (see oil), and slow. (puddle: its size - see init())
			puddle: { halfSphere: 30 },
			oil: { color: 0x1c1408, shininess: 140, specular: 0x886644 },
			drip: {
				rate: 9000,
				size: 0.01
			},
			ambients: ["fan"],
			ambon: false,
			audroot: "zero.core.Appliance"
		}, this.opts);
		// its puddle: oil, whatever its size (CT.merge() is shallow - an environment's puddle (eg a
		// bigger one) would otherwise drop the oil's look for the default, water)
		this.opts.puddle = CT.merge(this.opts.puddle, { halfSphere: 30, material: this.opts.oil });
		this._speed = 0;
		this._floor = 0;
		this.onReady(() => {
			this._marks = {
				car: Object.values(this.carmarks.group.children),
				counter: Object.values(this.countermarks.group.children)
			};
			this.setMode();
			this.regTicker();
		});
	}
}, zero.core.Appliance.Leaker);
