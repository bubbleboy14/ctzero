zero.core.Hair = CT.Class({
	CLASSNAME: "zero.core.Hair",
	preassemble: function() {
		var oz = this.opts, r = oz.range;
		if (!oz.density) {
			this.count = 0;
			return;
		}
		var mat = this.material = this.getMaterial(oz.strand.material),
			space = r * 2 / oz.density,
			pz = oz.parts, c = oz.coverage,
			xr = r * c[0], zr = r * c[1],
			shift = oz.shift, i = 0, x, z,
			offx = oz.offx, offz = oz.offz;
		if (oz.strands) { // (its own strands, each placed - and whatever else it has its own of - not a
			// patch of them: eg whiskers)
			oz.strands.forEach((st, i) => pz.push(CT.merge(st, oz.strand, {
				thing: "Strand",
				name: "strand" + i,
				matinstance: mat
			})));
			this.count = oz.strands.length;
			return;
		}
		for (x = offx - xr; x <= offx + xr; x += space) {
			for (z = offz - zr; z <= offz + zr; z += space) {
				pz.push(CT.merge(oz.strand, {
					thing: "Strand",
					name: "strand" + i,
					rotation: [x, 0, z],
					matinstance: mat
				}));
				i += 1;
			}
		}
		this.count = i;
	},
	_pass: function(func, a1, a2, start, end) {
		var i, parts = this.parts;
		start = start || 0;
		end = end || this.count;
		for (i = start; i < end; i++)
			parts[i][func](a1, a2);
	},
	tickBatch: function() {
		var zcu = zero.core.util, rate = zcu.tickRate() / 8,
			max = Math.min(this.count, this.cur + parseInt(this.count * rate));
		this._pass("tick", zcu.dts, null, this.cur, max);
		this.cur = (max == this.count) ? 0 : max;
	},
	tick: function() {
		var zcu = zero.core.util, r = Math.max(1, Math.min(zcu.freshtix / 8, 20));
		zcu.shouldSkip(false, r) || this.tickBatch();
	},
	vizbit: function() {
		return this.strand0 && this.strand0.seg0.thring;
	},
	// too short for strands (opts.overgrow, with opts.fur): it's fur, on a patch of the head itself (it can have
	// strands too, in the same color - eg a handlebar mustache's tips)
	setColor: function(col) {
		var oz = this.opts;
		if (this.material)
			this.material.color = new THREE.Color(col);
		if (oz.overgrow) {
			oz.material = CT.merge({ color: col }, oz.material);
			zero.core.fur.grow(this);
		}
	},
	onready: function() {
		var oz = this.opts;
		if (this.removed) // (swapped out before it was even built - which just put it back)
			return (oz.anchor || oz.scene).remove(this.outerGroup());
		oz.overgrow && zero.core.fur.grow(this);
	},
	init: function(opts) {
		this.opts = opts = CT.merge(opts, {
			density: 6,
			coverage: [1, 1],
			range: Math.PI * 2 / 5,
			offx: -Math.PI / 8,
			offz: 0,
			position: [0, 10, 4]
		}, this.opts);
		if (opts.overgrow)
			opts.material = CT.merge(opts.material, { color: opts.fur.color });
		if (opts.repart)
			opts.parts = zero.base.body.hair[opts.name].parts;
		this.cur = 0;
		this.isCustom = !opts.noTick; // for tick
		this.frustBit = this.parent;
	}
}, zero.core.Thing);