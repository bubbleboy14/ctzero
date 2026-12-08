zero.core.Appliance.Bulb = CT.Class({
	CLASSNAME: "zero.core.Appliance.Bulb",
	vmult: 0.02,
	_setPower: function(p) {
		const t = this.opts.timeout;
		this.power = p;
		this.sound("click");
		this.setIntensity();
		p && t && setTimeout(() => this.setPower(0), t * 1000);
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
		}, this.lightPart()];
	},
	lightPart: function() {
		const oz = this.opts;
		return {
			name: "light",
			thing: "Light",
			kind: "lighting",
			variety: "point",
			color: oz.color,
			intensity: oz.intensity,
			distance: oz.distance, // a soft falloff to nothing there (see init()) - and its
			decay: oz.decay // shadows stop there too, so no hard ring where they did (500)
		};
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
			timeout: 0, // for motion detection type setups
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
		if (opts.diode)
			opts.flickRate = 0; // (no flickering status lights)
		opts.flickRate && setTimeout(this.flicker, opts.flickRate * 1000);
	}
}, zero.core.Appliance);

// lamps (see Bulb.lampParts()) - (oz) -> { parts, glows: [{ name, on, off }] (emissive hexes, lit and
// not) }. upright: y up, the light at 0, the ceiling at oz.drop. (lampScale: their size - 1 default)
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
		}
	};
})();
