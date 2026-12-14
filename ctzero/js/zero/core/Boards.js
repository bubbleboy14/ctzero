// boards - planks nailed over a portal (a door, a hole in the wall...): it's blocked (see
// Thing.blocked() - vu.portal.check() won't let you through) till they're all knocked off - with a
// hammer (see Item.hammer(): a plank takes a couple of whacks - the first loosens it - then it drops
// to the floor). a portal with opts.block ("boards", or { variety: "boards", ... } - see
// Boards.part()) gets one of these as its "block" part. its planks run across the portal's face
// (local +z - the room side), the last one a diagonal brace, over the others.
// opts:
// - width, height: what's covered (default: the portal's planeGeometry - a little wider, 3/4 as tall)
// - planks: how many (default: one per ~18 of height, 4 or more)
// - back: the other side of the boards (eg the far end of a two-way door): the planks are seen
//   through the opening, set into it (narrower, darker - no nails), and they can't be knocked off
//   from here ("they're nailed on from the other side")
// - key: what the knocked-off planks are remembered (for the session - see Boards.knocked) by: a world
//   door's link (both its ends - see vu.build.world), else room:portal
zero.core.Boards = CT.Class({
	CLASSNAME: "zero.core.Boards",
	_colors: [0x9a7b55, 0x8c6d48, 0xa58560, 0x7e6444, 0x957650],
	preassemble: function() {
		const oz = this.opts, pz = oz.parts, n = oz.planks, W = oz.width, H = oz.height,
			back = oz.back, ph = oz.plankHeight, th = oz.thickness, rand = this.rand(0),
			nails = { color: 0x2a2826, shininess: 90, specular: 0x888888 };
		for (let i = 0; i < n; i++) {
			const r = this.rand(i + 1), diag = i == n - 1 && n > 2,
				y = diag ? 0 : -H / 2 + ph / 2 + (H - ph) * i / Math.max(1, n - 2) + (r() - 0.5) * 3,
				span = diag ? Math.hypot(W * 0.9, H * 0.7) : W * (0.92 + r() * 0.12),
				len = back ? span * 0.6 : span,
				rz = diag ? (rand() < 0.5 ? -1 : 1) * Math.atan2(H * 0.7, W * 0.9) : (r() - 0.5) * 0.14,
				c = this._colors[Math.floor(r() * this._colors.length)], plank = {
					name: "plank" + i,
					brace: diag,
					boxGeometry: [len, ph * (0.85 + r() * 0.3), th],
					texture: oz.texture,
					position: [(r() - 0.5) * 4, back ? y * 0.6 : y, back ? 0.4 : th / 2 + 0.3 + (diag ? th + 0.1 : i % 2 * 0.15)],
					rotation: [0, 0, rz],
					material: { color: back ? 0x3a2e22 : c, shininess: 8 },
					parts: []
				};
			back || [-1, 1].forEach((side, j) => plank.parts.push({ // its nails - a couple at each end
				name: "nail" + j,
				parts: [-1, 1].map((v, k) => ({
					name: "head" + k,
					cylinderGeometry: [0.55, 0.55, 0.4, 6],
					rotation: [Math.PI / 2, 0, 0],
					position: [side * (len / 2 - 3.5), v * ph * 0.22, th / 2 + 0.2],
					material: nails
				}))
			}));
			pz.push(plank);
		}
	},
	// a seeded random (by the planks' key and i) - so its boards look the same every time
	rand: function(i) {
		let s = 7, k = this.opts.key + i;
		for (let j = 0; j < k.length; j++)
			s = (s * 31 + k.charCodeAt(j)) % 2147483647;
		return function() {
			s = (s * 16807) % 2147483647;
			return (s - 1) / 2147483646;
		};
	},
	knocked: function() { // (planks knocked off - this session: i -> true)
		const kz = zero.core.Boards.knocked;
		kz[this.opts.key] = kz[this.opts.key] || {};
		return kz[this.opts.key];
	},
	up: function() { // the planks still nailed on
		const kz = this.knocked(), pz = [];
		for (let i = 0; i < this.opts.planks; i++)
			kz[i] || pz.push(this["plank" + i]);
		return pz;
	},
	blocking: function() {
		return !!this.up().length;
	},
	// is pos (eg a hammer's head) at the boards? (in front of them, over them - local: see
	// Item.hammer())
	hits: function(pos) {
		if (!this.isReady()) return false;
		const oz = this.opts, p = this.group.worldToLocal(pos.clone());
		return Math.abs(p.x) < oz.width / 2 + 8 && Math.abs(p.y) < oz.height / 2 + 8
			&& p.z > -6 && p.z < 30;
	},
	// a whack (a hammer's): the plank it's nearest - or the one that's coming off - loosens (it
	// tips out a little), else (loose already) drops. returns: "back" (from behind - can't),
	// "loose", "off" (one's off), "clear" (the last one's off - the portal's unblocked), or false
	// (nothing left)
	knock: function(pos) {
		const up = this.up(), p = pos && this.group.worldToLocal(pos.clone());
		if (!up.length) return false;
		if (this.opts.back) {
			this.sfx(zero.core.Person.audio.wood);
			return "back";
		}
		// the loose one - else the brace (it's over the rest), else the one nearest the whack
		let plank = up.filter(pl => pl._loose)[0] || up.filter(pl => pl.opts.brace)[0];
		if (!plank)
			plank = up.slice().sort((a, b) => p ? (Math.abs(a.group.position.y - p.y)
				- Math.abs(b.group.position.y - p.y)) : 0)[0];
		this.sfx(zero.core.Person.audio.wood);
		if (!plank._loose) {
			plank._loose = true;
			plank.group.position.z += 1.5;
			plank.group.rotation.z += (Math.random() - 0.5) * 0.25;
			plank.group.rotation.x -= 0.12;
			return "loose";
		}
		this.knocked()[plank.name.slice(5)] = true;
		this.drop(plank);
		return this.up().length ? "off" : "clear";
	},
	// where a knocked-off plank lies: on the floor (whatever's under it), out in front, crosswise-ish
	landing: function(plank, i) {
		this.group.updateWorldMatrix(true, true); // (its portal's placement too - eg just built)
		const r = this.rand("down" + i), g = plank.group, room = zero.core.current.room,
			out = new THREE.Vector3(g.position.x + (r() - 0.5) * 20, g.position.y, 10 + r() * 22),
			wp = this.group.localToWorld(out.clone()),
			fy = room.getPeak(wp, { x: 1, y: 1, z: 1 });
		wp.y = fy;
		out.y = this.group.worldToLocal(wp).y + this.opts.thickness / 2;
		return { position: out, rotation: [-Math.PI / 2, 0, (r() - 0.5) * 1.4] };
	},
	drop: function(plank) {
		const i = plank.name.slice(5), to = this.landing(plank, i), g = plank.group,
			from = g.position.clone(), rx = g.rotation.x, rz = g.rotation.z, dur = 0.55,
			zcu = zero.core.util;
		let t = 0;
		const fall = dts => {
			if (this.removed) return zcu.untick(fall);
			t = Math.min(1, t + dts / dur);
			g.position.set(from.x + (to.position.x - from.x) * t,
				from.y + (to.position.y - from.y) * t * t, from.z + (to.position.z - from.z) * t);
			g.rotation.x = rx + (to.rotation[0] - rx) * t;
			g.rotation.z = rz + (to.rotation[2] - rz) * t;
			if (t < 1) return;
			zcu.untick(fall);
			this.sfx(zero.core.Person.audio.thud);
		};
		zcu.ontick(fall);
	},
	// (built) planks knocked off earlier this session: on the floor (front) - or gone (back)
	settle: function() {
		const kz = this.knocked();
		for (let i = 0; i < this.opts.planks; i++) {
			if (!kz[i]) continue;
			const plank = this["plank" + i];
			if (this.opts.back)
				plank.hide();
			else {
				const to = this.landing(plank, i);
				plank.group.position.copy(to.position);
				plank.group.rotation.set(...to.rotation);
			}
		}
	},
	// what someone says, trying to go through (see vu.portal.check())
	blockedSay: function() {
		return this.opts.back ? ["it's boarded up", "it's boarded up from the other side",
			"someone boarded this up"] : ["it's boarded up", "i'll need to get these boards off",
			"boarded up tight", "if only i had a hammer"];
	},
	init: function(opts) {
		this.opts = opts = CT.merge(opts, {
			width: 80,
			height: 60,
			plankHeight: 11,
			thickness: 1.4,
			texture: "/maps/one/wood.jpg",
			key: "boards"
		}, this.opts);
		opts.planks = opts.planks || Math.max(4, Math.round(opts.height / 18));
		this.onReady(this.settle);
	}
}, zero.core.Thing);

zero.core.Boards.knocked = {}; // planks knocked off this session: key -> { i: true }

// a portal's (or a gate's) block part (see Thing.blockade()): pz - its opts (block: "boards" or {
// variety: "boards", width, height, planks, back, key }) - sized to its planeGeometry (a gate:
// width, height)
zero.core.Boards.part = function(pz) {
	const b = typeof pz.block == "string" ? { variety: pz.block } : pz.block,
		pg = Array.isArray(pz.planeGeometry) ? pz.planeGeometry : (pz.kind == "gate"
			? [pz.width || 100, pz.height || 100] : [80, 80]),
		r = zero.core.current.room, wd = pz.worldDoor;
	return CT.merge(b, {
		name: "block",
		thing: "Boards",
		position: [0, 0, pz.kind == "gate" ? (pz.thickness || 10) / 2 : 0], // (a gate's: on its door's face)
		width: pg[0] + 8,
		height: pg[1] * 0.75,
		// (both ends of a world door share theirs - its link: eg basement-splitroom.a -> basement-splitroom)
		key: wd ? wd.split(".")[0] : ((r && r.name) + ":" + pz.name)
	});
};
