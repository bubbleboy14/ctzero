zero.core.Appliance.Leaker = CT.Class({
	CLASSNAME: "zero.core.Appliance.Leaker",
	drip: function() {
		const droz = this.opts.drip;
		if (this.removed) return;
		this.sound("drip");
		this.puddle.drip(droz.size);
		this.dripper = setTimeout(this.drip,
			droz.rate + CT.data.random(droz.rate, true));
	},
	// no dripping (and no puddle) if this one's opts.leaky is false, or its room's (its
	// environment's) leaks is - eg a fancy place, where the plumbing works - or it's been fixed
	leaks: function() {
		const r = zero.core.current.room;
		return this.opts.leaky !== false && !(r && r.opts.leaks === false) && !this.isFixed();
	},
	leaking: function() { // (dripping now)
		return !!this.dripper;
	},
	// fixed (eg with a wrench - see Item.wrench()): no more drips - for the session (see
	// Leaker.fixed): come back and there's no puddle. (this one's puddle stays - mop it up)
	fixLeak: function() {
		if (!this.leaking()) return false;
		clearTimeout(this.dripper);
		delete this.dripper;
		zero.core.Appliance.Leaker.fixed[this.fixKey()] = true;
		this.sound("lever");
		return true;
	},
	fixKey: function() { // (its room's name and its own)
		const r = zero.core.current.room;
		return (r ? r.name : "") + ":" + this.name;
	},
	isFixed: function() {
		return !!zero.core.Appliance.Leaker.fixed[this.fixKey()];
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

// leaks fixed (see fixLeak()) this session - fixKey() -> true
zero.core.Appliance.Leaker.fixed = {};
