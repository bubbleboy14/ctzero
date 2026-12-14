zero.core.Appliance.Oven = CT.Class({
	CLASSNAME: "zero.core.Appliance.Oven",
	// a range: an oven below, a cooktop with four burners on top. front faces local +z;
	// position is the cabinet's center, so set y to floor + height / 2 - the cooktop sits on
	// top of that (topThickness - eg 5 for a counter-height 85 with an 80 body). fuel:
	// "gas" (default - a lit burner is a burner-style zero.core.Fire: blue flames) or "electric" (coils
	// that glow red). front panel: "burners" (all four, on/off) and "bake" buttons. the oven
	// is a real cavity - a shell cabinet, lined - with wire racks and top and bottom heating
	// elements, behind a door with a glass window (see-through). the door hinges at its bottom
	// and drops open (auto-closes, like the others). baking: the elements glow red and a warm,
	// short-range (shadowless) light fills the cavity and spills out the window; open (not
	// baking), a dim white light. (no power, or neither: the light's inactive - see
	// Light.setActive()). topBack/topOverhang: extra cooktop depth behind/in front (eg to line
	// up with a counter's top - see studio)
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
			open = this.power && this._open, gas = oz.fuel == "gas", light = this.light;
		this.burners().forEach(b => gas ? (b.fire.isReady() && b.fire[on ? "ignite" : "quench"]())
			: b.coils.forEach(c => this.glow(c, on ? oz.coilGlow : oz.coilColor, on)));
		this.elements().forEach(e => this.glow(e, baking ? oz.coilGlow : oz.coilColor, baking));
		light.isReady() && light.setColor(zero.core.util.int2rgb(baking ? oz.bakeLightColor : oz.lightColor));
		light.setIntensity(baking ? oz.bakeLightIntensity : (open ? oz.lightIntensity : 0));
		light.setActive(!!(baking || open)); // (dark isn't enough: a point light's still costly at 0 - see Light.setActive())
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
			b.coils = b.coils || Object.keys(b.coil || {}).map(n => b[n]);
			return b;
		});
	},
	elements: function() { // the oven's heating elements (see cavity())
		return this._elements = this._elements || Object.keys(this.element || {}).map(n => this[n]);
	},
	// (held open while you're at it - see Appliance.swing())
	open: function(cb) {
		const oz = this.opts;
		if (!this.door._swinging) {
			this._open = true;
			this.setMode();
			this.sound("swing");
		}
		// (no simpleBound(): the dropped door's bounds would trap you - see Fridge)
		this.swing(this.door, { // around its bottom edge: down and out, flat
			position: { y: this._hingeY + oz.doorThickness / 2, z: this._doorZ + this._doorH / 2 },
			rotation: { x: Math.PI / 2 }
		}, cb, () => {
			this._open = false;
			this.setMode();
		});
	},
	onremove: function() {
		this.unstow();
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
			parts.push(CT.merge(oz.flame || {}, { // (see zero.core.Fire.styles.burner)
				thing: "Fire",
				name: "fire",
				style: "burner",
				quenched: true,
				regTick: true,
				position: [0, 1.5, 0],
				scale: [oz.flameScale, oz.flameScale, oz.flameScale],
				// one burner lights the cooktop (and whoever's at it) for all four - shadowless
				light: i == 0,
				lightDistance: oz.flameLightDistance,
				lightIntensity: oz.flameLightIntensity,
				lightShadows: false
			}));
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
	// the oven's cavity: x +-cx, y cy0 to cy1, z zb to zf (see preassemble()) - a dark lining
	// (inside-out, so its inner walls show through the window), wire racks, heating elements
	cavity: function(cx, cy0, cy1, zb, zf, shad) {
		const oz = this.opts, pz = oz.parts, ch = cy1 - cy0, cd = zf - zb, cz = (zb + zf) / 2,
			wire = { color: 0x9a9a9a, shininess: 80 };
		pz.push({
			name: "lining",
			boxGeometry: [cx * 2, ch, cd],
			position: [0, (cy0 + cy1) / 2, cz],
			material: { color: oz.liningColor, shininess: 20, side: THREE.BackSide }
		});
		// where contents go (see Appliance.stow()): left and right on the bottom rack
		this._spots = [[-cx / 2, cy0 + ch * 0.33 + 4, cz], [cx / 2, cy0 + ch * 0.33 + 4, cz]];
		[0.33, 0.62].slice(0, oz.racks).forEach(function(k, i) { // racks: bars front to back, on two rails
			const y = cy0 + ch * k, bars = Math.floor(cx * 2 / oz.rackSpacing);
			for (let b = 0; b <= bars; b++)
				pz.push({
					name: "rack" + i + "bar" + b,
					kind: "rack",
					boxGeometry: [0.4, 0.4, cd - 3],
					position: [-cx + 1 + b * (cx * 2 - 2) / bars, y, cz],
					material: wire
				});
			[zb + 2, zf - 2].forEach((z, j) => pz.push({
				name: "rack" + i + "rail" + j,
				kind: "rack",
				boxGeometry: [cx * 2 - 1, 0.6, 0.6],
				position: [0, y, z],
				material: wire
			}));
		});
		[cy1 - 2, cy0 + 2].forEach(function(y, i) { // elements: three runs across, top and bottom
			[-0.3, 0, 0.3].forEach(function(k, j) {
				pz.push(CT.merge(shad, {
					name: "element" + i + j,
					kind: "element",
					boxGeometry: [cx * 2 - 8, 0.8, 0.8],
					position: [0, y, cz + k * cd],
					material: { color: oz.coilColor, shininess: 20 }
				}));
			});
		});
	},
	// the door: a frame around a glass window (see-through), with a handle. hinged at its
	// bottom (see open()). (oz.window: the window's [width, height, rise] - fractions of the
	// door's; oz.handleSize: the handle bar's thickness - eg a toaster oven's: see Toaster)
	doorParts: function(dw, dh) {
		const oz = this.opts, dt = oz.doorThickness, win = oz.window, hs = oz.handleSize,
			ww = dw * win[0], wh = dh * win[1], wy = dh * win[2],
			sw = (dw - ww) / 2, wt = wy + wh / 2, wb = wy - wh / 2,
			frame = (name, geo, pos) => CT.merge(oz.door, {
				name: name,
				kind: "frame",
				boxGeometry: geo,
				position: pos
			});
		return [
			frame("left", [sw, dh, dt], [-(ww + sw) / 2, 0, 0]),
			frame("right", [sw, dh, dt], [(ww + sw) / 2, 0, 0]),
			frame("top", [ww, dh / 2 - wt, dt], [0, (dh / 2 + wt) / 2, 0]),
			frame("bottom", [ww, wb + dh / 2, dt], [0, (wb - dh / 2) / 2, 0]),
			{
				name: "glass",
				boxGeometry: [ww, wh, 0.5],
				position: [0, wy, 0],
				material: { color: oz.glassColor, transparent: true, opacity: oz.glassOpacity, shininess: 100, depthWrite: false }
			},
			CT.merge(oz.handle, {
				name: "handle",
				boxGeometry: [dw * 0.7, hs, hs],
				position: [0, dh / 2 - 2 * hs, dt / 2 + hs],
				material: { color: 0x999999, shininess: 80 }
			})
		];
	},
	preassemble: function() {
		const oz = this.opts, pz = oz.parts, roz = zero.core.current.room.opts;
		// (fallbacks here, not init() defaults - those would beat a variety template's)
		for (const k in zero.core.Appliance.Oven.dims)
			(k in oz) || (oz[k] = zero.core.Appliance.Oven.dims[k]);
		const w = oz.width, h = oz.height, d = oz.depth, dt = oz.doorThickness, hh = h / 2,
			front = d / 2 - dt, stripH = 12, dh = h - stripH - 8, tt = oz.topThickness, t = oz.wall,
			shad = { castShadow: roz.shadows, receiveShadow: roz.shadows },
			cab = (name, geo, pos) => pz.push(CT.merge(oz.cabinet, { name: name, kind: "cabinet",
				boxGeometry: geo, position: pos }, shad));
		this._doorZ = front + dt / 2;
		this._doorH = dh;
		this._hingeY = -hh + 4; // (a kick plate below)
		this._topY = hh + tt;
		// the cabinet: a shell around the cavity (the door's height, wall to wall, back to front)
		const cy0 = this._hingeY, cy1 = this._hingeY + dh, zb = -d / 2 + t, zc = (zb + front) / 2, iw = w - 2 * t;
		cab("left", [t, h, d - dt], [-(w - t) / 2, 0, -dt / 2]);
		cab("right", [t, h, d - dt], [(w - t) / 2, 0, -dt / 2]);
		cab("back", [iw, h, t], [0, 0, -(d - t) / 2]);
		cab("under", [iw, cy0 + hh, front - zb], [0, (cy0 - hh) / 2, zc]);
		cab("over", [iw, hh - cy1, front - zb], [0, (cy1 + hh) / 2, zc]);
		this.cavity(iw / 2, cy0, cy1, zb, front, shad);
		pz.push(CT.merge(oz.cooktop, { // (dark glass - or enamel, under gas grates)
			name: "cooktop",
			boxGeometry: [w, tt, d + oz.topBack + oz.topOverhang],
			position: [0, hh + tt / 2, (oz.topOverhang - oz.topBack) / 2],
			material: { color: 0x0c0c0c, shininess: 90 }
		}, shad));
		[0, 1, 2, 3].forEach(i => pz.push(this.burnerParts(i)));
		pz.push({
			name: "light",
			thing: "Light",
			kind: "lighting",
			variety: "point",
			color: oz.lightColor,
			intensity: 0,
			distance: oz.bakeLightDistance,
			decay: 2,
			shadows: false,
			active: false, // (till it's lit - see setMode())
			position: [0, (cy0 + cy1) / 2, zc]
		});
		pz.push({
			name: "door",
			position: [0, this._hingeY + dh / 2, this._doorZ],
			parts: this.doorParts(w - 4, dh)
		});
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
	wall: 3, // the cabinet shell's
	doorThickness: 3,
	topThickness: 4,
	topBack: 0,
	topOverhang: 0,
	burnerRadius: 7,
	flame: null, // (opts for the burners' Fires - eg { flameColor }; see zero.core.Fire)
	flameScale: 1, // (the burner style's ring - its flameRadius/flameSize - is sized for these burners)
	flameLightDistance: 120,
	flameLightIntensity: 1.6, // (one light for all four - brighter than a lone gas flame's)
	coilColor: 0x1a1414,
	coilGlow: 0xff3010,
	racks: 2,
	rackSpacing: 5,
	liningColor: 0x1e1e1e,
	glassColor: 0x101010,
	glassOpacity: 0.35,
	window: [0.6, 0.45, 0.05], // (the door's window: see doorParts())
	handleSize: 2,
	lightColor: 0xfff2c8, // (open, not baking)
	lightIntensity: 0.15,
	bakeLightColor: 0xff5a20,
	bakeLightIntensity: 0.9,
	bakeLightDistance: 80
};
