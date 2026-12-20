zero.core.Fauna = CT.Class({
	CLASSNAME: "zero.core.Fauna",
	ambs: {},
	tick: function(dts) {
		var oz = this.opts;
		if (this.homeY == undefined)
			return this.log("tick() waiting for homeY");
		this.direct(oz.speed * dts);
		if (this.segment0 && !zero.core.camera.visible(this.segment0)) return;
		var i, t = zero.core.util.ticker + this.randOff;
		for (i = 0; i < 4; i++)
			this.uptick(t, i);
		oz.hairStyle && this.header[oz.hairStyle].tick();
		this.segment0 && this.segment0.tick();
		this.bobber && this.adjust("position", "y",
			this.homeY + this.bobber[t % oz.bobSegs]);
		this.knocker && this.knocker(this);
	},
	uptick: function(basetick, index) {
		var t = basetick + this.tOffs[index];
		if (this.running)
			t *= 2;
		this.tickers[index] = this.ticker[t % this.opts.tickSegs];
	},
	unrun: function() {
		this.running = false;
	},
	run: function() {
		this.running = true;
	},
	unhurry: function() {
		this.unrun();
		delete this.urgency;
		delete this.knocker;
	},
	hurry: function(hval, hint) {
		this.run();
		this.urgency = hval || 8;
		setTimeout(this.unhurry, hint || 1000);
	},
	scurry: function() {
		delete this.direction;
		this.hurry(20);
	},
	smash: function() {
		this.smashed = true;
		this._origsy = this.scale().y;
		this.adjust("scale", "y", 0.1);
		this.adjust("position", "y", -this.radii.y, true);
		setTimeout(this.unsmash, 2000);
	},
	unsmash: function() {
		this.smashed = false;
		this.unbob();
		if (this.scale().y == 0.1)
			this.adjust("scale", "y", this._origsy);
	},
	anim: function(name) {
		var az = this.opts.anims;
		if (!az || !(name in az))
			return;
		this.animate(az[name]);
		setTimeout(() => this.animate(az.walk), 2000);
	},
	knock: function(direction, knocker, hurdur) {
		this.anim("hurt");
		zero.core.util.update(direction, this.getDirection());
		this.perch = this.stuck = false;
		this.knocker = knocker;
		this.hurry(40, hurdur);
	},
	pounce: function(target, perch) {
		this.anim("attack");
		if (perch)
			target = target.head;
		this.look(target.position(null, perch));
		this.getDirection();
		this.hurry(perch && 16, 400);
		if (perch)
			this.perching = target;
		else
			this.setBob(40, 500);
	},
	unperch: function() {
		delete this.perch;
		this.scurry();
		this.setBob(40, 500);
	},
	unbob: function() {
		delete this.bobber;
		this.adjust("position", "y", this.homeY);
	},
	setBob: function(amp, unbobafter) {
		this.bobber = zero.core.trig.segs(this.opts.bobSegs, amp);
		unbobafter && setTimeout(this.unbob, unbobafter);
	},
	glow: function() {
		zero.core.util.glow(this.materials.body);
	},
	ambience: function(name) {
		if (this.curAmb == name)
			return;
		var zc = zero.core, auds = zc.Fauna.audio, k = this.opts.kind, aud = auds[k] && auds[k][name],
			amb = this.ambs[name] = aud && (this.ambs[name] || zc.audio.ambience(aud));
		this.curAmb && this.ambs[this.curAmb].pause();
		this.curAmb = name;
		amb && zc.util.playMedia(amb);
	},
	yelp: function() {
		var zc = zero.core, aud = zc.Fauna.audio, k = this.opts.kind, vol;
		if (k in aud) {
			vol = zc.util.close2u(this) / 2;
			this.log(k, "yelping at", vol);
			zc.audio.sfx(CT.data.choice(aud[k]), vol, true);
		}
	},
	randPos: function() {
		var rp = zero.core.util.randPos(true, this.homeY, this.within);
		this.adjust("position", "x", rp.x);
		this.adjust("position", "z", rp.z);
	},
	repos: function(pos, bobin) {
		bobin && this.setBob(80, 500);
		if (!pos) return this.randPos();
		this.adjust("position", "x", pos.x);
		this.adjust("position", "z", pos.z);
	},
	stick: function(perch) {
		this.stuck = true;
		this.perch = perch;
	},
	getSaddle: function() {
		return this.saddle || this.segment0;
	},
	saddlePos: function() {
		return this.getSaddle().position(null, true);
	},
	saddleRadii: function() {
		return this.getSaddle().getRadii();
	},
	saddleUp: function(placerPos) {
		var sadPos = this.saddlePos();
		placerPos.x = sadPos.x;
		placerPos.z = sadPos.z;
		placerPos.y = sadPos.y + this.saddleRadii().y;
	},
	unmount: function() {
		this.unrun();
		this.ambience();
		delete this.rider;
		this.within = this.upon;
	},
	direct: function(amount) {
		var zc = zero.core, zcu = zc.util, pp, rs, rr,
			r = this.rider, gr = this.group.rotation;
		if (r) {
			rs = r.body.springs;
			rr = r.body.group.rotation;
			this.running = r.running;
			gr.y = rr.y;
			gr.x = gr.z = 0;
			this.adjust("position", "x", rs.weave.value);
			this.adjust("position", "z", rs.slide.value);
			this.setHomeY(true);
			return this.getDirection();
		}
		if (!this.direction || zcu.outBound(null, this.within, this.position(null, true))) {
			this.look(zcu.randPos(true, this.homeY, this.within));
			this.getDirection();
		}
		if (this.urgency)
			amount *= this.urgency;
		if (this.perch) {
			this.setPos(this.perch.position(null, true));
			(this.stuck || zc.current.person.zombified) || this.unperch();
		} else {
			this.adjust("position", "x", amount * this.direction.x, true);
			this.adjust("position", "z", amount * this.direction.z, true);
			if (this.perching) {
				this.adjust("position", "y", amount * this.direction.y, true);
				this.perch = this.perching;
				delete this.perching;
			}
		}
	},
	// opts.fur (see zero.core.fur): the coat on its body - each part's is that, but for its own differences
	// (opts). along: combed out along a limb (or ear, tail), not back
	coat: function(opts, along, shorter) {
		var fur = this.opts.fur;
		return fur && CT.merge(opts, along && { part: [0, -100, 0], droop: 0 },
			shorter && { length: fur.length * shorter }, fur);
	},
	// opts.plumage: feathers all over (see zero.core.Fauna.plumage) - a part, for the head, or a body segment (the rump:
	// the last, with the tail feathers too)
	plumage: function(where) {
		var oz = this.opts;
		return oz.plumage ? [{
			name: "plumage",
			kind: "plumage",
			matinstance: this.materials[(where == "head") ? "plumehead" : "plume"],
			geometry: zero.core.Fauna.plumage(oz.heft, where, oz.plumage)
		}] : [];
	},
	preassemble: function() {
		var oz = this.opts, pz = oz.parts, tbase,
			i, soz, bmat = this.materials.body;
		if (oz.headScale) {
			pz.push({
				subclass: zero.core.Fauna.Head,
				name: "header",
				kind: "head",
				animal: this,
				matinstance: this.materials.head,
				position: [0, oz.headY, 0],
				sphereGeometry: oz.heft,
				fur: this.coat({ bare: [0, -oz.heft / 5, oz.heft, oz.heft * 0.8] }), // (its face)
				scale: [oz.headScale, oz.headScale, oz.headScale],
				parts: this.plumage("head")
			});
		}
		for (i = 0; i < oz.segments; i++) {
			soz = {
				subclass: zero.core.Fauna.Segment,
				index: i,
				name: "segment" + i,
				kind: "segment",
				animal: this,
				matinstance: bmat,
				fur: this.coat(),
				sphereGeometry: oz.heft,
				position: [0, 0, -oz.heft],
				scale: [oz.taper, oz.taper, oz.taper]
			};
			pz.push(soz);
			pz = soz.parts = this.plumage((i == oz.segments - 1) ? "rump" : "body");
		}
		if (oz.tailStyle) {
			tbase = zero.base.body.tail[oz.tailStyle];
			pz.push(CT.merge({
				name: "wagger",
				kind: "tail",
				thing: "Tail",
				matinstance: this.materials.tail,
				position: [0, oz.tailX, -oz.tailZ],
				rotation: [oz.tailXR, 0, 0]
			}, oz.fur && !(tbase.strand.girth < 1) && { // (not a tail that's hairs already - eg a horse's)
				strand: CT.merge({ fur: this.coat(null, true, 0.7) }, tbase.strand)
			}, tbase));
		}
	},
	buildMaterials: function() {
		var oz = this.opts, mats = this.materials = {},
			randMat = zero.core.util.randMat;
		["body", "mouth", "hair"].forEach(function(kind) {
			mats[kind] = randMat(oz[kind]);
		});
		["wing", "eye"].forEach(function(kind) {
			if (oz[kind + "s"])
				mats[kind] = randMat(oz[kind]);
		});
		if (oz.wings && oz.wingStyle) { // (shaded by vertex, like zero.core.Wings' - quills, veins... - and its style's
			// material, but in the critter's own color - and over that, opts.wingMaterial)
			mats.wing = randMat(oz.wing, CT.merge(oz.wingMaterial,
				zero.core.Wings.styles[oz.wingStyle].material, {
					vertexColors: THREE.VertexColors,
					side: THREE.DoubleSide
				}));
		}
		["head", "tail", "leg", "ear"].forEach(function(kind) {
			mats[kind] = oz[kind] ? randMat(oz[kind]) : mats.body;
		});
		if (oz.plumage) { // (shaded by vertex - quills, and some variety - in its body's, or head's, color)
			["plume", "plumehead"].forEach(function(kind) {
				mats[kind] = new THREE.MeshPhongMaterial({
					color: mats[(kind == "plume") ? "body" : "head"].color,
					vertexColors: THREE.VertexColors,
					side: THREE.DoubleSide,
					shininess: 12
				});
			});
		}
	},
	init: function(opts) {
		opts = this.opts = CT.merge(opts, zero.base.fauna[opts.kind], {
			basicBound: true,
			body: "brown",
			eye: "green",
			wing: "yellow",
			mouth: "red",
			hair: "blue",
			head: null, // defaults to body
			tail: null, // defaults to body
			leg: null, // defaults to body
			ear: null, // defaults to body
			speed: 20,
			tickSegs: 60,
			bobSegs: 30,
			segments: 1,
			wiggle: false,
			bob: 0,
			beakness: 1,
			headScale: 1, // scale
			heft: 4, // body segment size
			taper: 1, // segment scale multiplier
			wings: 0, // per body segment
			legs: 0, // per body segment
			eyes: 2,
			headY: 0,
			tailZ: 0,
			tailX: 0,
			tailXR: 0,
			limbMult: 8,
			limbScale: 1,
			earFactor: 6,
			wingSmush: 0.2,
			wingStyle: null, // (see zero.core.Fauna.Wing)
			wingSize: 0.6,
			wingMaterial: null,
			plumage: null, // { tail: feathers in its tail fan, size: of the feathers } (see zero.core.Fauna.plumage)
			flapDim: "z"
		}, this.opts);
		if (opts.loader == "FBXLoader") {
			opts.speed *= 2;
			opts.segments = opts.headScale = 0;
			opts.anims = CT.merge(opts.anims, { walk: 0 });
			opts.onassemble = () => this.animate(opts.anims[opts.flying ? "fly" : "walk"]);
		}
		if (opts.within)
			this.within = opts.within;
		this.buildMaterials();
		this.tickers = [];
		var toff = opts.tickSegs / 4;
		this.tOffs = [3 * toff, toff, 0, 2 * toff];
		this.randOff = CT.data.random(100);
		this.ticker = zero.core.trig.segs(opts.tickSegs, 0.5);
		this.wiggler = opts.wiggle && zero.core.trig.segs(opts.wiggle, 0.05);
		opts.bob && this.setBob(opts.bob);
	}
}, zero.core.Thing);

// feathers all over a sphere (radius r - a body segment's, or head's): rows of them, from the front, each lying back along
// it, over the roots of the next row. where: "head" (its face bare), "body", or "rump" (the last segment - with a tail
// fan, up and arching back - or with popts.flat, a songbird's, spread out flat behind: popts.tail feathers, default 9).
// popts.size: of the feathers, over the usual. made once, shared
zero.core.Fauna._plumes = {};
zero.core.Fauna.plumage = function(r, where, popts) {
	var size = popts.size || 1, tail = ("tail" in popts) ? popts.tail : 9,
		flat = !!popts.flat, k = [r, where, size, tail, flat].join(), plumes = zero.core.Fauna._plumes,
		PI = Math.PI, sin = Math.sin, cos = Math.cos, seed = 1,
		rand = function() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, // (the same every time)
		cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
		// a feather along path(u) - its quill: [point, across (the way its vane spreads), its face's normal]
		feather = function(b, path, width, shade) {
			b.sheet(6, 4, function(u, v) {
				var c = v * 2 - 1, w = width * Math.min(1, 0.35 + 2.2 * u) * Math.sqrt(Math.max(0.002, 1 - Math.pow(u, 7))),
					q = path(u), p = q[0], s = q[1], n = q[2], up = 0.12 * width * (1 - Math.abs(c));
				return [p[0] + s[0] * c * w + n[0] * up, p[1] + s[1] * c * w + n[1] * up, p[2] + s[2] * c * w + n[2] * up,
					shade * (c ? 1 - 0.22 * Math.abs(c) - (c < 0 ? 0.1 : 0) : 0.66) * (0.8 + 0.2 * u)];
			});
		};
	if (!plumes[k]) {
		plumes[k] = zero.core.Wings.geometry(function(b) {
			var length = r * 0.6 * size, width = r * 0.24 * size, rows = Math.max(3, Math.round(10 / size)),
				from = (where == "head") ? 0.75 : 0.08, to = PI - 0.15, row, th, count, i, ph, cut, len;
			for (row = 0; row < rows; row++) {
				th = from + (to - from) * row / (rows - 1);
				count = Math.max(4, Math.round(2 * PI * r * sin(th) / (width * 1.25)));
				for (i = 0; i < count; i++) {
					ph = (i + (row % 2) * 0.5) / count * 2 * PI;
					len = length * (0.85 + 0.3 * rand());
					// (from its root, on the sphere, back along it - following its curve - each row a little
					// above the ones behind, so they don't fight)
					feather(b, function(u) {
						var l = len * u, t = th + l / r, rr = r * (1.01 + 0.006 * (rows - row)) + 0.04 * l,
							n = [sin(t) * cos(ph), sin(t) * sin(ph), cos(t)],
							d = [cos(t) * cos(ph), cos(t) * sin(ph), -sin(t)];
						return [[n[0] * rr, n[1] * rr, n[2] * rr], cross(n, d), n];
					}, width, 0.82 + 0.18 * rand());
				}
			}
			if (where != "rump") return;
			for (i = 0; flat && i < tail; i++) { // (flat: straight back, spread side to side, tipping up a bit at the ends)
				cut = (tail > 1) ? (i / (tail - 1) * 2 - 1) : 0; // (-1 to 1: side to side)
				len = r * 1.5 * size * (1 - 0.15 * Math.abs(cut)) * (0.95 + 0.1 * rand());
				feather(b, function(u) {
					var a = 0.5 * cut, l = len * u, lift = 0.1 * l + 0.06 * l * l / len;
					return [[sin(a) * l, r * 0.25 + 0.01 * i + lift, -r * 0.8 - cos(a) * l],
						[cos(a), 0, sin(a)], [0, 1, 0]];
				}, r * 0.3 * size, 0.7 + 0.15 * rand());
			}
			for (i = 0; !flat && i < tail; i++) { // (the fan: long, arching sickles, faces to the sides - spread from up to back)
				cut = (tail > 1) ? (i / (tail - 1) * 2 - 1) : 0; // (-1 to 1: back to up)
				len = r * 1.6 * size * (1 - 0.3 * Math.abs(cut)) * (0.9 + 0.2 * rand());
				feather(b, function(u) {
					var x = 0, y = 0, z = 0, j, ps, steps = 8, du = u / steps, a = ((i % 2) ? 0.12 : -0.12) * (1 - Math.abs(cut)),
						ps0 = 0.95 + 0.5 * cut;
					for (j = 0; j < steps; j++) { // (along its arch: up and back, curling over and down at the tip)
						ps = ps0 - 1.3 * (j + 0.5) * du;
						x += sin(a) * du;
						y += sin(ps) * cos(a) * du;
						z -= cos(ps) * cos(a) * du;
					}
					ps = ps0 - 1.3 * u;
					return [[r * 0.75 * sin(a) + x * len, r * 0.35 + y * len, -r * 0.8 + z * len],
						[0, cos(ps), sin(ps)], [cos(a), 0, 0]];
				}, r * 0.22 * size, 0.55 + 0.15 * rand());
			}
		}, 1);
	}
	return plumes[k];
};

zero.core.Fauna.Segment = CT.Class({
	CLASSNAME: "zero.core.Fauna.Segment",
	tick: function() {
		var seg, leg, lego, wing, wingo, oz = this.opts,
			anim = oz.animal, aoz = anim.opts, index = oz.index,
			tz = anim.tickers, legz = this.legz, lindex = index * 2,
			wingz = this.wingz + tz[0];
		anim.wiggler && this.adjust("rotation", "y",
			anim.wiggler[(oz.index + zero.core.util.ticker) % aoz.wiggle]);
		if (this.wing)
			for (wingo in this.wing)
				this.wing[wingo].adjust("rotation", aoz.flapDim, wingz);
		else if (this.leg) {
			for (lego in this.leg) {
				leg = this.leg[lego];
				leg.adjust("rotation", "z", legz + tz[lindex % 4]);
				lindex += 1;
			}
		}
		if (this.segment) {
			for (seg in this.segment) // should only be one
				this.segment[seg].tick();
		} else if (this.wagger)
			this.wagger.tick();
	},
	limbs: function(kind, level) {
		var oz = this.opts, pz = oz.parts, ani = oz.animal,
			i, aoz = ani.opts, mats = ani.materials,
			mat = mats[kind] || mats.body, plur = kind + "s",
			count = aoz[plur], seg = Math.PI * 2 / count,
			sub = zero.core.Fauna[CT.parse.capitalize(kind)],
			roff = (count == 4 || count == 8) ? (Math.PI / count) : 0,
			legShift = aoz.legShift ? (oz.index % 2 ? -1 : 1) : 0,
			scaleX = aoz.limbScale;
		if (kind == "wing")
			scaleX *= aoz.wingSmush;
		for (i = 0; i < count; i++) {
			pz.push({
				subclass: sub,
				index: i,
				name: kind + i,
				kind: kind,
				animal: ani,
				matinstance: mat,
				rotation: [0, i * seg + roff + legShift, level],
				scale: [scaleX, aoz.limbScale, aoz.limbScale]
			});
			legShift *= -1;
		}
	},
	preassemble: function() {
		var aoz = this.opts.animal.opts;
		this.wingz = 2;
		this.legz = aoz.legShift ? 2 : 1;
		aoz.wings && this.limbs("wing", this.wingz);
		aoz.legs && this.limbs("leg", this.legz);
	}
}, zero.core.Thing);

// a wing: a flat cone - or (opts.wingStyle: one of zero.core.Wings.styles, eg "bird") one of those, all in one piece,
// out from the body's side. (wingSize: its scale, over limbScale)
zero.core.Fauna.Wing = CT.Class({
	CLASSNAME: "zero.core.Fauna.Wing",
	init: function(opts) {
		var aoz = opts.animal.opts, s;
		this.opts = CT.merge(opts, aoz.wingStyle ? {
			geometry: zero.core.Fauna.Wing.geometry(aoz.wingStyle, opts.index ? -1 : 1, aoz.heft * 0.8)
		} : {
			coneGeometry: 8,
			geomult: aoz.wingMult || aoz.limbMult
		}, this.opts);
		if (aoz.wingStyle) {
			s = aoz.limbScale * aoz.wingSize;
			this.opts.scale = [s, s, s]; // (not smushed - it's flat already)
		}
	}
}, zero.core.Thing);

// a style's wings (each pair's one - the part by the body, with its outer part opened out - all in one piece), turned
// from how zero.core.Wings draws them (x: out, y: up, z: forward) to how a critter's wing lies (y: out, from the body's
// side - start, in - its up toward the head, its face up) - for each side (the other's turned around, so its z flips).
// made once, shared
zero.core.Fauna.Wing._geos = {};
zero.core.Fauna.Wing.geometry = function(style, side, start) {
	var k = [style, side, start].join(), geos = zero.core.Fauna.Wing._geos,
		shift = (b, at) => ({ // (a part, where it goes)
			sheet: (nu, nv, f) => b.sheet(nu, nv, (u, v) => { var p = f(u, v); return [p[0] + at[0], p[1] + at[1], p[2] + at[2], p[3]]; }),
			limb: (p, q, r, r2, shade) => b.limb([p[0] + at[0], p[1] + at[1], p[2] + at[2]], [q[0] + at[0], q[1] + at[1], q[2] + at[2]], r, r2, shade),
			feather: (x, y, z, ...rest) => b.feather(x + at[0], y + at[1], z + at[2], ...rest)
		});
	if (!geos[k]) {
		geos[k] = zero.core.Wings.geometry(function(b) {
			zero.core.Wings.styles[style].wings.forEach(function(w) {
				var at = [0, w.y || 0, w.z || 0];
				w.build(shift(b, at));
				w.outer && w.outer.build(shift(b, [at[0] + w.outer.at[0], at[1] + w.outer.at[1], at[2]]));
			});
		}, 1);
		geos[k].applyMatrix(new THREE.Matrix4().set(0, 0, 1, 0, 1, 0, 0, start, 0, side, 0, 0, 0, 0, 0, 1));
		geos[k].computeVertexNormals();
	}
	return geos[k];
};

zero.core.Fauna.Leg = CT.Class({
	CLASSNAME: "zero.core.Fauna.Leg",
	preassemble: function() {
		var oz = this.opts, pz = oz.parts, ani = oz.animal,
			aoz = ani.opts, mat = ani.materials.leg,
			i, size = aoz.heft / 4;
		for (i = 0; i < 2; i++) {
			soz = {
				index: i,
				name: "bone" + i,
				kind: "bone",
				matinstance: mat,
				fur: ani.coat(null, true, 0.4),
				rotation: [0, 0, i],
				position: [-3 * size, 6 * size, 0],
				scale: [aoz.taper, aoz.taper, aoz.taper],
				cylinderGeometry: size,
				geomult: aoz.limbMult
			};
			pz.push(soz);
			pz = soz.parts = [];
		}
	}
}, zero.core.Thing);

zero.core.Fauna.Head = CT.Class({
	CLASSNAME: "zero.core.Fauna.Head",
	eyePlacement: function() {
		var oz = this.opts, aoz = oz.animal.opts,
			i, z = aoz.heft, posz = [];
		for (i = 0; i < aoz.eyes; i++)
			posz.push([(i % 2) * 2 - 1, Math.floor(i / 2), z]);
		return posz;
	},
	preassemble: function() {
		var i, oz = this.opts, pz = oz.parts, animal = oz.animal,
			aoz = animal.opts, placement = this.eyePlacement(),
			h = aoz.heft, my = -h / 2, mz = Math.sqrt(h * h - my * my),
			earSize = h / aoz.earFactor, earX = earSize, hobj;
		pz.push({
			name: "mouth",
			kind: "facial",
			scale: [2, 1, aoz.beakness],
			sphereGeometry: 1,
			position: [0, my, mz],
			matinstance: animal.materials.mouth
		});
		for (i = 0; i < 2; i++) {
			pz.push({
				index: i,
				name: "ear" + i,
				kind: "facial",
				geomult: aoz.earMult,
				coneGeometry: earSize,
				position: [earX, h, 0],
				rotation: [0, 0, i - 0.5],
				matinstance: animal.materials.ear,
				fur: animal.coat(null, true, 0.3)
			});
			earX *= -1;
		}
		for (i = 0; i < aoz.eyes; i++) {
			pz.push({
				index: i,
				name: "eye" + i,
				kind: "facial",
				sphereGeometry: 1,
				position: placement[i],
				matinstance: animal.materials.eye
			});
		}
		if (aoz.hairStyle) {
			hobj = {
				name: aoz.hairStyle,
				kind: "hair",
				thing: "Hair",
				matinstance: animal.materials.hair
			};
			if (aoz.hairY)
				hobj.position = [0, aoz.hairY, 4];
			pz.push(CT.merge(hobj,
				zero.base.body.hair[aoz.hairStyle]));
		}
	}
}, zero.core.Thing);

zero.core.Fauna.sets = {
	bush: {
		bee: 2
	},
	tree: {
		bird: 1
	},
	fire: {
		moth: 2
	},
	pool: {
		eel: 2,
		fish: 4,
		spider: 1,
		centipede: 1
	},
	cavern: {
		ant: 4,
		snake: 1,
		spider: 10,
		centipede: 1,
		lizard: 1,
		rat: 1,
		bat: 1
	},
	field: {
		snake: 1,
		horse: 1,
		bird: 1,
		wasp: 1,
		bee: 1,
		cow: 2
	},
	town: {
		cat: 1,
		dog: 2
	},
	farm: {
		pig: 2,
		sheep: 1,
		chicken: 3,
		bunny: 1,
		horse: 1
	},
	pets: {
		dog: 2,
		cat: 3,
		rat: 3,
		bird: 2
	}
};
zero.core.Fauna.defaultSet = {
	ant: 1,
	moth: 1,
	snake: 1,
	spider: 1,
	centipede: 1,
	horse: 1,
	lizard: 1,
	cow: 1
};
zero.core.Fauna.mounts = ["horse"];
zero.core.Fauna.hunters = {
	dog: ["cat", "rat", "snake"],
	cat: ["rat", "bird", "chicken", "bunny", "lizard"],
	snake: ["cat", "rat", "bunny", "spider"],
	lizard: ["spider"],
	spider: ["ant"]
};
zero.core.Fauna.setter = "menagerie";
zero.core.Fauna.kinds = ["horse", "moth", "fly", "snake", "spider", "ant", "centipede", "lizard", "cow", "eel", "fish", "bee", "wasp", "rat", "bat", "bird", "cat", "dog", "pig", "sheep", "chicken", "bunny"];
zero.core.Fauna.Menagerie = CT.Class({
	CLASSNAME: "zero.core.Fauna.Menagerie",
	kinds: zero.core.Fauna.kinds,
	sets: zero.core.Fauna.sets,
	counts: zero.core.Fauna.defaultSet,
	member: "Fauna",
	removables: false,
	tick: function(dts) {
		if (!this.isReady()) return;
		var kind, name;
		for (kind of this.kinds)
			for (name in this[kind])
				this[kind][name].tick(dts);
	},
	onremove: function() {
		this.opts.regTick && this.unregTicker();
		clearTimeout(this.yelper);
		clearInterval(this.hunter);
	},
	yelp: function() {
		var crit = this[CT.data.choice(this.members)];
		if (!zero.core.current.person)
			this.log("yelp() skipped - no current person");
		else if (crit && crit.isReady())
			crit.yelp();
		this.yelper = setTimeout(this.yelp, 10000 + CT.data.random(10000));
	},
	pounce: function(hunter, prey) {
		this.silent || this.log("POUNCE!", hunter.name, prey.name);
		hunter.pounce(prey);
		prey.scurry();
	},
	sniff: function(hunterkind, preykind) {
		var hunter, prey, h, p, touching = zero.core.util.touching;
		for (h in this[hunterkind]) {
			hunter = this[h];
			if (!hunter.isReady())
				continue;
			for (p in this[preykind]) {
				prey = this[p];
				if (touching(hunter, prey, 200))
					return this.pounce(hunter, prey);
			}
		}
	},
	monHunt: function(hunter) {
		var zc = zero.core, playerbod = zc.current.person.body;
		if (!hunter.smashed && zc.util.touching(hunter, playerbod, 150))
			hunter.pounce(playerbod, this.onmonsterpounce(hunter));
	},
	monsterHunt: function() {
		if (zero.core.current.person.zombified) return;
		for (var hunter of this.monsters)
			this.each(hunter, this.monHunt);
	},
	hunt: function() {
		var hunter, prey, hunters = zero.core.Fauna.hunters;
		this.monsters && this.monsterHunt();
		for (hunter in hunters) {
			if (this[hunter]) {
				for (prey of hunters[hunter]) {
					this[prey] && this.sniff(hunter, prey);
				}
			}
		}
	},
	huntPlayer: function(hunters, onpounce) {
		var hunter, minimap = zero.core.current.minimap;
		this.monsters = hunters;
		this.onmonsterpounce = onpounce;
		for (hunter of hunters)
			this.each(hunter, minimap.monster);
	},
	each: function(kind, cb) {
		var name;
		if (this[kind])
			for (name in this[kind])
				cb(this[name]);
	},
	near: function(kind, perbod) {
		var name, touching = zero.core.util.touching;
		if (!this[kind]) return;
		for (name in this[kind])
			if (touching(this[name], perbod, 100))
				return this[name];
	},
	setProp: function(kinds, key, val) {
		if (!Array.isArray(kinds))
			kinds = [kinds];
		var setit = function(creature) {
			creature[key] = val;
		};
		kinds.forEach(kind => this.each(kind, setit));
	},
	mounts: function() {
		var mounts = [], kinds = zero.core.Fauna.mounts, kind, beast;
		for (kind of kinds)
			for (beast in this[kind])
				mounts.push(this[beast]);
		return mounts;
	},
	perMount: function(cb) {
		this.mounts().map(cb);
	},
	init: function(opts) {
		this.opts = opts = CT.merge(opts, {
			silent: true
		}, this.opts);
		this.silent = opts.silent;
		if (zero.core.Fauna.audio) // set by ctone...
			this.yelper = setTimeout(this.yelp, 3000 + CT.data.random(10000));
		this.hunter = setInterval(this.hunt, 3000);
		this.opts.regTick && this.regTicker();
	}
}, zero.core.Collection);
// a fish tank - an environment fixture (see Room._fixtures: fixtures.aquarium.parts): water in a
// black-framed tank under a hood, gravel, a rock, weeds swaying, a bubbler's bubbles, and a few small
// fish (fishes: their colors - see Aquarium.colors) swimming smooth loops (lissajous - each its own)
// through the water. position: its base (the tank's bottom - eg a stand's top). opts: width, depth,
// height (the tank's: x, z, y), fishes. (its own little fish - not Fauna: those are room-sized)
// shape "bowl": a fishbowl instead - a round glass bowl (radius), its water, pebbles, a weed, and
// (by default) one goldfish
zero.core.Fauna.Aquarium = CT.Class({
	CLASSNAME: "zero.core.Fauna.Aquarium",
	removables: false,
	tick: function(dts) {
		if (!this.isReady() || !zero.core.camera.visible(this.water)) return;
		var t = this.t = (this.t || 0) + dts, sin = Math.sin, cos = Math.cos, f, a, g, i, w;
		for (f of this.swims) { // (each fish's loop: position, heading - faces where it's going - and its tail)
			a = f.a * t + f.pa;
			g = this[f.name].group;
			g.position.set(f.cx + f.ax * sin(a), f.cy + f.ay * sin(f.c * t + f.pc), f.cz + f.az * sin(f.b * t + f.pb));
			g.rotation.y = Math.atan2(f.ax * f.a * cos(a), f.az * f.b * cos(f.b * t + f.pb));
			this[f.name].tail.group.rotation.y = 0.45 * sin(9 * t + f.pa);
		}
		for (w of this.sways) {
			g = this[w.name].group;
			g.rotation.z = 0.12 * sin(0.9 * t + w.p);
			g.rotation.x = 0.08 * sin(0.7 * t + 2 * w.p);
		}
		for (i = 0; i < this.bubs.length; i++) { // (rising from the bubbler, wobbling, to the surface - and again)
			g = this["bubble" + i].group;
			g.position.y = this.bubs.y0 + (t * 9 + this.bubs[i]) % this.bubs.rise;
			g.position.x = this.bubs.x + 0.5 * sin(3 * t + i);
		}
	},
	assembled: function() {
		if (this.glass) { // (a bowl: its glass drawn after the water in it - they share a center, so
			// three's (by distance) sort can't tell which is in front)
			this.water.thring.renderOrder = 1;
			this.surface.thring.renderOrder = 1;
			this.glass.thring.renderOrder = 2;
		}
		this._.built();
		this.regTicker();
	},
	// a fish's loop (see tick()): centered within (cx, cz) +- (ax, az), height y0 to y1 - the fish
	// itself added to the parts
	swimmer: function(color, i, hx, hz, y0, y1) {
		var r = Math.random, ax = hx * (0.55 + 0.4 * r()), az = hz * (0.45 + 0.45 * r()),
			a = 0.22 + 0.2 * r(), ay = Math.min(1.5 + r() * 2, (y1 - y0) / 2);
		this.opts.parts.push(this.fish("fish" + i, zero.core.Fauna.Aquarium.colors[color] || color));
		return { name: "fish" + i, cx: (r() - 0.5) * (hx - ax), cz: (r() - 0.5) * (hz - az),
			cy: y0 + ay + r() * (y1 - y0 - 2 * ay), ay: ay,
			ax: ax, az: az, a: a, b: a * (1.3 + 0.8 * r()), c: 0.3 + 0.3 * r(),
			pa: r() * 6, pb: r() * 6, pc: r() * 6 };
	},
	// the bowl: a sphere (radius R) cut flat at the bottom (sitting at y 0) and open at the top (its
	// mouth, with a lip) - glass, and the water in it to waterLine (a fraction of its height up)
	bowl: function() {
		var oz = this.opts, pz = oz.parts, R = oz.radius, cy = R * 0.92, P = Math.PI,
			mouth = 0.62, // (the opening: the glass from this angle (from the top) down)
			bottom = P - Math.acos(cy / R), // (where the sphere meets y 0)
			wy = cy * 2 * oz.waterLine - cy, // (the surface, relative to the center)
			wtheta = Math.acos(wy / R), wr = R * Math.sin(wtheta) - 0.3, br = R * Math.sin(bottom),
			glassy = { color: 0xe8f6f8, transparent: true, opacity: 0.14, shininess: 150,
				specular: 0xffffff, side: THREE.DoubleSide, depthWrite: false },
			watery = { color: 0x7cc4d6, transparent: true, opacity: 0.3, shininess: 120,
				emissive: 0x0c3b46, depthWrite: false }, gy = 1.4;
		pz.push({
			name: "glass",
			kind: "aqpart",
			sphereGeometry: R,
			geoThetaStart: mouth,
			geoThetaLength: bottom - mouth,
			position: [0, cy, 0],
			noAlphaTest: true,
			material: glassy
		}, {
			name: "lip",
			kind: "aqpart",
			torusGeometry: [R * Math.sin(mouth), 0.35, 8, 32],
			rotation: [P / 2, 0, 0],
			position: [0, cy + R * Math.cos(mouth), 0],
			noAlphaTest: true,
			material: CT.merge({ opacity: 0.35 }, glassy)
		}, {
			name: "base",
			kind: "aqpart",
			cylinderGeometry: [br, br, 0.4, 32],
			position: [0, 0.2, 0],
			noAlphaTest: true,
			material: glassy
		}, {
			name: "water",
			kind: "aqpart",
			sphereGeometry: R - 0.3,
			geoThetaStart: wtheta,
			geoThetaLength: bottom - wtheta,
			position: [0, cy, 0],
			noAlphaTest: true,
			material: watery
		}, {
			name: "surface",
			kind: "aqpart",
			circleGeometry: wr,
			circleSegs: 32,
			rotation: [-P / 2, 0, 0],
			position: [0, cy + wy, 0],
			noAlphaTest: true,
			material: CT.merge({ side: THREE.DoubleSide }, watery)
		}, {
			name: "pebbles",
			kind: "aqpart",
			cylinderGeometry: [br + 1.2, br, gy, 24],
			position: [0, 0.4 + gy / 2, 0],
			texture: "/maps/one/rock2.jpg",
			material: { color: 0xd9c9a8, shininess: 5 }
		});
		// a weed (swaying - see tick()), off center
		this.sways = [{ name: "weed0", p: Math.random() * 6 }];
		pz.push({
			name: "weed0",
			kind: "weed",
			position: [-br * 0.4, 0.4 + gy, br * 0.3],
			parts: [{
				name: "blade",
				kind: "blade",
				coneGeometry: 0.8,
				geomult: (cy + wy - gy) * 0.55 / 0.8,
				scale: [0.35, 1, 1],
				position: [0, (cy + wy - gy) * 0.55 / 2, 0],
				material: { color: 0x3f9a3c, shininess: 20 }
			}]
		});
		// the fish - circling within the water (its radius, there, well in from the glass)
		this.bubs = [];
		var inner = R * 0.4, y0 = 0.4 + gy + 3, y1 = cy + wy - 2;
		this.swims = oz.fishes.map((color, i) => this.swimmer(color, i, inner, inner, y0, y1));
	},
	onremove: function() {
		this.unambient();
		this.unregTicker();
	},
	fish: function(name, color) { // facing +z: a body, a tail (wagging), a dorsal fin, eyes
		var s = this.opts.fishSize, mat = { color: color, shininess: 70 }, eye = function(x) {
			return { name: "eye" + x, kind: "eye", sphereGeometry: 0.22 * s,
				position: [x * 0.45 * s, 0.3 * s, 1.2 * s], material: { color: 0x111111, shininess: 100 } };
		};
		return {
			name: name,
			kind: "fish",
			parts: [{
				name: "body",
				kind: "body",
				sphereGeometry: 1,
				scale: [0.55 * s, 1.1 * s, 1.8 * s],
				material: mat
			}, {
				name: "tail",
				kind: "tail",
				position: [0, 0, -1.6 * s],
				parts: [{
					name: "fan",
					kind: "fin",
					coneGeometry: 0.9 * s,
					geomult: 1.6,
					rotation: [Math.PI / 2, 0, 0], // (its tip into the body, fanning out behind)
					scale: [0.25, 1, 1],
					position: [0, 0, -0.7 * s],
					material: mat
				}]
			}, {
				name: "dorsal",
				kind: "fin",
				coneGeometry: 0.6 * s,
				geomult: 1.2,
				rotation: [-0.4, 0, 0],
				scale: [0.2, 1, 1],
				position: [0, 0.95 * s, -0.2 * s],
				material: mat
			}, eye(1), eye(-1)]
		};
	},
	preassemble: function() {
		if (this.opts.shape == "bowl")
			return this.bowl();
		var oz = this.opts, pz = oz.parts, w = oz.width, d = oz.depth, h = oz.height,
			hw = w / 2, hd = d / 2, gy = 5.5, top = h - 2.5, r = Math.random, i, wh,
			black = { color: 0x151515, shininess: 50 },
			box = (name, dims, pos, mat, extra) => CT.merge(extra, { name: name, kind: "aqpart",
				boxGeometry: dims, position: pos, material: mat });
		// the frame - a base, a top rim, corner posts - and the hood over it all
		pz.push(box("base", [w + 1, 1.5, d + 1], [0, 0.75, 0], black),
			box("hood", [w + 1.5, 4, d + 1.5], [0, h + 2, 0], black));
		[-1, 1].forEach(function(side) {
			pz.push(box("rimz" + side, [w + 1, 1.2, 1], [0, h - 0.6, side * hd], black),
				box("rimx" + side, [1, 1.2, d + 1], [side * hw, h - 0.6, 0], black),
				box("postl" + side, [1, h, 1], [-hw, h / 2, side * hd], black),
				box("postr" + side, [1, h, 1], [hw, h / 2, side * hd], black));
		});
		// the water (see-through: no alphaTest - it'd cut it out), the gravel, a rock, the bubbler
		pz.push(box("water", [w - 0.5, top - 1.5, d - 0.5], [0, 1.5 + (top - 1.5) / 2, 0], {
				color: 0x7cc4d6, transparent: true, opacity: 0.28, shininess: 120,
				emissive: 0x0c3b46, depthWrite: false }, { noAlphaTest: true }),
			box("gravel", [w - 0.6, 4, d - 0.6], [0, 3.5, 0], { color: 0xc8b79a, shininess: 5 }, {
				texture: "/maps/one/rock2.jpg", repeat: [4, 2] }), {
				name: "rock",
				kind: "aqpart",
				icosahedronGeometry: true,
				scale: [7, 4.5, 5],
				position: [w * 0.22, gy + 1, -d * 0.12],
				texture: "/maps/one/rock.jpg",
				material: { color: 0x8a8178, shininess: 10 }
			}, {
				name: "bubbler",
				kind: "aqpart",
				cylinderGeometry: [1, 1.2, 1.5, 10],
				position: [-w * 0.32, gy + 0.5, -d * 0.25],
				material: { color: 0x555555 }
			});
		// weeds, along the back - each from its base (swaying - see tick())
		this.sways = [];
		for (i = 0; i < oz.weeds; i++) {
			wh = 10 + r() * (top - gy - 14);
			this.sways.push({ name: "weed" + i, p: r() * 6 });
			pz.push({
				name: "weed" + i,
				kind: "weed",
				position: [-hw + 6 + (w - 12) * (i + 0.5 * r()) / oz.weeds, gy, -hd + 3 + r() * d * 0.35],
				rotation: [0, r() * Math.PI, 0],
				parts: [{
					name: "blade",
					kind: "blade",
					coneGeometry: 1.5,
					geomult: wh / 1.5,
					scale: [0.35, 1, 1],
					position: [0, wh / 2, 0],
					material: { color: i % 2 ? 0x2f7d45 : 0x3f9a3c, shininess: 20 }
				}]
			});
		}
		// bubbles (rising - see tick())
		this.bubs = [];
		this.bubs.x = -w * 0.32;
		this.bubs.y0 = gy + 1.5;
		this.bubs.rise = top - gy - 2;
		for (i = 0; i < 6; i++) {
			this.bubs.push(i * this.bubs.rise / 6);
			pz.push({
				name: "bubble" + i,
				kind: "bubble",
				sphereGeometry: 0.35 + 0.25 * r(),
				position: [this.bubs.x, this.bubs.y0, -d * 0.25],
				noAlphaTest: true,
				material: { color: 0xffffff, transparent: true, opacity: 0.5, shininess: 120 }
			});
		}
		// the fish - each on its own loop, within the water (clear of the glass, the gravel, the top)
		this.swims = oz.fishes.map((color, i) => this.swimmer(color, i, hw - 6, hd - 4, gy + 3, top - 3));
	},
	init: function(opts) {
		var bowl = (opts.shape || (this.opts && this.opts.shape)) == "bowl";
		this.opts = CT.merge(opts, bowl ? {
			radius: 9,
			waterLine: 0.75,
			fishSize: 0.9,
			fishes: ["orange"]
		} : {
			width: 70,
			depth: 30,
			height: 40,
			weeds: 5,
			fishSize: 1,
			fishes: ["orange", "orange", "gold", "blue", "red", "teal"]
		}, this.opts);
	}
}, zero.core.Thing);
zero.core.Fauna.Aquarium.colors = {
	orange: 0xf28a1e,
	gold: 0xf5c518,
	blue: 0x2b78e4,
	red: 0xd9342b,
	teal: 0x22b8c4,
	white: 0xeeeeee
};
