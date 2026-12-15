zero.core.Appliance.Drip = CT.Class({
	CLASSNAME: "zero.core.Appliance.Drip",
	powered: false,
	// a leak in the ceiling (eg seeping through a slab - a fixture: see Room._fixtures): position is
	// the spot on the ceiling (its underside), where a dark wet stain spreads - and a bead of water
	// swells (swell seconds), lets go, and falls (fall: down to the floor), into a puddle there (see
	// Leaker - it grows, a little each drop - up to maxPuddle - and mopping it just buys some time).
	// every drip.rate (to twice that) ms. (out of reach: no fixing it with a wrench)
	drip: function() { // (a new bead - see tick())
		if (this.removed) return;
		if (!this.watered()) // (it's the plumbing overhead - its main's shut: dry, for now)
			return this.dripper = setTimeout(this.drip, this.opts.drip.rate);
		this._phase = "swell";
		this._t = 0;
	},
	// (the bead, landed) the puddle grows, and the next one starts in a while
	splash: function() {
		const oz = this.opts, droz = oz.drip, pud = this.puddle;
		this.sound("drip");
		pud && pud.isReady() && pud.group.scale.x < oz.maxPuddle
			&& pud.drip(Math.min(droz.size, oz.maxPuddle - pud.group.scale.x));
		this.dripper = setTimeout(this.drip, droz.rate + CT.data.random(droz.rate, true));
	},
	tick: function(dts) {
		if (!this.isReady() || !this._phase) return;
		const oz = this.opts, g = this.bead.group;
		this._t += dts;
		if (this._phase == "swell") { // (hanging there, getting heavier)
			const k = Math.min(1, this._t / oz.swell);
			g.visible = true;
			g.position.y = -0.5 - k;
			g.scale.set(0.3 + 0.7 * k, 0.3 + 1.1 * k, 0.3 + 0.7 * k);
			if (k == 1) {
				this._phase = "fall";
				this._t = 0;
			}
		} else { // (falling)
			g.position.y = -1.5 - 490 * this._t * this._t; // (gravity - ~980 units/s/s)
			if (g.position.y <= -oz.fall) {
				g.visible = false;
				delete this._phase;
				this.splash();
			}
		}
	},
	// (Leaker's puddle - not under its bounds, as Leaker would have it: down on the floor)
	onready: function() {
		const oz = this.opts, r = zero.core.current.room, p = this.position();
		this.bead.group.visible = false;
		this.regTicker();
		if (!this.leaks()) return;
		this.puddle = r.addObject(CT.merge(oz.puddle, {
			thing: "Puddle",
			name: this.name + "_puddle",
			kind: "puddle", // (the room's puddle{} - eg for mopping: see Item.mop())
			secondary: true,
			position: [p.x, p.y - oz.fall, p.z]
		}));
		this.puddle.onReady(this.drip);
	},
	onremove: function() {
		clearTimeout(this.dripper);
		this.unregTicker();
		this.unambient();
	},
	preassemble: function() {
		const oz = this.opts, pz = oz.parts;
		pz.push({ // the wet stain, on the ceiling - dark, damp, a little glossy
			name: "stain",
			cylinderGeometry: [oz.stain, oz.stain, 0.3, 20],
			position: [0, -0.2, 0],
			material: { color: 0x26261e, shininess: 60, specular: 0x333333, transparent: true, opacity: 0.55, depthWrite: false }
		});
		pz.push({ // a mineral nub, in the middle of it, where the drops form
			name: "nub",
			coneGeometry: 1.2,
			geoRadialSegs: 6,
			rotation: [Math.PI, 0, 0],
			position: [0, -1.2, 0],
			material: { color: 0xa8a296, shininess: 30 }
		});
		pz.push({ // the bead - it swells, then falls (see tick())
			name: "bead",
			sphereGeometry: 0.9,
			sphereSegs: 8,
			position: [0, -1.5, 0],
			material: { color: 0xc8dce8, shininess: 140, specular: 0xffffff, transparent: true, opacity: 0.75 }
		});
	},
	init: function(opts) {
		this.opts = CT.merge(opts, {
			fall: 150, // (to the floor)
			stain: 10, // (its radius)
			swell: 1.8, // (seconds)
			maxPuddle: 2.5, // (its puddle's scale - its radius: puddle.halfSphere times that)
			puddle: {
				halfSphere: 20,
				scale: [0.4, 0.05, 0.4]
			},
			drip: {
				rate: 3500,
				size: 0.02
			},
			audroot: "zero.core.Appliance"
		}, this.opts);
	}
}, zero.core.Appliance.Leaker);
