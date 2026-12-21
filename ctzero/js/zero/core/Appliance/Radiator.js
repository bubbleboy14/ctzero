zero.core.Appliance.Radiator = CT.Class({
	CLASSNAME: "zero.core.Appliance.Radiator",
	powered: false,
	// a cast-iron radiator (a fixture): a row of column sections on little feet, against a wall. front faces local
	// +z, its length along x; NOTE: position is the BASE (floor level) - its back's opts.depth / 2 behind it. the
	// building's boiler heats it (its heat network: opts.heat - default "building" - see Appliance.heating()): it
	// warms up while the boiler runs (a faint warm cast - and it clanks, the pipes expanding), it's hot (now and
	// then its air vent hisses), and it cools off while it doesn't (a tick, a clank, now and then). its supply
	// valve (the wheel at its left end, down low - turn() turns it - see buttons(): shut, it goes cold whatever the boiler does -
	// kept for the session) - and its bleed valve, up at its right end: opts.airlocked - air in it: it bangs
	// away, and only gets lukewarm, till it's bled (a screwdriver - see bleed(), Item.bleed())
	// its valve - shut, or open (a turn and a half of its wheel) - and what you make of it
	turn: function(cb) {
		const key = this.stateKey(), vs = zero.core.Appliance.Radiator.valves,
			per = zero.core.current.person, h = zero.core.Appliance.heating(this.opts.heat);
		vs[key] = !this.valveOpen();
		this.sound("lever");
		this.valve.knob.slides({ rotation: { y: vs[key] ? 0 : -3 * Math.PI } }, cb, 1200);
		if (!per) return;
		if (!vs[key])
			per.sayone(["there - the valve's shut. it'll cool off", "valve's shut", "that's it off"]);
		else if (h.on)
			per.sayone(["valve's open - it should warm up", "there - the heat's coming"]);
		else
			per.sayone(["valve's open - but the pipes are cold. is the boiler on?",
				"it's open, but nothing's coming through - no heat"]);
	},
	// a hand on it: how hot is it?
	feel: function() {
		const per = zero.core.current.person, t = this.temp;
		if (!per) return;
		if (t < 0.12)
			per.sayone(["it's ice cold", "stone cold", "cold as a tomb"]);
		else if (this.airlocked() && this.valveOpen() && zero.core.Appliance.heating(this.opts.heat).on)
			per.sayone(["warm at the bottom - cold at the top. air in it?", "only lukewarm - and it's banging away"]);
		else if (t < 0.5)
			per.sayone(["it's lukewarm", "a little warm"]);
		else if (t < 0.85)
			per.sayone(["it's getting warm", "warm - and warming"]);
		else
			per.sayone(["ow - it's hot!", "toasty", "hot - nice"]);
	},
	// its own buttons (see vu.clix.register()): the valve (open or shut it), and a hand on it
	buttons: function() {
		const per = zero.core.current.person, label = () => this.valveOpen() ? "shut the valve" : "open the valve",
			vb = CT.dom.button(label(), () => per.touch(this, () => this.turn(() => CT.dom.setContent(vb, label()))));
		return [vb, CT.dom.button("feel it", () => per.touch(this, this.feel))];
	},
	valveOpen: function() {
		const vs = zero.core.Appliance.Radiator.valves, key = this.stateKey();
		return (key in vs) ? vs[key] : !this.opts.shut;
	},
	airlocked: function() {
		return !!this.opts.airlocked && !zero.core.Appliance.Radiator.bled[this.stateKey()];
	},
	// (a screwdriver at it - see Item.bleed()): air in it? out it hisses - then a spit of water. (true: it was air-locked)
	bleed: function() {
		if (!this.airlocked()) {
			this.sound("drip");
			return false;
		}
		zero.core.Appliance.Radiator.bled[this.stateKey()] = true;
		this.sound("whoff");
		setTimeout(() => this.sound("drip"), 1600);
		return true;
	},
	// how hot it should be (0 to 1): the boiler's pipes' - unless its valve's shut (cold), or it's air-locked (lukewarm)
	target: function() {
		const oz = this.opts;
		if (!this.valveOpen()) return 0;
		return zero.core.Appliance.heating(oz.heat).temp * (this.airlocked() ? oz.airTemp : 1);
	},
	setWarmth: function() { // (a faint warm cast, hot - see opts.glow)
		const oz = this.opts;
		if (Math.abs(this.temp - (this._shown || 0)) < 0.01) return;
		this._shown = this.temp;
		this.sectionMats.forEach(m => m.emissive && m.emissive.setRGB(
			oz.glow[0] * this.temp, oz.glow[1] * this.temp, oz.glow[2] * this.temp));
	},
	tick: function(dts) {
		if (!this.isReady()) return;
		const oz = this.opts, now = Date.now(), was = this.temp;
		if ((this._checked = (this._checked || 0) + dts) > 0.5) {
			this._checked = 0;
			this._target = this.target();
		}
		const t = this._target, rate = t > this.temp ? oz.warmRate : oz.coolRate;
		this.temp += Math.max(-rate * dts, Math.min(rate * dts, t - this.temp));
		this.setWarmth();
		// its noises: banging (air-locked, the heat on), clanking (warming - or, less, cooling), a hiss (hot)
		if (now < (this._next || 0)) return;
		const h = zero.core.Appliance.heating(oz.heat), open = this.valveOpen();
		if (open && h.on && this.airlocked()) {
			this.sound("lever");
			this._next = now + 1500 + Math.random() * 3500;
		} else if (this.temp > was + 1e-5 && this.temp < 0.9) {
			this.sound("lid");
			this._next = now + 4000 + Math.random() * 8000;
		} else if (this.temp >= 0.9 && open && h.on) {
			Math.random() < 0.5 && this.sound("whoff");
			this._next = now + 15000 + Math.random() * 25000;
		} else if (this.temp < was - 1e-5 && this.temp > 0.1) {
			this.sound("lid");
			this._next = now + 10000 + Math.random() * 20000;
		} else
			this._next = now + 2000;
	},
	onremove: function() {
		this.unregTicker();
		this.unambient();
	},
	preassemble: function() {
		const oz = this.opts, pz = oz.parts, roz = zero.core.current.room.opts, n = oz.sections, S = oz.pitch,
			H = oz.height, D = oz.depth, L = n * S, F = oz.feet, P2 = Math.PI / 2,
			shad = { castShadow: roz.shadows, receiveShadow: roz.shadows }, cols = oz.columns,
			mat = () => CT.merge({}, oz.paint); // (each section its own - see setWarmth())
		// the sections: each a few slim columns (front to back), joined top and bottom by fat hubs (along z), each
		// section's hubs against the next's
		for (let i = 0; i < n; i++) {
			const x = -L / 2 + S / 2 + i * S, sec = { name: "section" + i, position: [x, 0, 0], parts: [] };
			for (let c = 0; c < cols; c++)
				sec.parts.push(CT.merge({
					name: "column" + c,
					cylinderGeometry: [oz.colR, oz.colR, H - F - 2 * oz.hubR, 8],
					position: [0, F + H / 2 - F / 2, -D / 2 + oz.colR + 1 + c * (D - 2 * oz.colR - 2) / Math.max(1, cols - 1)],
					material: mat()
				}, shad));
			["hubbottom", "hubtop"].forEach((w, j) => sec.parts.push(CT.merge({
				name: w,
				cylinderGeometry: [S / 2, S / 2, D, 10],
				position: [0, j ? H - oz.hubR : F + oz.hubR, 0],
				rotation: [P2, 0, 0],
				scale: [1, 1, oz.hubR / (S / 2)],
				material: mat()
			}, shad)));
			pz.push(sec);
		}
		// its feet (one under each end section)
		[-1, 1].forEach((side, i) => pz.push({
			name: "foot" + i,
			boxGeometry: [S * 0.8, F, D * 0.7],
			position: [side * (L / 2 - S / 2), F / 2, 0],
			material: oz.paint
		}));
		// the supply: up out of the floor at its left end, into its bottom hub - the valve on it (body, and the knob:
		// see turn())
		const vx = -L / 2 - oz.valveOut;
		pz.push({
			name: "supply",
			cylinderGeometry: [1.6, 1.6, F + oz.hubR, 8],
			position: [vx, (F + oz.hubR) / 2, 0],
			material: oz.pipe
		}, {
			name: "inlet",
			cylinderGeometry: [1.6, 1.6, oz.valveOut, 8],
			position: [vx + oz.valveOut / 2, F + oz.hubR, 0],
			rotation: [0, 0, P2],
			material: oz.pipe
		}, {
			name: "valve",
			position: [vx, F + oz.hubR, 0],
			parts: [{
				name: "housing",
				sphereGeometry: 2.6,
				sphereSegs: 8,
				material: oz.brass
			}, {
				name: "knob", // (its stem, up - and a wheel on it: a rim, a hub, spokes - it turns: see turn())
				position: [0, 4, 0],
				parts: [{
					name: "stem",
					cylinderGeometry: [0.7, 0.7, 4, 6],
					material: oz.brass
				}, {
					name: "rim",
					torusGeometry: [3.6, 0.6, 6, 16],
					position: [0, 2.4, 0],
					rotation: [P2, 0, 0],
					material: oz.knob
				}, {
					name: "hub",
					cylinderGeometry: [1, 1, 1.4, 8],
					position: [0, 2.4, 0],
					material: oz.knob
				}].concat([0, 1, 2].map(i => ({
					name: "spoke" + i,
					boxGeometry: [7.2, 0.6, 0.8],
					position: [0, 2.4, 0],
					rotation: [0, i * Math.PI / 3, 0],
					material: oz.knob
				})))
			}]
		});
		// the bleed valve, up at its right end - a little brass nub, its slot facing out
		pz.push({
			name: "bleeder",
			position: [L / 2 + 0.5, H - oz.hubR, D / 4],
			parts: [{
				name: "nub",
				cylinderGeometry: [0.9, 0.9, 2.6, 6],
				position: [1.3, 0, 0],
				rotation: [0, 0, P2],
				material: oz.brass
			}, {
				name: "slot",
				boxGeometry: [0.4, 1.4, 0.3],
				position: [2.7, 0, 0],
				material: { color: 0x2a2418 }
			}]
		});
	},
	init: function(opts) {
		this.opts = CT.merge(opts, {
			sections: 12,
			pitch: 6.5, // (a section's width - x)
			height: 64, // (floor to its top)
			depth: 18, // (front to back)
			columns: 3, // (a section's)
			colR: 2.1,
			hubR: 4, // (its top and bottom hubs' half height)
			feet: 7, // (their height - it's that far off the floor)
			valveOut: 7, // (the supply, out past its left end)
			airTemp: 0.35, // (air-locked: as warm as it gets)
			warmRate: 1 / 25, // (its own: toward what the pipes give it - see target())
			coolRate: 1 / 60,
			glow: [0.045, 0.012, 0], // (hot: a faint warm cast - emissive)
			paint: { color: 0xb4b2aa, shininess: 45, specular: 0x444444, emissive: 0x000000 }, // (old silver paint)
			pipe: { color: 0x6a6258, shininess: 40 },
			brass: { color: 0xb08a3a, shininess: 80, specular: 0x886633 },
			knob: { color: 0x2a2622, shininess: 30 },
			audroot: "zero.core.Appliance"
		}, this.opts);
		this.onReady(() => {
			const oz = this.opts;
			this.sectionMats = [];
			for (let i = 0; i < oz.sections; i++)
				this["section" + i].parts.forEach(p => p.material && this.sectionMats.push(p.material));
			this.temp = this._target = this.target(); // (as warm as it's been - see Appliance.heating())
			this.valveOpen() || this.valve.knob.adjust("rotation", "y", -3 * Math.PI);
			this.setWarmth();
			this.regTicker();
		});
		this.temp = 0;
	}
}, zero.core.Appliance);

zero.core.Appliance.Radiator.valves = {}; // turned this session (see turn()) - stateKey() -> open
zero.core.Appliance.Radiator.bled = {}; // bled this session (see bleed()) - stateKey() -> true
