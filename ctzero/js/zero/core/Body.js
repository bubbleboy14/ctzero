zero.core.Body = CT.Class({
	CLASSNAME: "zero.core.Body",
	_xyz: ["weave", "bob", "slide"],
	_yoff: true,
	obstructed: {},
	positioner2axis: function(pname) {
		return zero.core.util.xyz[this._xyz.indexOf(pname)];
	},
	axis2positioner: function(axis) {
		return this._xyz[zero.core.util.xyz.indexOf(axis)];
	},
	wbs: function() {
		var wbs = {}, springz = this.springs;
		this._xyz.forEach(function(dim, i) {
			wbs[dim] = springz[dim].target;
		});
		return wbs;
	},
	shove: function(direction, magnitude, multiplier, bobToo, prop) {
		var sz = this.springs, p2a = this.positioner2axis,
			amount = (magnitude || 1) * (multiplier || 1000), axis;
		prop = prop || "shove";
		for (axis of this._xyz)
			if (bobToo || (axis != "bob"))
				sz[axis][prop] = direction[p2a(axis)] * amount;
	},
	assembled: function() {
		this.log("built body!");
		this.head.body = this;
		this.torso = new zero.core.Torso({
			body: this,
			bmap: this.bmap,
			bones: this.bones,
			onbuild: this._.built
		});
		this.spine = new zero.core.Spine({
			body: this,
			bones: this.bones,
			hbones: this.head.bones
		});
		this._.setPositioners();
		this._.setFlippers();
		this._.setGrowers();
		this._.setBounds();
		this.wear();
	},
	// (re)dresses it: opts.outfit (see zero.core.outfit), or a new one
	wear: function(outfit) {
		if (outfit !== undefined)
			this.opts.outfit = outfit;
		zero.core.outfit.wear(this);
	},
	setUvmap: function(name) {
		this.remap(name);
		zero.core.fur.shed(this);
		this.wear();
	},
	furOpts: function(oz) {
		return zero.core.outfit.fur(this, oz);
	},
	setFriction: function(grippy, vertical) {
		var s = this.springs;
		this.grippy = s.slide.hard = s.weave.hard = s.orientation.hard = grippy;
		if (vertical) {
			s.bob.hard = grippy;
			s.bob.acceleration = grippy ? -1000 : 0;
		}
		if (core.config.ctzero.camera.vr && this.person == zero.core.current.person) {
			if (!s.shake.hard) {
				s.shake.hard = s.nod.hard = true; // gives control to headset
				this.tickers.shake.stop();
				this.tickers.nod.stop();
			}
		}
	},
	_lookers: {
		watcher: [0, 5, 15],
		looker: [0, 5, 15],
		lookAt: [0, 5, 60],
		lookHigh: [0, 10, 60],
		polar: [0, 40, 0]
	},
	_lcolors: {
		watcher: 0xff0000,
		looker: 0x0000ff
	},
	_looker: function(name) {
		var lopts = {
			name: name,
			position: this._lookers[name],
			boxGeometry: [1, 1, 5],
			material: {
			    color: this._lcolors[name] || 0x00ff00,
			    visible: core.config.ctzero.helpers
			}
		};
		if (name == "polar") {
			lopts.anchor = this.getPlacer();
			lopts.parts = [{
				name: "tilter",
				parts: [{
					name: "watcher",
					position: [0, 0, 150],
					boxGeometry: [1, 1, 5],
					material: {
					    color: 0x00ff00,
					    visible: core.config.ctzero.helpers
					}
				}]
			}, {
				name: "directors",
				rotation: [0, Math.PI, 0],
				parts: zero.core.util.directorize()
			}];
		} else
			lopts.bone = 4;
		this.opts.parts.push(lopts);
	},
	preassemble: function() {
		var pz = zero.core.util.directorize(this.opts.parts);
		Object.keys(this._lookers).forEach(this._looker);
		pz.push({
			name: "gotar",
			anchor: camera.scene
		});
		pz.push({
			name: "bubbletrail",
			kind: "particles",
			thing: "Particles"
		});
		pz.push({
			name: "splash",
			kind: "particles",
			thing: "Particles",
			position: [0, -100, 0]
		});
	},
	// a bone-attached collider preset (zero.base.clothes.colliders) - skipped if this body
	// doesn't have the bone
	kbone: function(p) {
		const bi = (this.bones || []).findIndex(b => b.name == p.bone);
		if (bi == -1)
			return this.log("kbone(): no", p.bone, "bone - skipping", p.name, "collider");
		this.attach(CT.merge({
			bone: bi
		}, {
			name: p.name + "kin",
			kind: "kinebody",
			onbuild: zero.core.ammo.kbody,
			material: {
				transparent: true,
				opacity: 0
			}
		}, JSON.parse(JSON.stringify(p))));
	},
	// shared kinematic colliders: presets from zero.base.clothes.colliders, ref-counted by user
	// (the body itself, garments...) - so two garments wanting the same preset (or a garment
	// wanting a body default) share one, and it stays until its last user lets go
	collide: function(cname, user) {
		const cz = zero.base.clothes.colliders, cols = this._colliders;
		if (!cz[cname])
			return this.log("collide(): unknown collider", cname);
		const users = cols[cname] = cols[cname] || [];
		if (users.includes(user)) return;
		users.push(user);
		users.length == 1 && this.onReady(() => {
			if (this._colliders[cname] == users) // not let go (uncollide()) in the meantime
				cz[cname].forEach(p => this.kbone(p));
		});
	},
	uncollide: function(cname, user) {
		const users = this._colliders[cname];
		if (!users || !users.includes(user)) return;
		CT.data.remove(users, user);
		if (users.length) return;
		delete this._colliders[cname];
		let p, k;
		for (p of zero.base.clothes.colliders[cname]) {
			k = this[p.name + "kin"];
			if (!k) continue; // skipped (no such bone) or not built yet
			k.thring && k.thring.userData.physicsBody && zero.core.ammo.unKinematic(k.thring);
			this.detach(k.name);
		}
	},
	_ammoize: function() { // garments add extras (see Garment.colliders)
		zero.base.clothes.defaultColliders.forEach(c => this.collide(c, this));
	},
	ammoize: function() {
		if (this._ammoized) return;
		this._ammoized = true;
		this.onReady(this._ammoize);
	},
	boundOnRoom: function() {
		var zcc = zero.core.current;
		if (zcc.room && zcc.room.bounds)
			this.setBounds();
		else
			setTimeout(this.boundOnRoom, 500);
	},
	_applyMod: function(gopts) {
		for (var op in gopts)
			for (var dim in gopts[op])
				this.springs[dim].target = gopts[op][dim];
	},
	adjust: function(property, dimension, value, additive, thring) {
		if (property == "position") {
			var s = this.springs[this.axis2positioner(dimension)];
			if (additive)
				s.target += value;
			else
				s.target = value;
			s.value = s.target;
		} else if (additive)
			(thring || this.placer)[property][dimension] += value;
		else
			(thring || this.placer)[property][dimension] = value;
	},
	holding: function(side, variety) {
		var item = this.held[side];
		return (item && variety) ? item[variety] : item;
	},
	move: function(ropts) {
		ropts.body && this._applyMod(ropts.body);
		this.torso.move(ropts);
		this.spine.move(ropts.spine);
	},
	resize: function(ropts) {
		ropts.body && this._applyMod(ropts.body);
		this.torso.resize(ropts);
		this.spine.resize(ropts.spine);
		zero.core.util.onRoomReady(this.boundAndBob);
	},
	_rads: {},
	_bounds: {},
	// half-extents of the body mesh itself - its rest-pose geometry bounds at world scale -
	// unlike this.radii (from the whole group's bounds), which include gear, held items (a
	// sword held out front adds a lot of depth), and whatever pose we're in
	coreRadii: function() {
		const m = this.thring, g = m && m.geometry;
		if (!g) return this.radii;
		g.boundingBox || g.computeBoundingBox();
		const b = g.boundingBox, s = m.getWorldScale(new THREE.Vector3());
		return {
			x: (b.max.x - b.min.x) * s.x / 2,
			y: (b.max.y - b.min.y) * s.y / 2,
			z: (b.max.z - b.min.z) * s.z / 2
		};
	},
	radSwap: function(posture) {
		var rz = this._rads, bz = this._bounds, ob, w, w2, h,
			pz = this.group.position, vec = zero.core.util.vec;
		if (!rz.stand) {
			rz.stand = rz.sit = CT.merge(this.radii);
			ob = bz.stand = bz.sit = this.bounds;
			rz.lie = {
				x: rz.stand.x,
				y: this.coreRadii().z, // lying on our back: our own depth is our height off the bed
				z: rz.stand.y
			}
			bz.lie = new THREE.Box3(vec([ob.min.x, ob.min.z, ob.min.y]),
				vec([ob.max.x, ob.max.z, ob.max.y]));
			w = 10;
			h = 100;
			w2 = 2 * w
			rz.crouch = {
				x: rz.stand.x + w2,
				y: rz.stand.y - h,
				z: rz.stand.z + w2
			};
			bz.crouch = new THREE.Box3(vec([ob.min.x - w, ob.min.y, ob.min.z - w]),
				vec([ob.max.x + w, ob.max.y - h, ob.max.z + w]));
		}
		var isStand = posture == "stand",
			isCrouch = posture == "crouch";
		if (isStand || isCrouch)
			delete this.reclining;
		this._yoff = isStand || isCrouch;
		if (isStand)
			pz.y = pz.z = 0;
		else if (posture == "sit")
			pz.y = -2 * this._yoffset;
		else if (posture == "lie") {
			pz.z = -this._yoffset;
			pz.y = 0; // no lift - we're upon the bed (Body.reclining), so homeY already puts
			// us at its top + radii.y (lying radii.y is our standing depth, ie half our thickness)
		}
		this.bounds = bz[posture];
		this.radii = rz[posture];
		delete this.homeY;
		this.setHomeY();
		this.setBob(true);
	},
	boundAndBob: function() {
		if (this.removed)
			return this.log("boundAndBob() aborting - already removed");
		this.basicBound(true);
		this.setBob(true);
	},
	equipper: function(g, held, bagger) { // if held or bagger, g is side.....
		var az = this.torso.arms, bz = this.bones, bm = this.bmap, xpos = 5,
			gmap = this.gearmap, gars = this.garments, gthing, propts = {},
			itemz = this.items, heldz = this.held, bagged = this.bagged,
			per = this.person, boz = this.opts, bod = this, isitem, isgarment;
		return function(gdata) {
			var gkey = gdata.key || gdata.fakeKey;
			if (bod.isGeared(gkey))
				return bod.log("equipper(): already geared: " + gkey);
			if (!("bone" in gdata)) {
				if (bagger) {
					propts.rotation = [-Math.PI * 7 / 8, 0, 0];
					propts.position = [(g == "left") ? xpos : -xpos, -20, -10];
					propts.bone = (bagger == "back") ? bm[g].arm.shoulder : bm[g].leg.hip;
				} else if (held)
					propts.bone = bm[g].arm.wrist; // ad-hoc held item
				else // side? sub? part?
					propts.bone = zero.core.util.gear2bone(gdata.kind, null, null, null, bm); // (ours: we may not be current yet)
			}
			if (!gdata.thing)
				gdata.thing = held ? "Item" : "Garment";
			isgarment = gdata.thing == "Garment";
			isitem = gdata.thing == "Item";
			if (isitem)
				propts.person = per;
			else if (isgarment) {
				propts.wearer = bod; // for colliders (see Garment) - pulled out of opts by Garment.init()
				boz.adder && (propts.clothAdder = boz.adder);
			}
			const side = g; // (a held item's carry pose - see carry() - on once it's built, off once it's gone)
			let mine;
			gthing = mine = gmap[gkey] = zero.core.util.thing(CT.merge(propts, gdata, {
				bones: bz,
				onbuild: held && function() {
					az[side].hand.grasp();
					mine && mine.opts.carry && bod.carry(side, mine.opts.carry);
				},
				onremove: held && function() {
					az[side].hand.release();
					mine && mine.opts.carry && bod.uncarry(side);
				}
			}));
			if (bagger)
				bagged[bagger][g] = gthing;
			else if (isgarment)
				gars[gdata.name] = gthing;
			else if (isitem)
				heldz[g] = itemz[gdata.name] = gthing;
		};
	},
	// a held item's carry (its opts.carry - an arm pose, zero.core.Thruster.thrusters.arms[carry] - eg "present": held up
	// in front, an hourglass): the arm's posed, and held there (its swing paused - see Thruster.set()) - till uncarry()
	carry: function(side, pose) {
		const per = this.person, th = per && per.thruster, arm = this.torso.arms[side];
		if (!th || !arm) return;
		const t = th.thrusters.arms[pose];
		arm.setSprings(t.both ? CT.merge(t.both, t[side]) : t);
		arm.pause();
		this._carrying = Object.assign(this._carrying || {}, { [side]: pose });
	},
	uncarry: function(side) {
		const arm = this.torso.arms[side], th = this.person && this.person.thruster;
		if (!arm || !this._carrying || !this._carrying[side]) return;
		delete this._carrying[side];
		th && arm.setSprings(th.thrusters.arms.unthrust);
		arm.unpause();
	},
	// is gkey on? (not counting loading - see gear())
	isGeared: function(gkey) {
		var g = this.gearmap[gkey];
		return g && !g.removed;
	},
	// gear (a nested { [part or side]: key }) - anything not already on (see isGeared()), so
	// it's safe to pass the whole of a person's gear after adding to it
	// procedural keys: "procedural.KIND.NAME" - and for gear worn on a side, its side (and on a hand, which
	// finger): "procedural.worn_shoulder.spikes.left" - so a pair's two of them, each with its own key and
	// bone. (left off, it's filled in from where in the gear it is.) side, sub: how far down we are (eg "left", "arm")
	gear: function(gear, held, bagger, side, sub) {
		var g, gval, k, n, s, gdata, pending = this.gearing;
		for (g in gear) {
			gval = gear[g];
			if (gval) {
				if (typeof gval == "object")
					this.gear(gval, g == "held", bagger, side || (["left", "right"].includes(g) && g),
						side && g);
				else if (gval.startsWith("procedural.")) {
					[k, n, s] = gval.split(".").slice(1);
					gdata = zero.base.clothes.procedurals(k, true, true)[n];
					if (!gdata) {
						this.log("gear(): no such procedural:", gval);
						continue;
					}
					if (s)
						gdata.fakeKey = gval;
					else if (side)
						gdata.fakeKey = gval + "." + side + ((sub == "hand") ? ("." + g) : "");
					if (side)
						gdata.bone = zero.core.util.gear2bone(k, side, sub, g, this.bmap);
					this.equipper(g, held, bagger)(gdata);
				} else if (!pending[gval] && !this.isGeared(gval))
					this.load(gval, this.equipper(g, held, bagger));
			}
		}
	},
	load: function(gkey, equip) { // (see gear())
		var pending = this.gearing;
		pending[gkey] = true;
		CT.db.one(gkey, function(gdata) {
			if (!pending[gkey]) return; // ungeared while loading
			delete pending[gkey];
			equip(gdata);
		}, "json");
	},
	ungear: function(gkey, side) { // (side: a held item's hand. by limb, with no key: see Person.ungear())
		var g, gt, k, s, kz = gkey ? [gkey] : Object.keys(this.gearmap).concat(Object.keys(this.gearing));
		if (gkey && gkey.startsWith("procedural.") && !this.gearmap[gkey]) // (its side left off: see gear())
			kz = Object.keys(this.gearmap).filter(k => k.startsWith(gkey + "." + (side || "")));
		for (k of kz) {
			delete this.gearing[k]; // (still loading: see gear())
			g = this.gearmap[k];
			if (!g) continue;
			gt = g.opts.thing;
			g.remove();
			if (gt == "Garment") {
				if (this.garments[g.name] == g)
					delete this.garments[g.name];
			} else if (gt == "Item") {
				if (this.items[g.name] == g)
					delete this.items[g.name];
				if (side) // (as asked)
					delete this.held[side];
				else // whichever hand holds it
					for (s in this.held)
						if (this.held[s] == g)
							delete this.held[s];
			}
			delete this.gearmap[k];
		}
	},
	bag: function(key, area, side) {
		var gopts = {};
		gopts[side] = key;
		this.gear(gopts, false, area);
	},
	unbag: function(area, side) {
		var g = this.bagged[area][side], k = g.opts.key || g.opts.fakeKey;
		g.remove();
		if (this.gearmap[k] == g)
			delete this.gearmap[k];
		delete this.bagged[area][side];
	},
	onremove: function() {
		zero.core.outfit.off(this);
		this.ungear(); // anything else???
	},
	setBob: function(rebob) {
		var r = zero.core.current.room;
		if (!(r && r.isReady())) return;
		var pos = this.placer.position,
			otop, bobber = this.springs.bob,
			obj = this.reclining || this.arriving || r.getSurface(pos, this.radii), // sitting/lying: on the seat (porting in: see Room.inject())
			within = r.within(pos, this.radii, true),
			changed, wet = within && within.opts.state == "liquid";
		if (within != this.within) {
			this.log("within", within ? within.name : "nothing");
			changed = true;
			var toLiq = within && within.opts.state == "liquid",
				fromLiq = this.within && this.within.opts.state == "liquid";
			if (toLiq || fromLiq) {
				this.person.sfx("splash");
				toLiq && within.ambience("within");
				fromLiq && this.within.ambience("without");
			}
			this.within = within;
		}
		if (obj != this.upon) {
			this.log("upon", obj ? obj.name : "bottom");
			changed = true;
			this.upon = obj;
			bobber.floored = false;
			for (var ps of ["weave", "bob", "slide"])
				this.springs[ps].pull = obj && obj.pull && obj.pull[ps];
			this._.bounder("y", 1, obj && obj.getTop(pos));
			obj && obj.onupon && obj.onupon();
		} else if (rebob || (obj && obj.unevenTop())) {
			otop = (obj || r).getTop(pos);
			bobber.floored = otop >= bobber.value - 100;
			this._.bounder("y", 1, otop, true);
		}
		if (this.landing) {
			changed = true;
			this.flying = this.landing = false;
		}
		changed && this.setFriction(this.person.grippy && !wet && !this.flying && (obj || r).grippy,
			this.flying || wet || !bobber.hard);
	},
	curDance: function() {
		var within = this.within, dance = "walk";
		if (this.riding)
			dance = "ride";
		else if (this.flying)
			dance = "fly";
		else if (this.crawling)
			dance = "crawl";
		else if (this.climbing)
			dance = "climb";
		else if (within && within.opts.state == "liquid") {
			dance = "swim";
			(zero.core.util.ticker % 20) || this.bubbletrail.release(1);
		}
		return dance;
	},
	energy: function() {
		return this.person && this.person.energy;
	},
	grow: function(scale, additive, rebound) {
		var bb = this.boundAndBob;
		if (typeof scale == "number")
			scale = [scale, scale, scale];
		this.springs.width.target = scale[0];
		this.springs.height.target = scale[1];
		this.springs.depth.target = scale[2]; // rebound overdoing it?
		rebound && setTimeout(bb, 500) && setTimeout(bb, 1000)
			&& setTimeout(bb, 2000) && setTimeout(bb, 4000);
	},
	fznpak: function() {
		var g, gz = this.gearmap;
		if (gz.fznstreamer)
			return gz.fznstreamer;
		for (g in gz)
			if (gz[g].name == "fznpak")
				return gz[g];
		this.equipper("neck")({
			bone: 3,
			name: "fznpak",
			thing: "Garment",
			kind: "worn_neck",
			key: "fznstreamer",
			template: "zero.base.clothes.neck.fznpak"
		});
		return gz.fznstreamer;
	},
	streamify: function(chan, streamup) {
		if (chan == this.fznchan) return;
		if (!chan) return this.unstreamify();
		var fznpak = this.fznpak(), fo = fznpak.opts, pref = "fzn:";
		if (streamup)
			pref += "up:";
		fznpak.onremove = CT.stream.util.stop;
		fznpak.onReady(function() {
			fznpak[fo.fzreen].update({
				video: pref + chan
			});
		});
		this.fznchan = chan;
	},
	unstreamify: function() {
		if (this.gearmap.fznstreamer)
			this.ungear("fznstreamer");
		delete this.fznchan;
	},
	getGroup: function() {
		if (!this.group) {
			this.group = new THREE.Object3D();
			this.getPlacer().add(this.group);
		}
		return this.group;
	},
	outerGroup: function() {
		return this.getPlacer();
	},
	_tickGroup: function() {
		var pp = this.placer.position, pz = this.positioners, mount = this.riding,
			f, zc = zero.core, zcc = zc.current, zcu = zero.core.util;
		// facing (y) first, then tilts (x/z) around our OWN axes - with three's default XYZ,
		// eg lie's rotation.x tips us around the room's x axis, which rolls us onto our side
		// unless we happen to be facing along z
		this.group.rotation.order = "YXZ";
		for (f in this.flippers)
			this.group.rotation[f] = this.flippers[f].value;
		this.group.rotation.y += this.springs.orientation.value;
		this.group.scale.x = this.growers.width.value;
		this.group.scale.y = this.growers.height.value;
		this.group.scale.z = this.growers.depth.value;
		pp.y = pz.bob.value;
		this.moving = pp.x != pz.weave.value || pp.z != pz.slide.value;
		if (mount || this.moving || (this.upon && this.upon.shifting("y"))) {
			if (mount)
				mount.saddleUp(pp);
			else {
				pp.x = pz.weave.value;
				pp.z = pz.slide.value;
				this.setBob();
			}
			(this.person == zcc.person) && zcu.roomReady() && zcc.room.setVolumes();
		}
	},
	_tickPolar: function() {
		if (zero.core.camera.current != "polar")
			return;
		var sz = this.springs, pr = this.polar.group.rotation,
			tr = this.polar.tilter.group.rotation;
		tr.x = sz.theta.value;
		pr.y = sz.phi.value;
	},
	tick: function(dts) {
		this.head.tick();
		this.torso.tick();
		this.spine.tick();
		this.opts.nogo || this._tickGroup();
		this._tickPolar();
		zero.core.morphs.tick(this);
		var skeleton = this.thring.skeleton;
		this._.customs.forEach(c => c.tick(skeleton, this));
		this.bubbletrail.tick(dts);
		this.splash.tick(dts);
	},
	wave: function(wname, segs, amp) {
		if (wname != "breath") // TODO: add more...
			return this.log(wname, "wave unimplemented");
		if (this.panting) {
			segs /= 2;
			amp *= 2;
		}
		return zero.core.trig.seg(segs, amp);
	},
	init: function(opts) {
		this.opts = opts = CT.merge(this.opts, {
			castShadow: true,
			joints: zero.base.joints()
		});
		var mat = opts.material;
		if (mat && mat.opacity && !mat.alphaTest) {
			this.log("setting alphaTest to opacity " + mat.opacity);
			mat.alphaTest = mat.opacity;
		}
//		opts.frustumCulled = false; // TODO: figure out real problem and fix!!!
		this.gearmap = {};
		this.gearing = {}; // keys loading (see gear())
		this.garments = {};
		this._colliders = {}; // name: [users] - see collide()
		this.items = {};
		this.held = {};
		this.bagged = { back: {}, hip: {} };
	}
}, zero.core.Thing);