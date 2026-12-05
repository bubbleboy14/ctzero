zero.core.Light = CT.Class({
	CLASSNAME: "zero.core.Light",
	setIntensity: function(intensity) {
		this.opts.intensity = intensity;
		if (this.isReady())
			this.thring.intensity = intensity;
	},
	// an inactive light is hidden: three.js skips it entirely - no lighting, and no shadow map
	// (which a castShadow light renders every frame, even at intensity 0 - six times for a point
	// light). it changes the scene's light count, so the lit materials switch shaders (cached
	// after the first time) - for on/off, not for flickering (use setIntensity())
	setActive: function(active) {
		this.opts.active = active;
		if (this.isReady())
			this.thring.visible = active;
	},
	setColor: function(color) {
		var c = this.thring.color;
		this.opts.color = color; // revise...
		if (Array.isArray(color))
			c.setRGB.apply(c, color);
		else
			c.setRGB(color.r, color.g, color.b);
	},
	build: function() {
		var oz = this.opts, v = oz.variety, cfg = core.config.ctzero,
			constructor = v.charAt(0).toUpperCase() + v.slice(1) + "Light";
		// distance: a point light's reach (0, the default: unlimited - and r98 doesn't fade it by
		// distance either, so a dim light faintly lights everything it faces). shadows: false for
		// none (eg a short-range glow, whose shadows nobody would see - a point light's cost six
		// renders a frame); with a distance, its shadow camera stops there too (it doesn't by default)
		this.thring = this.placer = (oz.variety == "point")
			? new THREE.PointLight(oz.color, oz.intensity, oz.distance, oz.decay)
			: new THREE[constructor](oz.color, oz.intensity);
		this.thring.visible = oz.active !== false;
		if (oz.variety != "ambient") {
			this.thring.castShadow = cfg.shadows && oz.shadows !== false;
			if (this.thring.castShadow && oz.distance && this.thring.shadow)
				this.thring.shadow.camera.far = oz.distance;
			this.thring.position.set.apply(this.thring.position, oz.position);
		}
		(oz.scene || oz.anchor).add(this.thring);
		this._.built();
	},
	init: function(opts) {
		this.opts = opts = CT.merge(this.opts, opts, {
			intensity: 1,
			color: 0xaaaaaa,
			variety: "directional" // or "ambient" or "point"
		});
	}
}, zero.core.Thing);