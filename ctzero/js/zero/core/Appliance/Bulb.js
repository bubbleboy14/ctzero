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
		else
			this.heart.material.opacity = this.power * 0.5;
		if (!this.light) return;
		this.light.setIntensity(this.power * oz.intensity);
		this.light.setActive(!!this.power); // off: no lighting, no shadow passes (see Light.setActive())
	},
	setColor: function(c) {
		if (typeof c == "number")
			c = zero.core.util.int2rgb(c);
		this.heart.setColor(c);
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
	preassemble: function() {
		const oz = this.opts;
		if (oz.diode)
			return oz.parts = oz.parts.concat(this.diodeParts());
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
		}, {
			name: "light",
			thing: "Light",
			kind: "lighting",
			variety: "point",
			color: oz.color,
			intensity: oz.intensity,
			distance: oz.distance, // a soft falloff to nothing there (see init()) - and its
			decay: oz.decay // shadows stop there too, so no hard ring where they did (500)
		}]);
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
			glowDistance: 15
		});
		if (opts.diode)
			opts.flickRate = 0; // (no flickering status lights)
		opts.flickRate && setTimeout(this.flicker, opts.flickRate * 1000);
	}
}, zero.core.Appliance);