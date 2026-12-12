zero.core.Appliance.Bulb = CT.Class({
	CLASSNAME: "zero.core.Appliance.Bulb",
	vmult: 0.02,
	_setPower: function(p) {
		const t = this.opts.timeout;
		this.supply = p; // (the circuit's - a pull chain may have it off anyway: see tug())
		this.power = this.chainOff ? 0 : p;
		this.sound("click");
		this.setIntensity();
		p && t && this.timeOut();
	},
	// (opts.timeout - eg a light that comes on as you step onto its level: see Thing.onupon()) every
	// timeout seconds, it goes out - unless someone's still on a surface that turns it on
	timeOut: function() {
		clearTimeout(this._timer);
		this._timer = setTimeout(() => this.occupied() ? this.timeOut()
			: this.setPower(0), this.opts.timeout * 1000);
	},
	occupied: function() { // anyone upon a surface whose onupon's this bulb's circuit?
		const pz = zero.core.current.people;
		let p, up;
		for (p in pz) {
			up = pz[p].body && pz[p].body.upon;
			if (up && up.opts.onupon && up.opts.onupon.circuit == this.name)
				return true;
		}
		return false;
	},
	setPower: function(p) {
		const d = this.opts.delay;
		if (p && d)
			return setTimeout(() => this._setPower(p), d);
		this._setPower(p);
	},
	setIntensity: function() {
		const oz = this.opts;
		if (oz.diode) // (see preassemble())
			this.halo.material.opacity = this.power ? oz.haloOpacity : 0;
		else if (oz.lamp) // (its glowing parts - flames, shades, diffusers: lit, or dark - see lampParts())
			this.glowz.forEach(g => this.lamp && this.lamp[g.name]
				&& this.lamp[g.name].material.emissive.setHex(this.power ? g.on : g.off || 0));
		else
			this.heart.material.opacity = this.power * 0.5;
		if (!this.light) return;
		this.light.setIntensity(this.power * oz.intensity);
		this.light.setActive(!!this.power); // off: no lighting, no shadow passes (see Light.setActive())
	},
	setColor: function(c) {
		if (typeof c == "number")
			c = zero.core.util.int2rgb(c);
		this.heart && this.heart.setColor(c); // (a lamp has none - see lampParts())
		if (this.opts.diode) {
			this.heart.material.emissive.setRGB(c.r, c.g, c.b); // (glows - see preassemble())
			this.halo.setColor(c);
		}
		this.light && this.light.setColor(c);
	},
	do: function(order) {
		this.setColor(order);
	},
	// a lamp with a pull chain (opts.chain - eg a desk lamp: see Bulb.chained) - its own switch, on
	// whatever circuit it's on: on, or off (opts.off: it starts off). the chain's this.controls (a
	// Bulb.Chain), so vu.clix's togglable flow (touch controls -> controls.toggle()) pulls it
	tug: function() { // (not pull(): Thing's got a pull - its physics: see Thing.init())
		this.chainOff = !this.chainOff;
		this._setPower(this.supply || 0);
	},
	flicker: function() {
		var oz = this.opts;
		if (this.power && this.light && !CT.data.random(oz.invariance)) {
			this.sound("zap");
			this.light.setIntensity(0);
			setTimeout(this.setIntensity, CT.data.random(oz.flickRate * 50));
		}
		oz.flickRate && setTimeout(this.flicker, oz.flickRate * 1000);
	},
	onremove: function() {
		clearTimeout(this._timer);
		this.unplug();
		this.opts.flickRate = 0;
	},
	// a diode (opts.diode - eg an appliance's status light): no glass, coil or base, and no
	// light - a dot that glows at any lighting (emissive), in a soft additive halo, which
	// looks lit without lighting anything (a dim point light lit the whole room - no reach
	// limit by default - and cast shadows: six renders a frame). glowLight: true adds a real
	// light anyway, short-range (glowDistance) and shadowless, to tint what's right around it
	diodeParts: function() {
		const oz = this.opts, s = oz.size;
		return [{
			name: "heart",
			sphereGeometry: s,
			material: {
				color: oz.color,
				emissive: oz.color,
				shininess: 100
			}
		}, {
			name: "halo",
			sphereGeometry: s * 2.4,
			material: {
				color: oz.color,
				transparent: true,
				opacity: oz.haloOpacity,
				blending: THREE.AdditiveBlending,
				depthWrite: false
			}
		}].concat(oz.glowLight ? [{
			name: "light",
			thing: "Light",
			kind: "lighting",
			variety: "point",
			color: oz.color,
			intensity: oz.intensity,
			distance: oz.glowDistance,
			shadows: false
		}] : []);
	},
	// a lamp (opts.lamp - see Bulb.lamps): a light fixture around the light, instead of a bare
	// bulb - a chandelier, pendants, a drum shade, a dome, a globe. built upright (y up), in a group that
	// undoes the bulb's own tilt (ceiling bulbs hang upside down: rotation [PI, 0, 0]), from the
	// light (at 0) up to the ceiling (drop above it). its glowing parts (glowz) light with the power
	lampParts: function() {
		const oz = this.opts, lamp = zero.core.Appliance.Bulb.lamps[oz.lamp](oz),
			rx = oz.rotation ? oz.rotation[0] : 0;
		this.glowz = lamp.glows;
		return [{
			name: "lamp",
			kind: "lamp",
			rotation: [-rx, 0, 0],
			parts: lamp.parts
		}, this.lightPart(lamp.light)].concat((oz.chain && lamp.chain) ? [{
			name: "controls",
			subclass: zero.core.Appliance.Bulb.Chain,
			bulb: this,
			length: lamp.chain.length,
			position: lamp.chain.position
		}] : []);
	},
	// the point light - at position (eg a desk lamp's, up in its shade: see lamps.desk), or at 0
	lightPart: function(position) {
		const oz = this.opts, lp = {
			name: "light",
			thing: "Light",
			kind: "lighting",
			variety: "point",
			color: oz.color,
			intensity: oz.intensity,
			distance: oz.distance, // a soft falloff to nothing there (see init()) - and its
			decay: oz.decay // shadows stop there too, so no hard ring where they did (500)
		};
		position && (lp.position = position);
		("shadows" in oz) && (lp.shadows = oz.shadows); // (false: none - see Light)
		return lp;
	},
	preassemble: function() {
		const oz = this.opts;
		if (oz.diode)
			return oz.parts = oz.parts.concat(this.diodeParts());
		if (oz.lamp)
			return oz.parts = oz.parts.concat(this.lampParts());
		oz.parts = oz.parts.concat([{
			name: "glass",
			sphereGeometry: 2,
			material: {
				opacity: 0.3,
				alphaTest: 0.3,
				shininess: 100,
				transparent: true,
				side: THREE.BackSide
			}
		}, {
			name: "heart",
			sphereGeometry: 1,
			material: {
				opacity: 0.5,
				alphaTest: 0.5,
				color: oz.color,
				transparent: true,
				side: THREE.BackSide
			}
		}, {
			name: "coil",
			tubeGeometry: ["spring"],
			position: [0, -2, 0],
			scale: [0.04, 0.04, 0.04],
			material: {
				shininess: 100,
				color: 0xffffff
			}
		}, {
			name: "base",
			cylinderGeometry: 1,
			position: [0, -3, 0]
		}, this.lightPart()]);
	},
	init: function(opts) {
		this.opts = opts = CT.merge(opts, this.opts, {
			intensity: 1,
			flickRate: 4,
			invariance: 10,
			color: 0xffffaf,
			ownCircuit: true,
			timeout: 0, // for motion detection type setups (see timeOut())
			// reach: fading (decay 2: quadratically) to nothing at distance - softer pools than an
			// unlimited light (0: no falloff at all - flat, lighting everything it faces). raise the
			// distance (or the intensity) for a bigger room
			distance: 600,
			decay: 2,
			size: 1, // (diode - see diodeParts())
			haloOpacity: 0.35,
			glowDistance: 15,
			drop: 5 // (a lamp: from its light up to the ceiling - see lampParts())
		});
		if (!("chain" in opts)) // (a desk lamp's got one - see tug())
			opts.chain = zero.core.Appliance.Bulb.chained.includes(opts.lamp);
		this.chainOff = !!(opts.chain && opts.off);
		if (opts.diode)
			opts.flickRate = 0; // (no flickering status lights)
		opts.flickRate && setTimeout(this.flicker, opts.flickRate * 1000);
	}
}, zero.core.Appliance);

// a lamp's pull chain (see Bulb.tug()): a bead chain hanging from position, length long, a brass
// pull at its end - tugged (toggle()), it pulls the lamp on or off
zero.core.Appliance.Bulb.Chain = CT.Class({
	CLASSNAME: "zero.core.Appliance.Bulb.Chain",
	toggle: function() {
		this.adjust("position", "y", -1.5, true);
		this.opts.bulb.tug();
		setTimeout(() => this.adjust("position", "y", 1.5, true), 300);
	},
	preassemble: function() {
		const len = this.opts.length || 8, steel = { color: 0xb8b8b8, specular: 0xffffff, shininess: 90 };
		for (let i = 0; i < Math.ceil(len / 0.8); i++)
			this.opts.parts.push({ name: "bead" + i, sphereGeometry: 0.28, position: [0, -0.4 - i * 0.8, 0], material: steel });
		this.opts.parts.push({
			name: "pull",
			cylinderGeometry: [0.35, 0.6, 2, 12],
			position: [0, -len - 1.2, 0],
			material: { color: 0xb08d57, specular: 0xffe2a8, shininess: 80 }
		});
	}
}, zero.core.Thing);
zero.core.Appliance.Bulb.chained = ["desk", "table"]; // (lamps with pull chains, by default - see init())

// lamps (see Bulb.lampParts()) - (oz) -> { parts, glows: [{ name, on, off }] (emissive hexes, lit and
// not), light (where the light is - else 0), chain ({ position, length }: a pull chain's - see
// Bulb.tug()) }. upright: y up. a ceiling lamp: the light at 0, the ceiling at oz.drop; a standing
// one (desk, table): its base at 0, the light up in it
(function() {
	const P = Math.PI, gilt = { color: 0xc9a243, specular: 0xfff0b0, shininess: 90 },
		brass = { color: 0xb08d57, specular: 0xffe2a8, shininess: 80 },
		// a canopy on the ceiling, and a rod (or cord) down from it to y
		hang = function(oz, y, mat, rod) {
			const len = oz.drop - 1.5 - y;
			return [{
				name: "canopy",
				cylinderGeometry: [5, 6, 1.5, 24],
				position: [0, oz.drop - 0.75, 0],
				material: mat
			}].concat(len > 0 ? [{
				name: "rod",
				cylinderGeometry: [rod || 0.4, rod || 0.4, len, 8],
				position: [0, y + len / 2, 0],
				material: mat
			}] : []);
		};
	zero.core.Appliance.Bulb.lamps = {
		chandelier: function(oz) { // gilt: a ring of candle lights on arms, crystal drops below
			const n = oz.arms || 6, R = 18, pz = hang(oz, 7, gilt), glows = [];
			pz.push({ name: "column", cylinderGeometry: [1.5, 2.2, 14, 12], material: gilt },
				{ name: "bowl", sphereGeometry: 4, scale: [1, 0.6, 1], position: [0, -6, 0], material: gilt },
				{ name: "finial", sphereGeometry: 1.4, position: [0, -9.5, 0], material: gilt },
				{ name: "ring", torusGeometry: [R, 0.6, 8, 48], rotation: [P / 2, 0, 0], material: gilt });
			for (let i = 0; i < n; i++) {
				const a = i * 2 * P / n, x = R * Math.cos(a), z = R * Math.sin(a);
				pz.push({ name: "arm" + i, cylinderGeometry: [0.45, 0.45, R, 6],
						rotation: [0, -a, P / 2], position: [x / 2, 0, z / 2], material: gilt },
					{ name: "cup" + i, cylinderGeometry: [1.6, 1, 1.5, 12], position: [x, 0.75, z], material: gilt },
					{ name: "candle" + i, cylinderGeometry: [0.7, 0.7, 5, 10], position: [x, 4, z],
						material: { color: 0xf3ead6, shininess: 20 } },
					{ name: "flame" + i, sphereGeometry: 1, scale: [0.7, 1.2, 0.7], position: [x, 7.4, z],
						material: { color: 0xfff1c0, shininess: 100 } });
				glows.push({ name: "flame" + i, on: 0xffd890 });
			}
			for (let i = 0; i < 2 * n; i++) { // (crystal drops, hanging from the ring)
				const a = (i + 0.5) * P / n;
				pz.push({ name: "drop" + i, octahedronGeometry: true, scale: [0.7, 1.6, 0.7],
					position: [R * Math.cos(a), -2.6, R * Math.sin(a)], noAlphaTest: true,
					material: { color: 0xeef7ff, specular: 0xffffff, shininess: 150, transparent: true,
						opacity: 0.7, emissive: 0x202830 } });
			}
			return { parts: pz, glows: glows };
		},
		pendant: function(oz) { // brass bell shades on cords - a row of them (count, spacing apart, along x)
			const n = oz.count || 1, sp = oz.spacing || 40, pz = [], glows = [];
			for (let i = 0; i < n; i++) {
				const x = (i - (n - 1) / 2) * sp, y = 6;
				pz.push({ name: "shade" + i, cylinderGeometry: [3, 11, 12, 24, 1, true], position: [x, 2, 0],
						material: CT.merge({ side: THREE.DoubleSide }, brass) },
					{ name: "cap" + i, sphereGeometry: 3.2, scale: [1, 0.5, 1], position: [x, 8, 0], material: brass },
					{ name: "cord" + i, cylinderGeometry: [0.25, 0.25, oz.drop - 9.5, 6],
						position: [x, 8 + (oz.drop - 9.5) / 2, 0], material: { color: 0x1a1a1a } },
					{ name: "canopy" + i, cylinderGeometry: [2.5, 3, 1.5, 16], position: [x, oz.drop - 0.75, 0],
						material: brass },
					{ name: "glow" + i, sphereGeometry: 2.6, position: [x, -1, 0],
						material: { color: 0xfff4d6, shininess: 100 } });
				glows.push({ name: "glow" + i, on: 0xffe6a8 });
			}
			return { parts: pz, glows: glows };
		},
		drum: function(oz) { // a wide fabric drum (it glows, lit), a diffuser under it, on a brass rod
			const R = oz.radius || 30, h = 18;
			return {
				parts: hang(oz, h / 2, brass).concat([{
					name: "shade",
					cylinderGeometry: [R, R, h, 48, 1, true],
					material: { color: 0xe9dfc8, shininess: 5, side: THREE.DoubleSide }
				}, {
					name: "rimtop",
					torusGeometry: [R, 0.4, 6, 64],
					rotation: [P / 2, 0, 0],
					position: [0, h / 2, 0],
					material: brass
				}, {
					name: "rimbottom",
					torusGeometry: [R, 0.4, 6, 64],
					rotation: [P / 2, 0, 0],
					position: [0, -h / 2, 0],
					material: brass
				}, {
					name: "diffuser",
					circleGeometry: R - 1,
					circleSegs: 48,
					rotation: [P / 2, 0, 0], // (facing down)
					position: [0, -h / 2 + 2, 0],
					material: { color: 0xf8f2e4, shininess: 30, side: THREE.DoubleSide }
				}]),
				glows: [{ name: "shade", on: 0x8a7a58, off: 0 }, { name: "diffuser", on: 0xfff0c8 }]
			};
		},
		dome: function(oz) { // a frosted glass dome, close to the ceiling, in a brass ring
			const R = oz.radius || 14, top = oz.drop - 1.5;
			return {
				parts: [{
					name: "canopy",
					cylinderGeometry: [R * 0.5, R * 0.55, 1.5, 24],
					position: [0, oz.drop - 0.75, 0],
					material: brass
				}, {
					name: "ring",
					torusGeometry: [R, 0.6, 8, 48],
					rotation: [P / 2, 0, 0],
					position: [0, top - 1, 0],
					material: brass
				}, {
					name: "globe",
					halfSphere: R,
					rotation: [P, 0, 0], // (the bottom half - hanging under the ring)
					scale: [1, 0.6, 1],
					position: [0, top - 1, 0],
					material: { color: 0xf4efe4, shininess: 60, side: THREE.DoubleSide }
				}, {
					name: "knob",
					sphereGeometry: 1.2,
					position: [0, top - 1 - R * 0.6, 0],
					material: brass
				}],
				glows: [{ name: "globe", on: 0xe8dcb8 }]
			};
		},
		globe: function(oz) { // a frosted glass globe (radius) in a brass fitter, on a short stem - or
			// (hang: false) just the globe and fitter, for something else to hold up (a fan's light kit -
			// see zero.core.Appliance.Fan). the light's at its center; glow: its lit hex
			const R = oz.radius || 9, fy = R * 0.88;
			return {
				parts: (oz.hang === false ? [] : hang(oz, fy + 1, brass)).concat([{
					name: "fitter",
					cylinderGeometry: [R * 0.4, R * 0.5, 2, 24],
					position: [0, fy, 0],
					material: brass
				}, {
					name: "globe",
					sphereGeometry: R,
					material: { color: 0xf4efe4, emissive: 0x000000, transparent: true, opacity: 0.92, shininess: 30 }
				}]),
				glows: [{ name: "globe", on: oz.glow || 0xfff2d8 }]
			};
		},
		cage: function(oz) { // a work light: a bare bulb in a wire cage (radius), on a socket at the
			// end of a conduit (down from the ceiling) - ribs and rings of black wire, a guard at the bottom
			const R = oz.radius || 5, top = 4, bot = -7, ribs = 8, len = top - bot,
				wire = { color: 0x1e1e1e, shininess: 40 }, steel = { color: 0x55585a, shininess: 50 },
				pz = hang(oz, 9, steel, 0.6).concat([{
					name: "socket",
					cylinderGeometry: [1.6, 1.8, 4, 16],
					position: [0, 7, 0],
					material: { color: 0x2a2a2a, shininess: 30 }
				}, {
					name: "collar", // (the cage's mount)
					cylinderGeometry: [R + 0.3, R + 0.3, 1.2, 24],
					position: [0, top + 0.6, 0],
					material: steel
				}, {
					name: "glow",
					sphereGeometry: 2.6,
					scale: [1, 1.35, 1],
					position: [0, 0.5, 0],
					material: { color: 0xfff4d6, shininess: 100 }
				}]);
			for (let i = 0; i < ribs; i++) { // (the ribs: straight down from the collar)
				const a = i * 2 * P / ribs;
				pz.push({ name: "rib" + i, cylinderGeometry: [0.22, 0.22, len, 4],
					position: [R * Math.cos(a), (top + bot) / 2, R * Math.sin(a)], material: wire });
			}
			[top - 3.5, bot + 3.5, bot].forEach((y, i) => pz.push({ name: "ring" + i,
				torusGeometry: [R, 0.25, 4, 24], rotation: [P / 2, 0, 0], position: [0, y, 0], material: wire }));
			[0, P / 2].forEach((a, i) => pz.push({ name: "guard" + i, // (crossed, across the bottom)
				cylinderGeometry: [0.22, 0.22, 2 * R, 4], rotation: [0, a, P / 2],
				position: [0, bot, 0], material: wire }));
			return { parts: pz, glows: [{ name: "glow", on: oz.glow || 0xffe6a8 }] };
		},
		desk: function(oz) { // a banker's lamp, standing on a desk (its base at 0 - the bulb's position):
			// a brass base and stem, a green glass shade (a half cylinder, long along x - opening down, a
			// white lining) out over the base on an arm, a tube lamp in it, a pull chain. the stem's at
			// the back (-z): face the lamp (its +z) toward whoever sits at it
			const H = oz.height || 30, R = 4.5, L = oz.length || 22, sz = 1.5, // (the shade's center z)
				green = { color: 0x0d5530, specular: 0x9fd8b0, shininess: 110, side: THREE.DoubleSide },
				halfx = (name, r, mat) => ({ name: name, halfCylinder: r, geomult: L / r, geoSegs: 24,
					rotation: [0, 0, P / 2], position: [0, H, sz], material: mat }); // (its axis along x, its round top up)
			return {
				parts: [{
					name: "base",
					cylinderGeometry: [6, 7.5, 2, 32],
					position: [0, 1, -2],
					material: brass
				}, {
					name: "stem",
					cylinderGeometry: [0.6, 0.7, H + R, 12],
					position: [0, (H + R) / 2 + 2, -6],
					material: brass
				}, {
					name: "arm", // (from the stem's top out over the shade)
					cylinderGeometry: [0.5, 0.5, 6 + sz, 8],
					rotation: [P / 2, 0, 0],
					position: [0, H + R + 1.5, (sz - 6) / 2],
					material: brass
				}, {
					name: "knob",
					sphereGeometry: 1,
					position: [0, H + R + 1.5, sz],
					material: brass
				}, {
					name: "post", // (the arm down to the shade)
					cylinderGeometry: [0.4, 0.4, 1.6, 8],
					position: [0, H + R + 0.6, sz],
					material: brass
				}, halfx("shade", R, green),
				halfx("lining", R - 0.3, { color: 0xf3ead6, shininess: 20, side: THREE.DoubleSide }), {
					name: "tube",
					cylinderGeometry: [0.8, 0.8, L - 4, 12],
					rotation: [0, 0, P / 2],
					position: [0, H + 1, sz],
					material: { color: 0xfff4d6, shininess: 100 }
				}],
				glows: [{ name: "shade", on: 0x103a20 }, { name: "lining", on: 0xa89a78 }, { name: "tube", on: 0xffe6a8 }],
				light: [0, H - 1, sz],
				chain: { position: [L / 2 - 3, H - 0.5, sz + R - 1], length: 9 } // (from under the shade's front right)
			};
		},
		table: function(oz) { // a bedside table lamp (its base at 0): a glazed ceramic urn (glaze: its
			// color) on a brass foot, a socket and bulb up in a tapered fabric shade (it glows, lit -
			// open at the top), a finial over it, a pull chain from the socket
			const glaze = { color: oz.glaze || 0x2b4c7e, specular: 0xd8e4ff, shininess: 100 },
				sy = 21, // (the socket's top)
				st = 33, sb = 20; // (the shade's top, bottom)
			return {
				parts: [{
					name: "foot",
					cylinderGeometry: [4.6, 5.2, 1.5, 32],
					position: [0, 0.75, 0],
					material: brass
				}, {
					name: "body",
					sphereGeometry: 6,
					scale: [1, 1.15, 1],
					position: [0, 8.4, 0],
					material: glaze
				}, {
					name: "neck",
					cylinderGeometry: [2, 2.7, 3, 24],
					position: [0, 16.6, 0],
					material: glaze
				}, {
					name: "socket",
					cylinderGeometry: [1.2, 1.4, sy - 18, 16],
					position: [0, (sy + 18) / 2, 0],
					material: brass
				}, {
					name: "glow",
					sphereGeometry: 2.2,
					scale: [1, 1.25, 1],
					position: [0, sy + 2.6, 0],
					material: { color: 0xfff4d6, shininess: 100 }
				}, {
					name: "rod", // (up through the shade, to the finial)
					cylinderGeometry: [0.25, 0.25, st + 1 - sy - 5, 6],
					position: [0, (st + 1 + sy + 5) / 2, 0],
					material: brass
				}, {
					name: "shade",
					cylinderGeometry: [7, 11, st - sb, 48, 1, true],
					position: [0, (st + sb) / 2, 0],
					material: { color: 0xf1e6cc, shininess: 5, side: THREE.DoubleSide }
				}, {
					name: "rimtop",
					torusGeometry: [7, 0.25, 6, 48],
					rotation: [P / 2, 0, 0],
					position: [0, st, 0],
					material: brass
				}, {
					name: "rimbottom",
					torusGeometry: [11, 0.3, 6, 64],
					rotation: [P / 2, 0, 0],
					position: [0, sb, 0],
					material: brass
				}, {
					name: "finial",
					sphereGeometry: 1,
					position: [0, st + 1.6, 0],
					material: brass
				}],
				glows: [{ name: "shade", on: 0x9a8a68 }, { name: "glow", on: 0xffe6a8 }],
				light: [0, sy + 2.6, 0],
				chain: { position: [3, sy - 0.5, 0], length: 2.5 } // (beside the socket, down under the shade - clear of the neck and the urn)
			};
		}
	};
})();
