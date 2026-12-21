zero.core.Appliance.Leaker = CT.Class({
	CLASSNAME: "zero.core.Appliance.Leaker",
	drip: function() {
		const droz = this.opts.drip, dry = zero.core.Appliance.plumbed.includes(this.opts.kind) && !this.watered();
		if (this.removed) return;
		if (!dry) { // (a plumbing leak, its water main shut: no drips - see Appliance.WaterMain)
			this.sound("drip");
			this.puddle.drip(droz.size);
		}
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
		zero.core.Appliance.Leaker.fixed[this.stateKey()] = true;
		this.sound("lever");
		return true;
	},
	isFixed: function() {
		return !!zero.core.Appliance.Leaker.fixed[this.stateKey()];
	},
	// how it's draining (see Appliance.sewer): "backed" (its sewer's full - its ejector's not keeping up: see
	// Appliance.Ejector - nothing goes down, anywhere on it), "clogged" or "slow" (opts.clog - till it's plunged: see
	// unclog()), "slow" too for a kitchen sink whose sewer's grease trap's full (see greasy()) - or null: fine
	drainage: function() {
		const zca = zero.core.Appliance, oz = this.opts;
		if (!zca.plumbed.includes(oz.kind)) return null;
		if (zca.backedUp(oz.sewer)) return "backed";
		return this.clog() || ((this.greasy() && zca.sewer(oz.sewer).grease >= 1) ? "slow" : null);
	},
	clog: function() {
		return zero.core.Appliance.Leaker.unclogged[this.stateKey()] ? null : (this.opts.clog || null);
	},
	greasy: function() { // (a kitchen sink - or opts.greasy)
		const oz = this.opts;
		return ("greasy" in oz) ? oz.greasy : (oz.variety == "kitchen" || oz.style == "counter");
	},
	// plunged (see Item.plunge()): a clog's gone - for the session (see Leaker.unclogged). false: it wasn't clogged
	unclog: function() {
		if (!this.clog()) return false;
		zero.core.Appliance.Leaker.unclogged[this.stateKey()] = true;
		this.sound("flush"); // (a gulp: down it goes)
		this.onUnclog();
		return true;
	},
	onUnclog: function() {},
	// down the drain (amount: of its sewer's basin - see Appliance.drain()) - grease too, from a kitchen sink
	drained: function(amount) {
		zero.core.Appliance.drain(this.opts.sewer, amount, this.greasy() && amount * 2);
	},
	// spilling over (eg a toilet, backed up, flushed): its spill - a murky puddle, out front (opts.spillAt: from its
	// center) - spreads (up to opts.maxSpill), and the first time, a stink rises off it. (defaults here, not in
	// init(): a subclass's own would lose to them - see zero.core.Thing's opts merge order)
	spill: function(amount) {
		const r = zero.core.current.room, oz = CT.merge(this.opts, {
			spillAt: [0, 0, 26],
			maxSpill: 4,
			spillLook: {
				halfSphere: 30,
				vstrip: false, // (not clear water - see Puddle)
				material: { color: 0x5e5236, shininess: 110, specular: 0x665533 } // (sewage)
			}
		});
		if (!r) return;
		if (!this.spilt) {
			this.group.updateMatrixWorld(true);
			const p = this.group.localToWorld(new THREE.Vector3(...oz.spillAt)), y = this.getBounds().min.y;
			this.spilt = r.addObject(CT.merge(oz.spillLook, {
				thing: "Puddle",
				name: this.name + "_spill",
				kind: "puddle", // (mop it up - see Item.mop())
				secondary: true,
				scale: [amount, 0.05, amount],
				position: [p.x, y, p.z]
			}));
			this.stank = r.addObject({
				thing: "Particles",
				preset: "stink",
				name: this.name + "_stink",
				kind: "stink",
				secondary: true,
				position: [p.x, y + 12, p.z]
			});
			return;
		}
		const pud = this.spilt;
		pud.isReady() && pud.group.scale.x < oz.maxSpill && pud.drip(Math.min(amount, oz.maxSpill - pud.group.scale.x));
	},
	// (its puddle - under it, or under opts.leakAt: [x, y, z], from its center - eg out front)
	onready: function() {
		if (!this.leaks()) return;
		const la = this.opts.leakAt, r = zero.core.current.room,
			p = la ? (this.group.updateMatrixWorld(true), this.group.localToWorld(new THREE.Vector3(...la))) : this.position();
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

// leaks fixed (see fixLeak()) this session - stateKey() -> true
zero.core.Appliance.Leaker.fixed = {};
// clogs plunged this session (see unclog()) - stateKey() -> true
zero.core.Appliance.Leaker.unclogged = {};
