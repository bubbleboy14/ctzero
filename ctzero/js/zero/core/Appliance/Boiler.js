zero.core.Appliance.Boiler = CT.Class({
	CLASSNAME: "zero.core.Appliance.Boiler",
	// a building's boiler: a tall riveted iron tank (front faces local +z; position is its center,
	// so set y to floor + height / 2), a firebox at the bottom front - its window glows (and
	// flickers) while it's firing, lighting the floor in front of it - a pressure gauge up top,
	// a flue up to the ceiling (flue: its length), pipes out the back to the wall (pipeLength), a
	// relief valve (a red wheel) on its right side - and it leaks a little (see Leaker). its panel's
	// button turns it on (powered): then it cycles like a thermostat's running it - burn seconds
	// firing, rest seconds resting - the gauge's needle climbing while it fires, sagging while it
	// rests (and dropping to nothing when it's off). on: it starts out on (once it has power)
	setPower: function(p) { // (stays on through a power cut - it fires back up once it's back)
		this.power = p;
		this.cycle();
	},
	do: function(order) {
		if (!this.power) return this.log("do(", order, ") aborted - no power!");
		if (order == "toggle") {
			this._on = !this._on;
			zero.core.Appliance.heating(this.opts.heat).switched = this._on; // (for the session)
			this.sound("click");
			this.cycle();
		}
	},
	// firing on and off, while it's on (see burn, rest) - and the building's heat with it (see
	// Appliance.heating(): radiators, in any zone)
	cycle: function() {
		const oz = this.opts;
		clearTimeout(this._cycler);
		this._leaving || (zero.core.Appliance.heating(oz.heat).on = !!(this.power && this._on)); // (unplugged, leaving
		// the zone - see onremove(): it carries on as it was)
		if (!(this.power && this._on))
			return this.fire(false);
		this.fire(true);
		this._cycler = setTimeout(() => {
			this.fire(false);
			this._cycler = setTimeout(this.cycle, oz.rest * 1000);
		}, oz.burn * 1000);
	},
	fire: function(firing) {
		if (!!firing == !!this._firing) return this.setMode();
		this._firing = !!firing;
		firing && this.sound("click"); // (the igniter)
		this.ambience(firing ? "whon" : null);
		this.setMode();
	},
	setMode: function() {
		if (!this.isReady()) return;
		const oz = this.opts, light = this.light, on = this.power && this._on;
		this.diode.setColor(this.power ? (on ? 0x00ff00 : 0xff0000) : 0x000000);
		this.glow(this._firing ? 1 : 0);
		if (light.isReady()) {
			light.setIntensity(this._firing ? oz.fireIntensity : 0);
			light.setActive(!!this._firing); // (see Light.setActive())
		}
	},
	glow: function(amount) { // the firebox window: dark - or lit (amount: 0 to ~1)
		const mat = this.firebox && this.firebox.window && this.firebox.window.material;
		if (!mat || !mat.emissive) return;
		mat.emissive.setHex(this.opts.fireColor);
		mat.emissiveIntensity = amount;
	},
	tick: function(dts) {
		if (!this.isReady()) return;
		const oz = this.opts, on = this.power && this._on,
			target = !on ? 0 : (this._firing ? 1 : oz.restPressure),
			rate = this._firing ? 0.12 : 0.05; // (builds slowly, bleeds off slower)
		this.pressure += (target - this.pressure) * Math.min(1, dts * rate);
		// the needle: from 7 o'clock (none) round to 5 o'clock (full)
		this.adjust("rotation", "z", oz.needleSweep * (0.5 - this.pressure), false, this.gauge.needle.group);
		if (this._firing) { // (the window's flicker - and the light's, a little)
			const f = 0.75 + Math.random() * 0.25;
			this.glow(f);
			this.light.isReady() && this.light.setIntensity(oz.fireIntensity * f);
		}
	},
	onremove: function() {
		this._leaving = true;
		clearTimeout(this._cycler);
		clearTimeout(this.dripper); // (see Leaker)
		this.unregTicker();
		this.unambient();
		this.unplug();
	},
	rivets: function(y, r, j) { // a ring of rivets (around a seam band at y)
		const oz = this.opts, n = oz.rivets, pz = [];
		for (let i = 0; i < n; i++) {
			const a = i * 2 * Math.PI / n;
			pz.push({
				name: "rivet" + i,
				sphereGeometry: 1.3,
				sphereSegs: 6,
				material: oz.trim,
				position: [Math.sin(a) * r, 0, Math.cos(a) * r]
			});
		}
		return { name: "rivets" + j, position: [0, y, 0], parts: pz };
	},
	preassemble: function() {
		const oz = this.opts, pz = oz.parts, roz = zero.core.current.room.opts,
			R = oz.radius, H = oz.height, H2 = H / 2, shad = {
				castShadow: roz.shadows,
				receiveShadow: roz.shadows
			}, fy = -H2 + 26, gy = H2 - 24;
		pz.push(CT.merge(oz.shell, {
			name: "shell",
			cylinderGeometry: [R, R, H, 24]
		}, shad));
		pz.push(CT.merge(oz.shell, { // a domed top
			name: "dome",
			halfSphere: R,
			sphereSegs: 24,
			scale: [1, 0.45, 1],
			position: [0, H2, 0]
		}, shad));
		[-H2 + 8, 0, H2 - 6].forEach((y, i) => { // seam bands, riveted
			pz.push({
				name: "band" + i,
				cylinderGeometry: [R + 1.2, R + 1.2, 5, 24],
				position: [0, y, 0],
				material: oz.trim
			});
			pz.push(this.rivets(y, R + 1.8, i));
		});
		pz.push({ // the flue, up from the dome to the ceiling
			name: "flue",
			cylinderGeometry: [8, 8, oz.flue, 12],
			position: [0, H2 + oz.flue / 2, -R / 3],
			material: oz.pipe
		});
		[-1, 1].forEach((side, i) => pz.push({ // supply and return, out the back to the wall
			name: "pipe" + i,
			cylinderGeometry: [4, 4, R + oz.pipeLength, 10],
			rotation: [Math.PI / 2, 0, 0],
			position: [side * R / 2.5, side * 20, -(R + oz.pipeLength) / 2],
			material: oz.pipe
		}));
		pz.push({ // the relief valve: a stub out the right side, with a red wheel on it
			name: "valve",
			position: [R + 6, H2 - 40, 0],
			parts: [{
				name: "stub",
				cylinderGeometry: [3, 3, 14, 10],
				rotation: [0, 0, Math.PI / 2],
				material: oz.pipe
			}, {
				name: "wheel",
				torusGeometry: [6, 1, 6, 16],
				rotation: [0, Math.PI / 2, 0],
				position: [7, 0, 0],
				material: { color: 0xa01810, shininess: 40 }
			}]
		});
		pz.push({ // the firebox, out front at the bottom - its window (see glow())
			name: "firebox",
			position: [0, fy, R - 4],
			parts: [{
				name: "door",
				boxGeometry: [44, 32, 14],
				material: oz.trim
			}, {
				name: "window",
				boxGeometry: [26, 11, 1],
				position: [0, 2, 7.2],
				material: { color: 0x150802, shininess: 80, emissive: 0x000000 }
			}, {
				name: "handle",
				boxGeometry: [10, 2, 3],
				position: [0, -9, 8.5],
				material: oz.pipe
			}]
		});
		pz.push({ // the fire's light, out in front of the window (no shadows - see Light)
			name: "light",
			thing: "Light",
			kind: "lighting",
			variety: "point",
			color: oz.fireColor,
			intensity: 0,
			distance: oz.fireDistance,
			decay: 2,
			shadows: false,
			active: false,
			position: [0, fy, R + 24]
		});
		pz.push({ // the pressure gauge, up top: a dial (facing out) and its needle (see tick())
			name: "gauge",
			position: [0, gy, R + 1],
			parts: [{
				name: "rim",
				cylinderGeometry: [7.5, 7.5, 2, 20],
				rotation: [Math.PI / 2, 0, 0],
				material: oz.pipe
			}, {
				name: "face",
				cylinderGeometry: [6.5, 6.5, 2.2, 20],
				rotation: [Math.PI / 2, 0, 0],
				material: { color: 0xf2ecd8 }
			}, {
				name: "needle",
				position: [0, 0, 1.4],
				rotation: [0, 0, oz.needleSweep / 2],
				parts: [{
					name: "hand",
					boxGeometry: [0.7, 5.5, 0.4],
					position: [0, 2.5, 0],
					material: { color: 0xb01010 }
				}]
			}]
		});
		pz.push(CT.merge(oz.controls, {
			thing: "Panel",
			name: "controls",
			position: [16, fy + 26, R + 2],
			button: [{
				appliance: this.name, order: "toggle"
			}]
		}));
		pz.push({
			name: "diode",
			intensity: 0.2,
			color: 0xff0000,
			position: [16, fy + 32, R + 3],
			circuit: oz.circuit,
			diode: true, // (a glowing dot, not a light - see Bulb.diodeParts())
			subclass: zero.core.Appliance.Bulb
		});
	},
	init: function(opts) {
		this.opts = CT.merge(opts, {
			radius: 45,
			height: 150,
			flue: 100, // (from the top of the tank: up to the ceiling)
			pipeLength: 30, // (from the back of the tank: back to the wall)
			rivets: 20, // (a seam band's)
			burn: 20, // (seconds firing - then resting - see cycle())
			rest: 12,
			restPressure: 0.6,
			needleSweep: 4.4, // (radians - the gauge's full scale: 7 o'clock to 5 o'clock)
			fireColor: 0xff6a1c,
			fireIntensity: 0.9,
			fireDistance: 160,
			shell: { material: { color: 0x34463a, shininess: 20, specular: 0x222222 } }, // (old green paint)
			trim: { color: 0x1c1c1c, shininess: 30 }, // (black iron)
			pipe: { color: 0x5a5148, shininess: 40, specular: 0x333333 },
			ambients: ["whon"],
			ambon: false,
			audroot: "zero.core.Appliance"
		}, this.opts);
		this.pressure = 0;
		const h = zero.core.Appliance.heating(this.opts.heat); // (switched off earlier? it still is)
		this._on = ("switched" in h) ? h.switched : !!this.opts.on;
		this.onReady(() => {
			this.setMode();
			this.regTicker();
		});
	}
}, zero.core.Appliance.Leaker);
