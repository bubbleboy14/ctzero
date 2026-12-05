zero.core.Energy = CT.Class({
	CLASSNAME: "zero.core.Energy",
	_: {
		mults: {}
	},
	getMult: function(variety) {
		return this._.mults[variety];
	},
	setMult: function(variety, val) {
		this._.mults[variety] = val;
	},
	// named scales on a prop, on top of its mult - each its own, so they stack, and come and go
	// without stepping on each other (eg "frozen": a boss's ice orb slowing you - see
	// vu.game.Player.freeze() - while exert() keeps setting the k mult). null removes one
	setScale: function(prop, name, val) {
		const sz = this.scales = this.scales || {}, pz = sz[prop] = sz[prop] || {};
		if (val == null)
			delete pz[name];
		else
			pz[name] = val;
	},
	set: function(prop, val) {
		const pz = this.scales && this.scales[prop];
		let k = val * this._.mults[prop], n;
		for (n in pz)
			k *= pz[n];
		this[prop] = k;
	},
	reset: function(prop, mult) {
		this.set(prop, this.opts[prop] * (mult || 1));
	},
	init: function(opts) {
		this.opts = opts = CT.merge(opts, {
			k: 1,
			damp: 1,
			kMult: 1,
			dampMult: 1,
			targetMult: 1,
			reschedMult: 1
		});
		this.k = opts.k;
		this.damp = opts.damp;
		var mz = this._.mults;
		mz.k = opts.kMult;
		mz.damp = opts.dampMult;
		mz.target = opts.targetMult;
		mz.resched = opts.reschedMult;
	}
});