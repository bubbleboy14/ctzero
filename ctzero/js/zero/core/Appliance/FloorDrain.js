zero.core.Appliance.FloorDrain = CT.Class({
	CLASSNAME: "zero.core.Appliance.FloorDrain",
	powered: false,
	// a floor drain (a fixture): a round grate in the floor. NOTE: position is on the floor (its y: the floor's).
	// its sewer (opts.sewer - default "building": see Appliance.sewer()) backed up, it bubbles up - a murky spill
	// spreading round it, a stink (see Leaker.spill()), a gurgle now and then. draining again, its spill goes back
	// down it, slowly
	tick: function(dts) {
		if (!this.isReady()) return;
		const oz = this.opts;
		if ((this._checked = (this._checked || 0) + dts) > 1) {
			this._checked = 0;
			this._backed = zero.core.Appliance.backedUp(oz.sewer);
		}
		if (this._backed) {
			this.spill(oz.spillRate * dts);
			if (Date.now() > (this._gurgled || 0)) {
				this.sound("drip");
				this._gurgled = Date.now() + 2500 + Math.random() * 3000;
			}
		} else if (this.spilt && this.spilt.isReady() && this.spilt.group.scale.x > oz.dry)
			this.spilt.drip(-Math.min(oz.drainRate * dts, this.spilt.group.scale.x - oz.dry));
	},
	onremove: function() {
		this.unregTicker();
		this.unambient();
	},
	preassemble: function() {
		const oz = this.opts, pz = oz.parts, R = oz.radius, P2 = Math.PI / 2;
		pz.push({
			name: "rim",
			torusGeometry: [R, 1, 6, 24],
			position: [0, 0.4, 0],
			rotation: [P2, 0, 0],
			material: oz.iron
		});
		pz.push({
			name: "hole", // (dark - down there)
			circleGeometry: R,
			circleSegs: 24,
			position: [0, 0.2, 0],
			rotation: [-P2, 0, 0],
			material: { color: 0x080706 }
		});
		[-3, -1.5, 0, 1.5, 3].forEach((k, i) => pz.push({ // (the grate's bars)
			name: "bar" + i,
			boxGeometry: [0.8, 0.6, 2 * Math.sqrt(R * R - k * k * R * R / 16)],
			position: [k * R / 4, 0.4, 0],
			material: oz.iron
		}));
	},
	init: function(opts) {
		this.opts = CT.merge(opts, {
			radius: 6,
			leaky: false, // (no drip puddle - just its spill: see Leaker)
			spillAt: [0, 0, 0],
			spillRate: 0.05, // (its spill's spread, a second, backed up)
			drainRate: 0.02, // (... and going back down)
			maxSpill: 6,
			dry: 0.02,
			iron: { color: 0x2a2826, shininess: 30 },
			audroot: "zero.core.Appliance"
		}, this.opts);
		this.onReady(this.regTicker);
	}
}, zero.core.Appliance.Leaker);
