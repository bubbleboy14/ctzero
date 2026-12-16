zero.core.Appliance.Gate = CT.Class({
	CLASSNAME: "zero.core.Appliance.Gate",
	sliders: {
		swing: {
			rotation: {
				y: -Math.PI / 2
			},
			position: {
				z: 50,
				x: -50
			}
		},
		slide: {
			position: {
				x: -100
			}
		},
		squish: {
			scale: {
				x: 0.1
			},
			position: {
				x: -45
			}
		}
	},
	// a cycle is: open, hold (opts.wait), close - but hold open while anyone's in the
	// doorway, rechecking every opts.recheck ms. for the whole cycle the gate is
	// passable (see overlaps()), so nobody gets trapped by bounds landing on them - the
	// open door's when it finishes swinging, or the closed door's if it closes on you.
	// bounds are refreshed (door closed) at the start of each cycle and once it's closed
	// again, so this.bounds is the closed-door box throughout - which is exactly what the
	// doorway check wants. (elevator gates ride along with their elevator, hence the
	// refresh at cycle start rather than trusting bounds from the last floor)
	do: function(order, cb) {
		if (this.powered && !this.power) return this.log("do(", order, ") aborted - no power!");
		if (this._inUse) return this.log("do(", order, ") aborted - already in use");
		const oz = this.opts, door = this.door, tars = this.sliders[order], back = {};
		for (let kind in tars) {
			back[kind] = {};
			for (let dim in tars[kind])
				back[kind][dim] = door.placer[kind][dim];
		}
		this._.setBounds();
		this._inUse = true;
		this.sound(order);
		door.slides(tars, () => {
			cb && cb();
			setTimeout(() => this.close(back), oz.wait);
		}, oz.duration);
	},
	close: function(back) {
		const oz = this.opts;
		if (this.occupied())
			return setTimeout(() => this.close(back), oz.recheck);
		this.door.slides(back, () => setTimeout(() => {
			this._.setBounds();
			this._inUse = false;
		}, 200), oz.duration); // 200ms like simpleBound(), so the closed door's matrices are current
	},
	occupied: function() { // anyone in the (closed) doorway?
		const pz = zero.core.current.people, solid = zero.core.Appliance.prototype.overlaps;
		let p, bod;
		for (p in pz) {
			bod = pz[p].body;
			if (bod && bod.radii && solid.call(this,
				zero.core.util.posser(bod.placer.position), bod.radii, true))
				return true;
		}
		return false;
	},
	overlaps: function(pos, radii, checkY) { // passable while opening/open/closing
		return !this._inUse && zero.core.Appliance.prototype.overlaps.call(this, pos, radii, checkY);
	},
	open: function(cb) {
		if (this.concealed()) // (behind something - see Thing.concealed(): you can't get at it)
			return zero.core.current.person && zero.core.current.person.sayone(["something's in the way",
				"i can't get at it", "there's something in front of it"]);
		if (this.blocked()) { // (eg chained shut - see Thing.blockade(), zero.core.Chain)
			this.block.rattle && this.block.rattle();
			const per = zero.core.current.person;
			return per && per.sayone(this.block.blockedSay());
		}
		this.do(this.opts.opener, cb);
	},
	setSliders: function() {
		const oz = this.opts, sz = this.sliders, w = oz.width, sp = w / 2,
			swip = sz.swing.position, slip = sz.slide.position, squip = sz.squish.position;
		slip.x = -w;
		swip.z = sp;
		swip.x = -sp;
		squip.x = w / 20 - sp;
	},
	preassemble: function() {
		const oz = this.opts, roz = zero.core.current.room.opts;
		oz.parts.push(CT.merge(oz.door, {
			name: "door",
			castShadow: roz.shadows,
			receiveShadow: roz.shadows,
			boxGeometry: [oz.width, oz.height, oz.thickness]
		}));
	},
	init: function(opts) {
		this.opts = CT.merge(opts, this.opts, {
			width: 100,
			height: 100,
			thickness: 10,
			opener: "swing",
			duration: 1000, // ms per swing/slide
			wait: 5000, // ms held open before trying to close
			recheck: 500 // ms between doorway checks while someone's in the way
		});
		this.setSliders();
	}
}, zero.core.Appliance);