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
		const oz = this.opts, p = this.safePos(),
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
		const oz = this.opts, jz = oz.junk, p = this.safePos(),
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
		for (let i = 0; i < this.opts.layers; i++)
			this.buildLayer(i);
		this.opts.junk && this.buildJunk();
	},
	// flies (a menagerie - see zero.base.fauna.fly), around the pile: kept to a hidden box over it.
	// both are its own parts (removed with it - see onremove()), the flies ticked by it (tick())
	buildFlies: function() {
		const oz = this.opts, r = zero.core.current.room, p = this.safePos(),
			w = oz.size * oz.cols + 40, d = oz.size * oz.rows + 40, h = oz.size * (oz.layers || 1) + 60,
			floor = (r && r.bounds) ? r.bounds.min.y : p.y - oz.size;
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
	getDims: function() {
		const oz = this.opts, s = oz.size, s4 = s / 4,
			r = () => s4 + CT.data.random(s);
		return oz.ransize && {
			x: r(), y: r(), z: r()
		} || {
			x: s, y: s, z: s
		};
	},
	preassemble: function() {
		const oz = this.opts, r = zero.core.current.room;
		oz.stink && oz.parts.push({ // (low over the pile - from the room's floor, if we know it)
			name: "stink",
			kind: "particles",
			thing: "Particles",
			position: [0, (r && r.bounds) ? r.bounds.min.y - this.safePos().y + oz.size : 0, 0]
		});
	},
	onready: function() {
		this.material = this.getMaterial();
		zero.core.ammo.onReady(() => setTimeout(this.buildPile, 500)); // meh
		this.opts.flies && this.buildFlies();
		(this.opts.stink || this.opts.flies) && this.regTicker();
	},
	onremove: function() {
		(this.pile || []).forEach(zero.core.ammo.delRigid);
		(this.softs || []).forEach(zero.core.ammo.delSoft);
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
