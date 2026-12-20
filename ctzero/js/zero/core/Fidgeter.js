// a person's fidgets (see zero.base.fidgets): little idle motions - every so often (wait()), one,
// if they're idle (fidgetable()) and not opted out (their opts.fidgety: false). made by Person
// (its fidgeter - see Person.fidget(), unfidget(): it cuts one short as a gesture or dance starts)
zero.core.Fidgeter = CT.Class({
	CLASSNAME: "zero.core.Fidgeter",
	start: function() {
		this.timer = setTimeout(this.tick, this.wait());
	},
	stop: function() {
		clearTimeout(this.timer);
		this.unfidget();
	},
	tick: function() {
		const bod = this.person.body;
		if (!bod || bod.removed) return;
		this.fidgetable() && this.fidget();
		this.timer = setTimeout(this.tick, this.wait());
	},
	wait: function() { // (ms till the next one - see zero.base.fidgets.interval)
		const iv = zero.base.fidgets.interval;
		return iv[0] + Math.random() * (iv[1] - iv[0]);
	},
	// idle: not moving (walking, running, riding, crawling - dancing), not lying down, not doing a
	// gesture (but sitting - or just stood back up)
	fidgetable: function() {
		const per = this.person, bod = per.body, ag = per.activeGesture;
		return !!bod && !!bod.torso && !bod.removed && // (torso: it's assembled)
			 per.opts.fidgety !== false && !per.activeDance && !bod.moving
			&& !per.running && !bod.riding && !bod.lying && !bod.crawling
			&& (!ag || ag == "sit" || ag == "upright");
	},
	// one that fits their posture (and hands - see sides()), at random, by weight
	pick: function() {
		const zbf = zero.base.fidgets, bod = this.person.body,
			posture = (bod && bod.sitting) ? "sit" : "stand",
			fits = Object.keys(zbf.fidgets).filter(n => (zbf.fidgets[n].where || ["stand"]).includes(posture)
				&& this.sides(zbf.fidgets[n]).length);
		let total = 0, roll;
		fits.forEach(n => total += zbf.fidgets[n].weight || 1);
		roll = Math.random() * total;
		return fits.find(n => (roll -= zbf.fidgets[n].weight || 1) < 0);
	},
	// the sides a fidget can be done on - an arm one: a free hand's (not holding anything)
	sides: function(fz) {
		const usesArm = fz.steps.some(st => st.pose && ((st.pose.side && st.pose.side.arm)
				|| (st.pose.other && st.pose.other.arm))),
			free = ["left", "right"].filter(s => !usesArm || !this.person.held(s));
		if (fz.side == "both")
			return free.length == 2 ? ["right"] : [];
		return free;
	},
	// a fidget (name - else one that fits: see pick()), done now. (named: no matter what they're
	// doing - eg from the console - and it stops when it's done; otherwise it stops early if they
	// stop being idle.) done: it eases back - the joints it moved, zeroed
	fidget: function(name) {
		const zbf = zero.base.fidgets, forced = !!name;
		if (!this.person.body || this.current) return;
		name = name || this.pick();
		const fz = zbf.fidgets[name];
		if (!fz) return this.log("fidget(): no such fidget:", name);
		const side = (fz.side == "either") ? CT.data.choice(this.sides(fz)) : "right";
		if (!side) return this.log("fidget(): no free hand for", name);
		this.current = { name: name, forced: forced, touched: {}, i: 0, steps: this.steps(fz, side) };
		this.step();
	},
	step: function() {
		const f = this.current, bod = this.person.body;
		if (!f) return;
		if (f.i >= f.steps.length || !bod || (!f.forced && !this.fidgetable()))
			return this.unfidget();
		const st = f.steps[f.i++];
		bod.move(st.gest);
		this.touch(st.gest, f.touched);
		f.timer = setTimeout(this.step, st.ms);
	},
	unfidget: function() { // (stops one, easing back - see fidget())
		const f = this.current, bod = this.person.body;
		if (!f) return;
		clearTimeout(f.timer);
		delete this.current;
		bod && !bod.removed && this.person.ungesture(f.touched);
	},
	// (every joint a fidget's moved, so far - a deep union, its values 0: what unfidget() resets.
	// not util.mergeBit(): that replaces whole branches, dropping earlier steps' joints)
	touch: function(src, dst) {
		for (const k in src) {
			if (typeof src[k] == "number")
				dst[k] = 0;
			else {
				dst[k] = dst[k] || {};
				this.touch(src[k], dst[k]);
			}
		}
	},
	// a fidget's steps (see zero.base.fidgets), done on side: each a gesture (mirrored for the left -
	// sides swapped, the mirror dims negated), its values picked (ranges: alternating on repeats,
	// else random) and jittered, and how long it's held (ms)
	steps: function(fz, side) {
		const zbf = zero.base.fidgets, jit = ("jitter" in fz) ? fz.jitter : zbf.jitter,
			mir = side == "left", other = mir ? "right" : "left", steps = [],
			rand = r => Array.isArray(r) ? r[0] + Math.random() * (r[1] - r[0]) : r,
			pick = (v, k) => Array.isArray(v) ? ((k === undefined) ? rand(v) : v[k % 2]) : v,
			// (flip: the dims negated - mirrored, for the left: by part - an arm's, a leg's, the spine's
			// differ - see zero.base.fidgets.mirror. a side's { arm, leg, hand }: each its own)
			build = function(src, flip, k) {
				const o = {};
				for (const key in src) {
					const v = src[key];
					if (v && typeof v == "object" && !Array.isArray(v))
						o[key] = build(v, (flip && zbf.mirror[key]) ? zbf.mirror[key] : flip, k);
					else {
						const n = pick(v, k) * (1 + (Math.random() * 2 - 1) * jit);
						o[key] = (flip && flip.includes(key)) ? -n : n;
					}
				}
				return o;
			},
			limbs = [], spine = zbf.mirror.spine, // (limbs: a placeholder - each part picks its own: see build())
			gest = function(pose, k) {
				const g = {};
				if (pose.side) {
					if (fz.side == "both") {
						g.right = build(pose.side, null, k);
						g.left = build(pose.side, limbs, k);
					} else
						g[side] = build(pose.side, mir && limbs, k);
				}
				pose.other && (g[other] = build(pose.other, mir && limbs, k));
				pose.spine && (g.spine = build(pose.spine, mir && spine, k));
				pose.body && (g.body = build(pose.body, mir && spine, k));
				return g;
			};
		fz.steps.forEach(st => {
			const reps = Array.isArray(st.repeat) ? Math.round(rand(st.repeat)) : (st.repeat || 1);
			for (let k = 0; k < reps; k++)
				steps.push({ gest: this.clamp(gest(st.pose || {}, st.repeat ? k : undefined)), ms: rand(st.ms) || 500 });
		});
		return steps;
	},
	// (a fidget's gesture) within the joints' limits - its jitter pushed values at a limit past it.
	// arms, legs: zero.base.aspects (the left's z limits flipped, as the rig does - see
	// Skeleton.shouldReverse()); the spine: zero.base.joints
	clamp: function(g) {
		const zb = zero.base, clamp = (o, lims, left) => {
			for (const d in o) {
				const L = lims && lims[d];
				if (!L || L.unbounded) continue;
				const lo = (left && d == "z") ? -L.max : L.min, hi = (left && d == "z") ? -L.min : L.max;
				o[d] = Math.max(lo, Math.min(hi, o[d]));
			}
		};
		let sl = zb.fidgets._spineLimits;
		if (!sl) {
			sl = zb.fidgets._spineLimits = {};
			zb.joints().forEach(j => sl[j.name] = j.rotation);
		}
		for (const side of ["left", "right"])
			for (const sub in (g[side] || {}))
				for (const part in g[side][sub])
					clamp(g[side][sub][part], zb.aspects[sub] && zb.aspects[sub][part], side == "left");
		for (const part in (g.spine || {}))
			clamp(g.spine[part], sl[part]);
		return g;
	},
	init: function(opts) {
		this.opts = opts;
		this.person = opts.person;
		this.start();
	}
});
