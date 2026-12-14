// a chain - wrapped (twice) around a gate's latch edge (local +x: its door's far side from the
// hinge - see Appliance.Gate) and the post past it, padlocked, out front (+z): the gate's blocked
// (see Thing.blocked(): Gate.open() won't, it just rattles) till it's unlocked - with a key (see
// Item.unlock(): the key's head at the padlock). then the shackle pops, and the chain drops to the
// floor. a gate with opts.block "chain" (or { variety: "chain", ... } - see Chain.part()) gets
// one of these as its "block" part (see Thing.blockade()) - a portal can have one too (across
// its middle).
// opts:
// - fits: the key that opens it (a zero.base.items name - eg "padlock key"; default: any key)
// - at: its height (from the gate's center - default: ~75 off the floor, for a gate that's on it -
//   a thrust's height: see harness/pose/held.js)
// - key: what it's remembered by (unlocked, for the session - see Chain.unlocked): room:gate
zero.core.Chain = CT.Class({
	CLASSNAME: "zero.core.Chain",
	preassemble: function() {
		const oz = this.opts, th = oz.thickness, cx = oz.width / 2 + 2, rx = 7, rz = th / 2 + 3,
			n = 14, links = [], steel = oz.steel, brass = oz.brass;
		[0, 4.5].forEach((dy, w) => { // two wraps - a loop of links each, round the edge and the post
			for (let i = 0; i < n; i++) {
				const a = (i + w * 0.5) * 2 * Math.PI / n,
					tx = -rx * Math.sin(a), tz = rz * Math.cos(a); // (the loop's tangent there)
				links.push({
					name: "link" + w + "_" + i,
					torusGeometry: [1.7, 0.45, 5, 10],
					position: [cx + rx * Math.cos(a), dy + (i % 2) * 0.4, rz * Math.sin(a)],
					rotation: i % 2 ? [Math.PI / 2, 0, Math.atan2(tz, tx)] : [0, -Math.atan2(tz, tx), 0],
					material: steel
				});
			}
		});
		[0, 1].forEach(i => links.push({ // the tail, down to the padlock
			name: "tail" + i,
			torusGeometry: [1.7, 0.45, 5, 10],
			position: [cx, -2.5 - i * 3, rz + 0.6],
			rotation: [0, i % 2 ? Math.PI / 2 : 0, Math.PI / 2],
			material: steel
		}));
		oz.parts.push({
			name: "wrap",
			position: [0, oz.at, 0],
			parts: links.concat([{
				name: "padlock",
				position: [cx, -13, rz + 1.2],
				parts: [{
					name: "body",
					boxGeometry: [6, 6.5, 2.6],
					material: brass
				}, {
					name: "keyhole",
					boxGeometry: [0.7, 1.8, 0.2],
					position: [0, -1, 1.35],
					material: { color: 0x111111 }
				}, {
					name: "shackle", // (it pops up, unlocked - see unlock())
					position: [0, 3.25, 0],
					parts: [{
						name: "hoop",
						torusGeometry: [2, 0.55, 6, 12, Math.PI],
						material: steel
					}]
				}]
			}])
		});
	},
	unlocked: function() {
		return !!zero.core.Chain.unlocked[this.opts.key];
	},
	blocking: function() {
		return !this.unlocked();
	},
	// is pos (eg a key's head) at the padlock?
	hits: function(pos) {
		const pl = this.isReady() && this.wrap && this.wrap.padlock;
		return !!pl && pl.position(null, true).distanceTo(pos) < this.opts.reach;
	},
	// a key (its name - eg "padlock key"): if it fits (see opts.fits), it's unlocked - the shackle
	// pops, and the chain drops (a moment later). returns "open" (unlocked), "wrong" (it doesn't
	// fit), or false (it's open already)
	unlock: function(name) {
		const oz = this.opts, zc = zero.core;
		if (this.unlocked()) return false;
		this.sfx(zc.Appliance.audio.click);
		if (oz.fits && name != oz.fits) return "wrong";
		zc.Chain.unlocked[oz.key] = true;
		const sh = this.wrap.padlock.shackle.group;
		sh.position.y += 2.5;
		sh.rotation.y = 0.8;
		setTimeout(this.drop, 500);
		return "open";
	},
	// where it lies (its wrap's local y): on whatever's under it - a heap at the gate's foot
	landing: function() {
		this.group.updateWorldMatrix(true, true); // (its gate's placement too - eg on a return visit, just built)
		const g = this.wrap.group, wp = g.getWorldPosition(new THREE.Vector3()),
			fy = zero.core.current.room.getPeak(wp, { x: 1, y: 1, z: 1 });
		wp.y = fy;
		return this.group.worldToLocal(wp).y + 1;
	},
	drop: function() {
		if (this.removed) return;
		const g = this.wrap.group, y0 = g.position.y, y1 = this.landing(), zcu = zero.core.util;
		let t = 0;
		const fall = dts => {
			if (this.removed) return zcu.untick(fall);
			t = Math.min(1, t + dts / 0.4);
			g.position.y = y0 + (y1 - y0) * t * t;
			g.position.z = t * 8; // (out from the gate a little)
			if (t < 1) return;
			zcu.untick(fall);
			this.sfx(zero.core.Person.audio.thud);
		};
		zcu.ontick(fall);
	},
	// (built) unlocked earlier this session: on the floor, the shackle open
	settle: function() {
		if (!this.unlocked()) return;
		const g = this.wrap.group, sh = this.wrap.padlock.shackle.group;
		sh.position.y += 2.5;
		sh.rotation.y = 0.8;
		g.position.y = this.landing();
		g.position.z = 8;
	},
	// someone tried it, locked (see Gate.open()): the padlock jiggles, the chain clinks
	rattle: function() {
		const pl = this.isReady() && this.wrap && this.wrap.padlock;
		if (!pl) return;
		this.sfx(zero.core.Appliance.audio.click);
		[0, 90, 180].forEach((ms, i) => setTimeout(() => {
			pl.group.rotation.z = i == 2 ? 0 : (i ? -0.25 : 0.25);
		}, ms));
	},
	blockedSay: function() {
		return ["it's padlocked", "it's chained shut", "i need a key", "locked tight"];
	},
	init: function(opts) {
		this.opts = opts = CT.merge(opts, {
			width: 100,
			height: 100,
			thickness: 10,
			reach: 22,
			steel: { color: 0x8a8c8e, shininess: 90, specular: 0x666666 },
			brass: { color: 0xb8913a, shininess: 100, specular: 0xffe6a0 },
			key: "chain"
		}, this.opts);
		if (!("at" in opts)) // (its padlock ~75 up: a key's head, thrust - for a gate on the floor)
			opts.at = 88 - opts.height / 2;
		this.onReady(this.settle);
	}
}, zero.core.Thing);

zero.core.Chain.unlocked = {}; // unlocked this session: key -> true

// a gate's (or a portal's) block part (see Thing.blockade()): go - its opts (block: "chain" or {
// variety: "chain", fits, at, key })
zero.core.Chain.part = function(go) {
	const b = typeof go.block == "string" ? { variety: go.block } : go.block,
		gate = go.kind == "gate", pg = Array.isArray(go.planeGeometry) ? go.planeGeometry : [80, 80],
		r = zero.core.current.room;
	return CT.merge(b, {
		name: "block",
		thing: "Chain",
		width: gate ? (go.width || 100) : pg[0],
		height: gate ? (go.height || 100) : pg[1],
		thickness: gate ? (go.thickness || 10) : 2,
		key: (r && r.name) + ":" + go.name
	});
};
