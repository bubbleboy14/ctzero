zero.core.Appliance.Oven = CT.Class({
	CLASSNAME: "zero.core.Appliance.Oven",
	// a range: an oven below, a cooktop with four burners on top. front faces local +z;
	// position is the cabinet's center, so set y to floor + height / 2 - the cooktop sits on
	// top of that (topThickness - eg 5 for a counter-height 85 with an 80 body). fuel:
	// "gas" (default - a lit burner is a ring of flickering blue flames) or "electric" (coils
	// that glow red). front panel: "burners" (all four, on/off) and "bake" buttons. the oven
	// door hinges at its bottom and drops open (auto-closes, like the others); its window
	// glows while baking, and the interior light's on while baking or open (if powered).
	// topBack/topOverhang: extra cooktop depth behind/in front (eg to line up with a
	// counter's top - see studio)
	setPower: function(p) {
		this.power = p;
		if (!p)
			this._burners = this._baking = false;
		this.setMode();
	},
	do: function(order) {
		if (!this.power) return this.log("do(", order, ") aborted - no power!");
		if (order == "burners" || order == "toggle")
			this._burners = !this._burners;
		else if (order == "bake")
			this._baking = !this._baking;
		this.sound("click");
		this.setMode();
	},
	setMode: function() {
		if (!this.isReady()) return;
		const oz = this.opts, on = this.power && this._burners, baking = this.power && this._baking,
			lit = this.power && (this._baking || this._open), gas = oz.fuel == "gas";
		this.burners().forEach(b => gas ? b.flames.forEach(f => f[on ? "show" : "hide"]())
			: b.coils.forEach(c => this.glow(c, on ? oz.coilGlow : oz.coilColor, on)));
		if (gas && on != !!this._flickering) {
			this._flickering = on;
			on ? this.regTicker() : this.unregTicker();
		}
		this.glow(this.door.window, baking ? oz.bakeGlow : oz.windowColor, baking);
		this.light.setIntensity(lit ? oz.lightIntensity : 0);
		this.light.setActive(!!lit); // (dark isn't enough: a point light casts shadows even at 0 - see Light.setActive())
	},
	glow: function(part, color, lit) { // color, and (lit) the same glowing - not just lit by the room
		const mat = part.material;
		if (!mat) return;
		mat.color.setHex(color);
		mat.emissive && mat.emissive.setHex(lit ? color : 0x000000);
	},
	burners: function() {
		return [0, 1, 2, 3].map(i => {
			const b = this["burner" + i];
			b.flames = b.flames || Object.keys(b.flame || {}).map(n => b[n]);
			b.coils = b.coils || Object.keys(b.coil || {}).map(n => b[n]);
			return b;
		});
	},
	tick: function() { // (gas, burning) flickering flames
		let b, f;
		for (b of this.burners())
			for (f of b.flames)
				f.placer.scale.y = 0.75 + Math.random() * 0.5;
	},
	open: function(cb) {
		// backslide() calls onboth once when open and again when closed (it auto-closes).
		// (no simpleBound(): the dropped door's bounds would trap you - see Fridge)
		let ends = 0;
		const oz = this.opts, onboth = () => {
			if (++ends == 2) {
				this._open = false;
				this.setMode();
			}
		};
		this._open = true;
		this.setMode();
		this.sound("swing");
		this.door.backslide({ // around its bottom edge: down and out, flat
			position: { y: this._hingeY + oz.doorThickness / 2, z: this._doorZ + this._doorH / 2 },
			rotation: { x: Math.PI / 2 }
		}, onboth, cb);
	},
	onremove: function() {
		this._flickering && this.unregTicker();
		this.unplug();
	},
	burnerParts: function(i) {
		const oz = this.opts, r = oz.burnerRadius, gas = oz.fuel == "gas", parts = [];
		if (gas) {
			parts.push({ // grate ring, cap
				name: "grate",
				kind: "grate",
				torusGeometry: [r, 0.6, 6, 16],
				rotation: [Math.PI / 2, 0, 0],
				position: [0, 1, 0],
				material: { color: 0x111111, shininess: 30 }
			}, {
				name: "cap",
				kind: "cap",
				cylinderGeometry: [r * 0.35, r * 0.4, 1.2, 16],
				position: [0, 0.6, 0],
				material: { color: 0x222222, shininess: 60 }
			});
			for (let j = 0; j < oz.flameCount; j++) {
				const a = 2 * Math.PI * j / oz.flameCount, fr = r * 0.42;
				parts.push({
					name: "flame" + j,
					kind: "flame",
					coneGeometry: 0.5,
					geomult: 3,
					position: [fr * Math.cos(a), 1.9, fr * Math.sin(a)],
					rotation: [Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5], // leaning out
					invisible: true,
					material: { color: oz.flameColor, emissive: oz.flameColor, transparent: true, opacity: 0.75 }
				});
			}
		} else {
			[1, 0.6, 0.25].forEach((k, j) => parts.push({ // concentric rings - a coil, near enough
				name: "coil" + j,
				kind: "coil",
				torusGeometry: [r * k, 0.7, 6, 20],
				rotation: [Math.PI / 2, 0, 0],
				position: [0, 0.7, 0],
				material: { color: oz.coilColor, shininess: 20 }
			}));
		}
		return {
			name: "burner" + i,
			kind: "burner",
			position: [(i % 2 ? 1 : -1) * oz.width / 4, this._topY, (i < 2 ? 1 : -1) * oz.depth / 5],
			parts: parts
		};
	},
	preassemble: function() {
		const oz = this.opts, pz = oz.parts, roz = zero.core.current.room.opts;
		// (fallbacks here, not init() defaults - those would beat a variety template's)
		for (const k in zero.core.Appliance.Oven.dims)
			(k in oz) || (oz[k] = zero.core.Appliance.Oven.dims[k]);
		const w = oz.width, h = oz.height, d = oz.depth, dt = oz.doorThickness, hh = h / 2,
			front = d / 2 - dt, stripH = 12, dh = h - stripH - 8, tt = oz.topThickness,
			shad = { castShadow: roz.shadows, receiveShadow: roz.shadows };
		this._doorZ = front + dt / 2;
		this._doorH = dh;
		this._hingeY = -hh + 4; // (a kick plate below)
		this._topY = hh + tt;
		pz.push(CT.merge(oz.cabinet, {
			name: "cabinet",
			boxGeometry: [w, h, d - dt],
			position: [0, 0, -dt / 2]
		}, shad));
		pz.push(CT.merge(oz.cooktop, { // (dark glass - or enamel, under gas grates)
			name: "cooktop",
			boxGeometry: [w, tt, d + oz.topBack + oz.topOverhang],
			position: [0, hh + tt / 2, (oz.topOverhang - oz.topBack) / 2],
			material: { color: 0x0c0c0c, shininess: 90 }
		}, shad));
		[0, 1, 2, 3].forEach(i => pz.push(this.burnerParts(i)));
		pz.push({ // the cavity - hidden behind the closed door
			name: "interior",
			planeGeometry: [w - 12, dh - 6],
			position: [0, this._hingeY + dh / 2, front + 0.1],
			material: { color: 0x2a2a2a, shininess: 10 }
		});
		pz.push({
			name: "light",
			thing: "Light",
			kind: "lighting",
			variety: "point",
			color: 0xfff2c8,
			intensity: 0,
			active: false, // (till it's lit - see setMode())
			position: [0, this._hingeY + dh * 0.7, front - 6]
		});
		pz.push(CT.merge(oz.door, {
			name: "door",
			boxGeometry: [w - 4, dh, dt],
			position: [0, this._hingeY + dh / 2, this._doorZ],
			parts: [{
				name: "window",
				planeGeometry: [w * 0.6, dh * 0.45],
				position: [0, dh * 0.05, dt / 2 + 0.05],
				material: { color: oz.windowColor, shininess: 100 }
			}, CT.merge(oz.handle, {
				name: "handle",
				boxGeometry: [w * 0.7, 2, 2],
				position: [0, dh / 2 - 4, dt / 2 + 2],
				material: { color: 0x999999, shininess: 80 }
			})]
		}, shad));
		pz.push(CT.merge(oz.controls, {
			thing: "Panel",
			name: "controls",
			position: [0, hh - stripH / 2 - 2, front + 1],
			button: [{
				appliance: this.name, order: "burners"
			}, {
				appliance: this.name, order: "bake"
			}]
		}));
	},
	init: function(opts) {
		this.opts = CT.merge(opts, {
			audroot: "zero.core.Appliance"
		}, this.opts);
	}
}, zero.core.Appliance);

// (see preassemble())
zero.core.Appliance.Oven.dims = {
	fuel: "gas", // |electric
	width: 76,
	height: 80, // the body (the cooktop's on top - see topThickness)
	depth: 55,
	doorThickness: 3,
	topThickness: 4,
	topBack: 0,
	topOverhang: 0,
	burnerRadius: 7,
	flameCount: 10,
	flameColor: 0x3a6bff,
	coilColor: 0x1a1414,
	coilGlow: 0xff3010,
	windowColor: 0x111111,
	bakeGlow: 0x6a3010,
	lightIntensity: 0.1
};
