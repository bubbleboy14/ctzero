zero.core.Appliance.Ejector = CT.Class({
	CLASSNAME: "zero.core.Appliance.Ejector",
	// a sewage ejector: the sump's dirty sibling. front faces local +z; NOTE: position is the BASE (floor
	// level), not the center - so set y to the floor's y. the building's drains (below the sewer line)
	// come down out of the ceiling (the inlet) into a sealed basin - a squat tank on the floor, its steel
	// lid bolted down - and its pump (the motor, up on the lid) pushes it all back up and out: up the
	// discharge (a check valve, a gate valve) into the ceiling. its level is its sewer's (opts.sewer -
	// default "building": see Appliance.sewer() - every flush and drain in the building, in any zone,
	// raises it): while it's here, it's what plays the sewer out (see tick()). the pump comes on at
	// onLevel, off at offLevel (the sewer's); no power (off, tripped, shorted - see Appliance.short():
	// fix it with a screwdriver) and the basin fills - its high-water alarm's beacon flashes red, and
	// chimes - and once it's full, the building's backed up: toilets overflow, sinks won't drain, floor
	// drains bubble up (see Leaker.drainage(), FloorDrain). its panel's button (on the alarm box) is a test
	// run; its inspection hatch (open()) lifts - have a look (and a whiff)
	setPower: function(p) {
		this.power = p;
		const s = this.sewer;
		if (s) {
			s.pumping = !!p;
			p || this.stopped(this._running);
		}
		this.setMode();
	},
	do: function(order) {
		if (!this.power) return this.log("do(", order, ") aborted - no power!");
		if (order == "toggle") { // (a test run: it pumps - a few seconds, at least)
			this._test = this.opts.testRun;
			this.sewer.running || this.started();
			this.sewer.running = true;
		}
	},
	open: function(cb) { // (the inspection hatch - up, or back down)
		this._hatchUp = !this._hatchUp;
		this.sound("lid");
		this.lid.hatch.slides({
			rotation: { x: this._hatchUp ? -1.9 : 0 }
		}, cb, 900);
		this._hatchUp && this.whiff();
	},
	whiff: function() { // (what comes out of it, opened - see Leaker.spill()'s)
		const r = zero.core.current.room;
		if (this.stank || !r) return;
		const p = this.position(), oz = this.opts;
		this.stank = r.addObject({
			thing: "Particles",
			preset: "stink",
			name: this.name + "_stink",
			kind: "stink",
			secondary: true,
			position: [p.x, p.y + oz.height + 14, p.z]
		});
	},
	started: function() {
		this.sound("click"); // (the float switch)
		this.sound("flush"); // (the first gulp, up the discharge)
		this.ambience("fan"); // (the motor)
		this._running = true;
		this.setMode();
	},
	stopped: function(loud) {
		if (loud) {
			this.sound("click");
			this.sound("lid"); // (the check valve, slamming shut)
		}
		this.ambience(null);
		this._running = false;
		this.setMode();
	},
	setMode: function() {
		if (!this.isReady() || !this.sewer) return;
		this.diode.setColor(this.power ? (this.alarming() ? 0xffaa00 : 0x00ff00) : 0x000000);
	},
	alarming: function() {
		return this.sewer.level >= this.opts.alarmLevel;
	},
	tick: function(dts) {
		if (!this.isReady() || !this.sewer) return;
		const oz = this.opts, s = this.sewer, zca = zero.core.Appliance;
		s.at = Date.now();
		s.pumping = !!this.power;
		const change = zca.sewerStep(s, dts);
		if (this._test > 0) { // (a test run: it keeps going, a while, whatever the level)
			this._test = Math.max(0, this._test - dts);
			if (this.power && !s.running) {
				s.running = true;
				s.level = Math.max(0, s.level - s.pumpRate * dts);
			}
		}
		if (change == "start" || (s.running && !this._running))
			this.started();
		else if (change == "stop" || (!s.running && this._running))
			this.stopped(true);
		// what's in it (through the hatch), the motor's hum, and the alarm: its beacon flashing, a chime
		this.sewage.group.position.y = oz.floor + (oz.height - oz.floor - 4) * s.level;
		this._running && this.adjust("rotation", "y", (Math.random() - 0.5) * 0.04, false, this.motor.fins.group);
		const alarm = this.alarming();
		if (alarm != this._wasAlarming) {
			this._wasAlarming = alarm;
			this.setMode();
		}
		this._flash = alarm ? (this._flash || 0) + dts : 0;
		this.alarm.beacon.material.emissive.setHex((alarm && (this._flash % 1) < 0.5) ? 0xff1010 : 0x000000);
		if (alarm && Date.now() > (this._chimed || 0)) {
			this.sound("ding");
			this._chimed = Date.now() + oz.chimeEvery * 1000;
		}
	},
	onremove: function() {
		if (this.sewer) {
			this.sewer.watched = false; // (on its own now - see Appliance.sewer())
			this.sewer.at = Date.now();
		}
		this.unregTicker();
		this.unambient();
		this.unplug();
	},
	preassemble: function() {
		const oz = this.opts, pz = oz.parts, roz = zero.core.current.room.opts, R = oz.radius, H = oz.height,
			P2 = Math.PI / 2, shad = { castShadow: roz.shadows, receiveShadow: roz.shadows },
			back = -(R + oz.pipeOff), top = oz.ceiling,
			pipe = (name, len, pos, rot, r, mat) => ({
				name: name,
				cylinderGeometry: [r || 2.4, r || 2.4, len, 10],
				position: pos,
				rotation: rot || [0, 0, 0],
				material: mat || oz.pipe
			});
		// the basin: a squat tank (open-ended - its lid's its top - double-sided: you can see in through the hatch),
		// a darker band round its foot, and what's in it (see tick())
		pz.push(CT.merge({
			name: "basin",
			cylinderGeometry: [R, R + 1, H, 28, 1, true],
			position: [0, H / 2, 0],
			material: CT.merge({ side: THREE.DoubleSide }, oz.tank)
		}, shad));
		pz.push({
			name: "band",
			cylinderGeometry: [R + 1.4, R + 1.6, 6, 28, 1, true],
			position: [0, 3, 0],
			material: oz.trim
		});
		pz.push({
			name: "inside", // (its floor - dark)
			cylinderGeometry: [R - 0.3, R - 0.3, 0.4, 28],
			position: [0, oz.floor - 0.3, 0],
			material: { color: 0x0e0c08, shininess: 0 }
		});
		pz.push({ // (see tick())
			name: "sewage",
			cylinderGeometry: [R - 0.4, R - 0.4, 0.6, 28],
			position: [0, oz.floor, 0],
			material: oz.sewageLook
		});
		// the lid: a steel disk, bolted round its rim - the hatch (hinged at its back edge: see open()), out
		// front of the motor
		pz.push({
			name: "lid",
			position: [0, H, 0],
			parts: [CT.merge({
				name: "plate",
				cylinderGeometry: [R + 2.5, R + 2.5, 1.6, 28],
				material: oz.steel
			}, shad)].concat([...Array(12).keys()].map(i => ({
				name: "bolt" + i,
				cylinderGeometry: [0.9, 0.9, 2.4, 6],
				position: [(R + 1) * Math.sin(i * Math.PI / 6), 0.6, (R + 1) * Math.cos(i * Math.PI / 6)],
				material: oz.bolts
			}))).concat([{
				name: "hole", // (dark: what's under the hatch)
				boxGeometry: [oz.hatch, 1.8, oz.hatch],
				position: [0, 0.1, R - oz.hatch / 2 - 4],
				material: { color: 0x0a0806 }
			}, {
				name: "hatch", // (its hinge: the hole's back edge)
				position: [0, 1.4, R - oz.hatch - 4],
				parts: [{
					name: "door",
					boxGeometry: [oz.hatch + 2, 1.2, oz.hatch + 2],
					position: [0, 0, oz.hatch / 2],
					material: oz.steel
				}, {
					name: "handle",
					torusGeometry: [2.2, 0.5, 6, 12, Math.PI],
					position: [0, 0.6, oz.hatch - 2],
					rotation: [0, 0, 0],
					material: oz.bolts
				}]
			}])
		});
		// the pump's motor, up on the lid (back of center), and its cord
		pz.push({
			name: "motor",
			position: [0, H + 10, -6],
			parts: [CT.merge({
				name: "housing",
				cylinderGeometry: [8, 9, 18, 16],
				material: oz.paint
			}, shad), {
				name: "cap",
				cylinderGeometry: [6, 8, 3, 16],
				position: [0, 10.5, 0],
				material: oz.paint
			}, {
				name: "fins", // (cooling ribs - they buzz, running: see tick())
				parts: [...Array(12).keys()].map(i => ({
					name: "fin" + i,
					boxGeometry: [1.2, 14, 1.2],
					position: [9 * Math.sin(i * Math.PI / 6), 0, 9 * Math.cos(i * Math.PI / 6)],
					material: oz.trim
				}))
			}, {
				name: "cord", // (its plug's in the wall - see opts.circuit)
				cylinderGeometry: [0.6, 0.6, 24, 6],
				position: [-10, -4, -6],
				rotation: [0.5, 0, 0.5],
				material: { color: 0x111111 }
			}]
		});
		// the inlet (the building's drains, down out of the ceiling, into the lid - west of the motor), the vent
		// (thin - up, from the lid's east side), and the discharge (back from the motor, up the wall: its check
		// valve, its gate valve - a red handle - and on into the ceiling)
		pz.push(pipe("inlet", top - H, [-R + 9, (top + H) / 2, -4], null, 3.4, oz.pvc));
		pz.push(pipe("inletcollar", 4, [-R + 9, H + 2, -4], null, 4.4, oz.pvc));
		pz.push(pipe("vent", top - H, [R - 7, (top + H) / 2, -8], null, 1.6, oz.pvc));
		pz.push(pipe("discharge", -back - 6, [0, H + 14, (back - 6) / 2], [P2, 0, 0]));
		pz.push(pipe("riser", top - H - 14, [0, (top + H + 14) / 2, back]));
		pz.push(pipe("checkvalve", 10, [0, H + 34, back], null, 3.6));
		pz.push(pipe("gatevalve", 8, [0, H + 56, back], null, 3.4));
		pz.push(pipe("valvestem", 7, [0, H + 56, back + 6], [P2, 0, 0], 0.6, oz.bolts));
		pz.push({
			name: "valvewheel",
			torusGeometry: [3.4, 0.6, 6, 16],
			position: [0, H + 56, back + 9.5],
			material: { color: 0xa01810, shininess: 40 }
		});
		pz.push({
			name: "elbow",
			sphereGeometry: 3,
			sphereSegs: 8,
			position: [0, H + 14, back],
			material: oz.pipe
		});
		// the alarm box, on the riser (out front of it, at eye level): a red beacon on top (it flashes - see tick()),
		// the panel's button (a test run), and the power diode
		pz.push({
			name: "alarm",
			position: [9, oz.alarmAt, back + 4],
			parts: [{
				name: "box",
				boxGeometry: [10, 12, 5],
				material: { color: 0xd8d4c8, shininess: 20 }
			}, {
				name: "beacon",
				halfSphere: 2.6,
				sphereSegs: 12,
				position: [0, 6, 0],
				material: { color: 0xc01010, shininess: 80, transparent: true, opacity: 0.85, emissive: 0x000000 }
			}, {
				name: "label", // (HIGH WATER - more or less)
				boxGeometry: [7, 1.4, 0.3],
				position: [0, 3, 2.6],
				material: { color: 0x9a1a10 }
			}]
		});
		pz.push(CT.merge(oz.controls, { // (top level: see Room._togglable)
			thing: "Panel",
			name: "controls",
			position: [9, oz.alarmAt - 3, back + 7],
			baseColor: 0x222222,
			button: [{
				appliance: this.name, order: "toggle"
			}]
		}));
		pz.push({
			name: "diode",
			intensity: 0.2,
			color: 0x000000,
			position: [13, oz.alarmAt + 3, back + 7],
			circuit: oz.circuit,
			diode: true, // (a glowing dot, not a light - see Bulb.diodeParts())
			subclass: zero.core.Appliance.Bulb
		});
	},
	init: function(opts) {
		this.opts = CT.merge(opts, {
			radius: 30, // (the basin's)
			height: 56, // (its lid's)
			floor: 4, // (inside - its bottom)
			hatch: 14, // (the inspection hatch - square)
			pipeOff: 10, // (the riser, behind the basin)
			ceiling: 210, // (the pipes' tops: over its base)
			alarmAt: 120, // (the alarm box)
			alarmLevel: 0.85, // (of the sewer's level - see Appliance.sewer())
			chimeEvery: 3, // (seconds)
			testRun: 4, // (seconds - at least - see do())
			tank: { color: 0x4c5a50, shininess: 30, specular: 0x222222 }, // (fiberglass, dull green)
			sewageLook: { color: 0x4a3e24, shininess: 90, specular: 0x554433 },
			steel: { color: 0x6e7072, shininess: 50, specular: 0x444444 },
			paint: { color: 0x3a5872, shininess: 35, specular: 0x333333 }, // (faded blue - like the sump's)
			trim: { color: 0x1c1c1c, shininess: 30 },
			pipe: { color: 0x2e2e2c, shininess: 40, specular: 0x333333 }, // (black iron)
			pvc: { color: 0xd8d6cc, shininess: 40 }, // (the drains and the vent)
			bolts: { color: 0x5a544e, shininess: 40 },
			ambients: ["fan"],
			ambon: false,
			audroot: "zero.core.Appliance"
		}, this.opts);
		this._test = 0;
		this.onReady(() => {
			this.sewer = zero.core.Appliance.sewer(this.opts.sewer); // (caught up - and now it's this one's to run)
			this.sewer.watched = true;
			this.sewer.pumping = !!this.power;
			this.sewer.running && this.started();
			this.setMode();
			this.regTicker();
		});
	}
}, zero.core.Appliance);
