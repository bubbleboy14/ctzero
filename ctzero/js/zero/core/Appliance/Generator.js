zero.core.Appliance.Generator = CT.Class({
	CLASSNAME: "zero.core.Appliance.Generator",
	// a backup generator: a diesel engine and its alternator on a steel skid (front faces local
	// +z; position is the skid's center, on the floor - y: floor + skid height / 2), its
	// radiator at the left end, an exhaust stack up off the engine (exhaust: its height). it's
	// not plugged in - it's what powers things when nothing else does: it watches a circuit
	// (watch - eg "building"), and when that goes dead (switched off, or its power cut - eg a
	// breaker: see zero.core.Panel), it starts up (delay ms later) and powers its own circuit
	// (supplies - eg "emergency": a top-level circuit of the room's, for its emergency lights).
	// once the watched circuit's back, it runs on a little (cooldown ms), then stops. its panel's
	// button runs it for a test (or stops a test). its diode: amber, standing by - green, running
	powered: false,
	do: function(order) {
		if (order != "toggle") return;
		this._test = !this._test;
		this.sound("button");
		this.check();
	},
	live: function() { // is the circuit it watches powered?
		const c = zero.core.Appliance.circuitry[this.opts.watch];
		return !c || !!(c.isOn && c.power);
	},
	// (every second - see init()) start up, or wind down, as needed
	check: function() {
		const oz = this.opts, need = this._test || !this.live();
		if (need) {
			clearTimeout(this._stopper);
			delete this._stopper;
			if (!this._running && !this._starter)
				this._starter = setTimeout(this.start, this._test ? 500 : oz.delay);
		} else {
			clearTimeout(this._starter);
			delete this._starter;
			if (this._running && !this._stopper)
				this._stopper = setTimeout(this.stop, oz.cooldown);
		}
	},
	supply: function(p) {
		zero.core.Appliance.circuit(this.opts.supplies).setPower(p);
	},
	start: function() {
		delete this._starter;
		if (this.removed) return;
		this._running = true;
		this.sound("click");
		this.ambience("dryer"); // (a motor's drone - close enough)
		this.supply(1);
		this.setMode();
	},
	stop: function() {
		delete this._stopper;
		if (this.removed) return;
		this._running = false;
		this.ambience(null);
		this.supply(0);
		this.setMode();
	},
	setMode: function() {
		const mat = this.diode && this.diode.material;
		if (!mat) return;
		const col = this._running ? 0x20ff20 : 0xffaa10;
		mat.color.setHex(col);
		mat.emissive && mat.emissive.setHex(col);
	},
	tick: function(dts) { // running: the engine shudders (and the stack with it)
		if (!this._running || !this.engine || !this.engine.isReady()) return;
		const oz = this.opts, j = () => (Math.random() - 0.5) * oz.shudder;
		this.adjust("position", "x", oz.engineX + j(), false, this.engine.group);
		this.adjust("position", "y", oz.engineY + j(), false, this.engine.group);
	},
	onremove: function() {
		clearInterval(this._checker);
		clearTimeout(this._starter);
		clearTimeout(this._stopper);
		this._running && this.supply(0);
		this.unregTicker();
		this.unambient();
	},
	preassemble: function() {
		const oz = this.opts, pz = oz.parts, roz = zero.core.current.room.opts,
			L = oz.length, W = oz.width, sh = oz.skid / 2, shad = {
				castShadow: roz.shadows,
				receiveShadow: roz.shadows
			}, eh = oz.engineHeight, vents = [];
		pz.push(CT.merge({ // the skid: a steel base, on the floor
			name: "skid",
			boxGeometry: [L, oz.skid, W],
			material: oz.steel
		}, shad));
		for (let i = 0; i < 7; i++) // (the radiator's grille: horizontal slats)
			vents.push({
				name: "slat" + i,
				boxGeometry: [1, 2.5, W - 12],
				position: [-4.6, -eh / 2 + 6 + i * (eh - 12) / 6, 0],
				material: { color: 0x0c0c0c }
			});
		pz.push({ // the engine (and all that sits on it - see tick()): its block, radiator, stack
			name: "engine",
			position: [oz.engineX, oz.engineY, 0],
			parts: [CT.merge({
				name: "block",
				boxGeometry: [L * 0.45, eh, W - 10],
				position: [-L * 0.05, 0, 0],
				material: oz.paint
			}, shad), {
				name: "cover", // (the valve cover, on top)
				boxGeometry: [L * 0.35, 6, W * 0.45],
				position: [-L * 0.05, eh / 2 + 3, 0],
				material: oz.steel
			}, CT.merge({
				name: "radiator",
				boxGeometry: [8, eh + 6, W - 6],
				position: [-L * 0.35 + 6, 3, 0], // (the skid's left end - the engine's at -0.15L)
				material: oz.paint
			}, shad), {
				name: "grille",
				position: [-L * 0.35 + 6, 3, 0],
				parts: vents
			}, {
				name: "stack", // (the exhaust: up off the block, a muffler on top)
				position: [L * 0.05, eh / 2, -W / 4],
				parts: [{
					name: "pipe",
					cylinderGeometry: [3, 3, oz.exhaust, 10],
					position: [0, oz.exhaust / 2, 0],
					material: oz.pipe
				}, {
					name: "muffler",
					cylinderGeometry: [7, 7, 24, 14],
					position: [0, oz.exhaust * 0.6, 0],
					material: oz.pipe
				}, {
					name: "cap",
					cylinderGeometry: [4, 3, 4, 10],
					position: [0, oz.exhaust + 2, 0],
					material: { color: 0x111111 }
				}]
			}]
		});
		pz.push(CT.merge({ // the alternator: a drum, lying along the skid (right end)
			name: "alternator",
			cylinderGeometry: [W * 0.32, W * 0.32, L * 0.32, 20],
			rotation: [0, 0, Math.PI / 2],
			position: [L * 0.3, sh + W * 0.32 + 2, 0],
			material: oz.paint
		}, shad));
		pz.push({ // its control box, on a post at the front right - its button: a test run
			name: "box",
			position: [L * 0.3, sh + W * 0.64 + 18, W / 2 - 6],
			parts: [{
				name: "case",
				boxGeometry: [24, 18, 10],
				material: oz.steel
			}, {
				name: "post",
				boxGeometry: [3, 18, 3],
				position: [0, -17, -2],
				material: oz.steel
			}]
		});
		pz.push(CT.merge(oz.controls, {
			thing: "Panel",
			name: "controls",
			position: [L * 0.3 - 5, sh + W * 0.64 + 18, W / 2 + 1],
			button: [{
				appliance: this.name, order: "toggle"
			}]
		}));
		pz.push({
			name: "diode",
			sphereGeometry: 1,
			position: [L * 0.3 + 6, sh + W * 0.64 + 21, W / 2 + 0.5],
			material: { color: 0xffaa10, emissive: 0xffaa10 }
		});
	},
	init: function(opts) {
		this.opts = CT.merge(opts, {
			watch: "building",
			supplies: "emergency",
			delay: 4000, // (ms - it takes a moment to start up)
			cooldown: 6000, // (ms - runs on a bit after the power's back)
			length: 130,
			width: 56,
			skid: 8,
			engineHeight: 46,
			exhaust: 70,
			shudder: 0.5,
			paint: { color: 0xd8a420, shininess: 30, specular: 0x333333 }, // (generator yellow)
			steel: { color: 0x2a2c2e, shininess: 40 },
			pipe: { color: 0x4a4540, shininess: 30 },
			ambients: ["dryer"],
			ambon: false,
			audroot: "zero.core.Appliance"
		}, this.opts);
		const oz = this.opts;
		oz.engineX = -oz.length * 0.15;
		oz.engineY = oz.skid / 2 + oz.engineHeight / 2;
		this.onReady(() => {
			this.supply(0); // (nothing on its circuit till it's running)
			this.setMode();
			this.regTicker();
			this.check();
			this._checker = setInterval(this.check, 1000);
		});
	}
}, zero.core.Appliance);
