// a physics pile of simple shapes - rows x cols, layers high, dropped from its position. a preset
// (opts.variety - see zero.base.clutter: boxes, crates, rubble, trash) gives its looks (a
// material per piece, at random), its shapes and sizes, and its extras: junk (zero.base.junk -
// real shapes, each riding an invisible collider, tumbled on top), flies, a stink
zero.core.Clutter = CT.Class({
	CLASSNAME: "zero.core.Clutter",
	geos: {
		box: "BoxGeometry",
		cone: "ConeGeometry",
		sphere: "SphereGeometry"
//		cylinder: "CylinderGeometry" // "Faceless geometries are not supported" :'(
	},
	// where the pile is: its opts' position - fixed, and a fresh copy (not safePos(): that's its
	// placer's live position, and as a room structural it gets positioners - see Room.setBounds() -
	// that moved it, so laundry dropped a few seconds in landed in the middle of the room)
	pilePos: function() {
		const p = this.opts.position || [0, 0, 0];
		return { x: p[0], y: p[1], z: p[2] };
	},
	// (nothing to bound: its pieces are physics. and Thing's - see Room.setBounds(), which calls it
	// on every structural - gave it positioners, which moved it - see pilePos())
	setBounds: function() {},
	rig: function(p) {
		const oz = this.opts;
		return zero.core.ammo.rigid(oz.mass, p, this.getDims(), null,
			this.lookMat(), oz.friction, this.getGeopts());
	},
	// a material for a piece: one of its looks (see zero.base.clutter), at random - else the
	// pile's own (its texture/material)
	lookMat: function() {
		const oz = this.opts, zcu = zero.core.util;
		if (!oz.looks || !oz.looks.length)
			return this.material;
		this.lookMats = this.lookMats || oz.looks.map(function(look) {
			const mopts = CT.merge(look.material), scuff = ("scuff" in look) ? look.scuff : oz.scuff;
			let mat;
			if (look.texture)
				mopts.map = zcu.texture(look.texture);
			mat = new THREE.MeshPhongMaterial(mopts);
			look.texture && zcu.texUpOnLoad(mat);
			scuff && zcu.scuff(mat, scuff);
			return mat;
		});
		return CT.data.choice(this.lookMats);
	},
	buildLayer: function(layer) {
		const oz = this.opts, p = this.pilePos(),
			rz = oz.rows, cz = oz.cols,
			s = oz.size, s2 = s / 2, y = p.y + s * layer,
			r0 = p.z - s2 * rz, c0 = p.x - s2 * cz,
			ran = () => s2 - CT.data.random(2 * s2);
		let r, c;
		for (r = 0; r < rz; r++) {
			for (c = 0; c < cz; c++) {
				this.pile.push(this.rig({
					x: c0 + c * s + ran(),
					y: y,
					z: r0 + r * s + ran()
				}));
			}
		}
	},
	// a junk piece (see zero.base.junk) at p: its collider (an invisible box - a rigid like any
	// piece's) with its real shape (its own, or its food's) riding along
	junkRig: function(name, p) {
		const zc = zero.core, jd = zero.base.junk[name], oz = this.opts;
		if (!jd) return this.log("junkRig(): no such junk:", name);
		if (jd.soft) // (a soft volume - eg a trash bag: see zero.core.ammo.softVolume())
			return this.softs.push(zc.ammo.softVolume(p, jd.soft.radius * (oz.junkScale || 1),
				new THREE.MeshPhongMaterial(jd.soft.material), jd.soft));
		const c = jd.collider, sc = oz.junkScale || 1,
			shape = jd.food ? zero.base.food.get(jd.food) : JSON.parse(JSON.stringify(jd)),
			rig = zc.ammo.rigid(oz.mass, p, { x: c[0] * sc, y: c[1] * sc, z: c[2] * sc },
				null, zc.util.transMat(), oz.friction);
		delete shape.collider;
		delete shape.offset;
		if (jd.colors) { // (a color, at random - eg a can's brand)
			shape.material.color = CT.data.choice(jd.colors);
			delete shape.colors;
		}
		this.junk.push(zc.util.thing({
			name: this.name + "junk" + this.junk.length,
			position: (jd.offset || [0, 0, 0]).map(v => v * sc),
			scale: [sc, sc, sc],
			parts: [shape]
		}, null, rig));
		this.pile.push(rig);
	},
	// the junk, tumbled on top - its preset's junk.count of its junk.names, at random - dropped
	// one at a time (a fifth of a second apart, from a little over the pile), so they land in a
	// heap (rather than starting stacked up into the ceiling)
	buildJunk: function() {
		const oz = this.opts, jz = oz.junk, p = this.pilePos(),
			top = p.y + oz.size * oz.layers + 20, w = oz.size * oz.cols / 2, d = oz.size * oz.rows / 2;
		for (let i = 0; i < jz.count; i++)
			setTimeout(() => this.removed || this.junkRig(CT.data.choice(jz.names), {
				x: p.x - w / 2 + CT.data.random(w),
				y: top,
				z: p.z - d / 2 + CT.data.random(d)
			}), i * 200);
	},
	buildPile: function() {
		this.pile = [];
		this.junk = [];
		this.softs = [];
		this.cloths = [];
		this.frames = [];
		for (let i = 0; i < this.opts.layers; i++)
			this.buildLayer(i);
		this.opts.junk && this.buildJunk();
		this.opts.laundry && this.buildLaundry();
	},
	// laundry (see zero.base.clutter.laundry): free cloths (see Cloth's opts.free), dropped one at a
	// time - towels, biggest first, then the garments, on top - then, restAfter (ms - 2000) after the
	// last drop, rested (see rest(): out of the physics, holding their shape) till something stirs
	// them (disturb() - which rests them again restAfter later)
	buildLaundry: function() {
		const lz = this.opts.laundry, pieces = [], area = t => t.size[0] * t.size[1];
		lz.towels.slice().sort((a, b) => area(b) - area(a)).forEach(t => {
			for (let i = 0; i < t.count; i++)
				pieces.push(this.towel(t.size));
		});
		for (let i = 0; i < lz.garments.count; i++)
			pieces.push(this.garment(CT.data.choice(lz.garments.names)));
		pieces.filter(p => p).forEach((pc, i) => setTimeout(() => this.removed || this.dropCloth(pc, i), i * lz.interval));
		// (each rests restAfter after it's dropped - shallow: still solid, for the next ones to land
		// on - see dropCloth(); then, once the last has, they all rest deep: out of the physics)
		this._restTimer = setTimeout(this.rest, (pieces.length - 1) * lz.interval + this.restDelay() + 200);
	},
	restDelay: function() { // (a dropped cloth's soft body's made ~500ms after it's dropped - see Cloth.onready())
		return 500 + (this.opts.laundry.restAfter || 1500);
	},
	// a look for a piece of laundry: a texture (or none) from textures, tinted a color from colors
	clothLook: function(textures, colors) {
		const tx = CT.data.choice(textures || [null]), look = {
			material: { color: CT.data.choice(colors), side: THREE.DoubleSide }
		};
		tx && (look.texture = "/maps/one/" + tx);
		return look;
	},
	towel: function(size) { // (a flat patch - see Cloth)
		const lz = this.opts.laundry;
		return CT.merge({
			width: size[0],
			height: size[1],
			flatDim: "y",
			displacement: { x: 0, y: 0, z: 0 }
		}, this.clothLook(lz.textures, lz.colors), lz.cloth);
	},
	// a garment's cloth (its template's - see zero.base.clothes - [area, name]), loose: no pins (no
	// one's wearing it), centered on its drop spot, in a random color
	garment: function(which) {
		const lz = this.opts.laundry, tmp = zero.base.clothes[which[0]] && zero.base.clothes[which[0]][which[1]],
			part = tmp && (tmp.parts || []).find(p => p.thing == "Cloth");
		if (!part) return this.log("garment(): no cloth in", which.join("."));
		const copts = JSON.parse(JSON.stringify(part));
		["pins", "pinned", "extraPins", "anchorPoints", "ignore", "postTweaks", "name", "bone", "position"].forEach(k => delete copts[k]);
		copts.panels || (copts.displacement = { x: 0, y: -(copts.height || 0) / 2, z: 0 });
		copts.tweaks = CT.merge(lz.cloth.tweaks, copts.tweaks); // (the pile's grip and give, over its own)
		delete copts.texture;
		return CT.merge(this.clothLook(lz.garmentTextures, lz.garmentColors), {
			margin: Math.max(lz.cloth.margin, copts.margin || 0)
		}, copts, lz.cloth);
	},
	// a cloth, dropped (at random over its footprint, lz.drop over its base) - placed by a frame of
	// its own (turned at random - a garment lands any which way): a plain object in the world, at
	// the pile's spot (not a part of the pile - see pilePos()), removed with it (see onremove())
	dropCloth: function(copts, i) {
		const oz = this.opts, lz = oz.laundry, w = oz.size * oz.cols, d = oz.size * oz.rows,
			p = this.pilePos(), frame = new THREE.Object3D();
		frame.position.set(p.x + CT.data.random(w) - w / 2, p.y + lz.drop, p.z + CT.data.random(d) - d / 2);
		frame.rotation.set(copts.panels ? Math.PI / 2 : 0, CT.data.random(Math.PI * 2, true), 0);
		zero.core.camera.scene.add(frame);
		frame.updateMatrixWorld(true);
		this.frames.push(frame);
		const cloth = this.attach(CT.merge({
			name: "laundry" + i,
			thing: "Cloth",
			free: true,
			frame: frame
		}, copts));
		this.cloths.push(cloth);
		setTimeout(() => cloth.removed || zero.core.ammo.rest(cloth.thring), this.restDelay()); // (landed - shallow. no soft body yet: see rest())
	},
	// (deep - see ammo.rest()) - any piece without its soft body yet (still building - see
	// Cloth.onready()) gets another try, shortly (a few times)
	rest: function(tries) {
		if (this.removed) return;
		let pending = false;
		this.rested = true;
		this.cloths.forEach(function(c) {
			if (c.removed) return;
			if (!(c.thring && c.thring.userData.physicsBody))
				pending = true;
			else
				zero.core.ammo.rest(c.thring, true);
		});
		tries = (typeof tries == "number") ? tries : 0;
		if (pending && tries < 10)
			this._restTimer = setTimeout(() => this.rest(tries + 1), 500);
	},
	// stirred up (eg a thrust into it - see Thruster.touch()): its pieces back in the physics - just
	// solid (to land on), but for those near pos: woken, and pushed - then all deep at rest again,
	// restAfter later
	disturb: function(pos) {
		const ammo = zero.core.ammo, reach = 30;
		if (!this.opts.laundry) return;
		clearTimeout(this._restTimer);
		this.rested = false;
		this.cloths.forEach(function(c) {
			if (c.removed || !c.thring) return;
			const bs = c.thring.geometry && c.thring.geometry.boundingSphere,
				near = !bs || bs.center.distanceTo(pos) < bs.radius + reach;
			ammo.wake(c.thring, !near);
			near && ammo.nudge(c.thring, pos, reach, 60);
		});
		this._restTimer = setTimeout(this.rest, this.opts.laundry.restAfter || 1500);
	},
	// what the pile's on: the top of the surface under it (eg a slab - an obstacle - or a table: see
	// Room.getSurface()) - else the room's floor. (the pile itself needs nothing of the sort: its
	// pieces land on whatever's solid - see Room.solidify() - this is for its extras: the flies'
	// box, the stink.) call it once the room's ready (see onready())
	ground: function() {
		const oz = this.opts, r = zero.core.current.room, p = this.pilePos(),
			under = r && r.getSurface(p, { x: oz.size, y: 1, z: oz.size });
		if (under && under != r)
			return under.getTop(p);
		return (r && r.bounds) ? r.bounds.min.y : p.y - oz.size;
	},
	// flies (a menagerie - see zero.base.fauna.fly), around the pile: kept to a hidden box over it.
	// both are its own parts (removed with it - see onremove()), the flies ticked by it (tick())
	buildFlies: function() {
		const oz = this.opts, p = this.pilePos(),
			w = oz.size * oz.cols + 40, d = oz.size * oz.rows + 40, h = oz.size * (oz.layers || 1) + 60,
			floor = this.ground();
		this.swarmbox = this.attach({
			name: "swarmbox",
			boxGeometry: [w, h, d],
			position: [0, floor - p.y + h / 2, 0], // (its bottom on the floor, under the pile)
			material: { visible: false }
		});
		this.swarmbox.onReady(() => {
			this.swarmbox._.setBounds(); // (just its bounds - see Collection: where they fly)
			this.flies = this.attach({
				name: "flies",
				subclass: zero.core.Fauna.Menagerie,
				collection: ["fly"],
				count: oz.flies,
				within: this.swarmbox,
				position: [-p.x, -p.y, -p.z] // (at the room's origin: its members go to room positions)
			});
		});
	},
	tick: function(dts) {
		this.stink && this.stink.tick(dts);
		this.flies && this.flies.tick(dts);
	},
	getGeopts: function() {
		return CT.merge({
			geo: this.getGeo()
		}, this.opts.geopts);
	},
	getGeo: function() {
		return this.geos[this.opts.geotype] || CT.data.choice(Object.values(this.geos));
	},
	// a piece's size: size on a side (a cube) - or random (ransize), or (shape: [x, y, z] - fractions
	// of size) shaped, eg a brick's - some broken in half (halves: the odds)
	getDims: function() {
		const oz = this.opts, s = oz.size, s4 = s / 4,
			r = () => s4 + CT.data.random(s);
		if (oz.shape) {
			const sh = oz.shape, k = (oz.halves && Math.random() < oz.halves) ? 0.5 : 1;
			return { x: s * sh[0] * k, y: s * sh[1], z: s * sh[2] };
		}
		return oz.ransize && {
			x: r(), y: r(), z: r()
		} || {
			x: s, y: s, z: s
		};
	},
	buildStink: function() { // (low over the pile - from what it's on: see ground())
		this.stink = this.attach({
			name: "stink",
			kind: "particles",
			thing: "Particles",
			position: [0, this.ground() - this.pilePos().y + this.opts.size, 0]
		});
	},
	onready: function() {
		const oz = this.opts, r = zero.core.current.room;
		this.material = this.getMaterial();
		zero.core.ammo.onReady(() => setTimeout(this.buildPile, 500)); // meh
		// (the extras wait for the room - for what's under the pile: see ground())
		(oz.flies || oz.stink) && (r ? f => r.onReady(f) : f => f())(() => {
			if (this.removed) return;
			oz.stink && this.buildStink();
			oz.flies && this.buildFlies();
		});
		(oz.stink || oz.flies) && this.regTicker();
	},
	onremove: function() {
		clearTimeout(this._restTimer);
		(this.pile || []).forEach(zero.core.ammo.delRigid);
		(this.softs || []).forEach(zero.core.ammo.delSoft);
		(this.frames || []).forEach(f => zero.core.camera.scene.remove(f)); // (laundry's - see dropCloth())
		(this.junk || []).forEach(j => j.removed || j.remove()); // (its flies, swarmbox, stink: its parts)
		(this.opts.stink || this.opts.flies) && this.unregTicker();
	},
	init: function(opts) {
		// (a preset's looks - and scuff - beat what it'd otherwise get from its room: a texture, a
		// scuff - see Room.buildStruct(). to change them, give it its own looks)
		const preset = zero.base.clutter[opts.variety], mine = {};
		if (preset && preset.looks && !opts.looks) {
			mine.looks = preset.looks;
			("scuff" in preset) && (mine.scuff = preset.scuff);
		}
		this.opts = CT.merge(mine, opts, preset, {
			ransize: false,
			size: 50,
			mass: 1,
			rows: 2,
			cols: 2,
			layers: 2,
			friction: 0,
			geotype: "box" // box|cone|sphere|random
		}, this.opts);
		zero.core.util.ammoize();
	}
}, zero.core.Thing);
