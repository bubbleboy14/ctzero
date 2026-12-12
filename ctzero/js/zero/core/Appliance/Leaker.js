zero.core.Appliance.Leaker = CT.Class({
	CLASSNAME: "zero.core.Appliance.Leaker",
	drip: function() {
		const droz = this.opts.drip;
		this.sound("drip");
		this.puddle.drip(droz.size);
		this.dripper = setTimeout(this.drip,
			droz.rate + CT.data.random(droz.rate, true));
	},
	// no dripping (and no puddle) if this one's opts.leaky is false, or its room's (its
	// environment's) leaks is - eg a fancy place, where the plumbing works
	leaks: function() {
		const r = zero.core.current.room;
		return this.opts.leaky !== false && !(r && r.opts.leaks === false);
	},
	onready: function() {
		if (!this.leaks()) return;
		const p = this.position(), r = zero.core.current.room;
		this.puddle = r.addObject(CT.merge(this.opts.puddle, {
			thing: "Puddle",
			name: this.name + "_puddle",
			kind: "puddle", // (the room's puddle{} - eg for mopping: see Item.mop())
			secondary: true,
			position: [p.x, this.getBounds().min.y, p.z]
		}));
		this.puddle.onReady(this.drip);
	},
	onremove: function() {
		this.unplug();
		this.unambient();
		clearTimeout(this.dripper);
	},
	init: function(opts) {
		this.opts = CT.merge(opts, {
			puddle: {
				halfSphere: 30
			},
			drip: {
				rate: 5000,
				size: 0.01
			}
		}, this.opts);
	}
}, zero.core.Appliance);