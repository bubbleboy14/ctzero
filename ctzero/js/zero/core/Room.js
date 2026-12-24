zero.core.Room = CT.Class({
	CLASSNAME: "zero.core.Room",
	_assembled: {
		lights: 0,
		objects: 0
	},
	_tickers: [],
	_electrical: ["panel", "bulb", "gate", "elevator", "computer", "waterheater", "boiler", "generator", "hoist", "compactor", "sump", "ejector", "airhandler", "grinder", "dehumidifier", "meter", "washer", "dryer", "fan", "fridge", "microwave", "oven", "toaster", "vcr"],
	_fixtures: ["gate", "sink", "toilet", "bathtub", "shower", "hottub", "drip", "watermain", "chutehatch", "greasetrap", "floordrain", "radiator", "vent", "gym", "incinerator", "carpentry", "mirror", "sign", "planter", "aquarium", "paperroll"], // unpowered built-ins - environment.fixtures{}
	_fixnames: { gate: "door" }, // name prefix if not the kind (avoids clashing w/ electrical gateN)
	_structural: ["obstacle", "floor", "wall", "ramp", "stairs", "curtain", "boulder", "stala", "clutter"],
	_surfaces: ["obstacle", "floor", "ramp", "stairs", "boulder", "stala", "elevator", "carpentry"],
	_bumpers: ["wall", "obstacle", "boulder", "stala", "gate", "waterheater", "boiler", "generator", "hoist", "compactor", "sump", "ejector", "airhandler", "greasetrap", "grinder", "dehumidifier", "washer", "dryer", "fridge", "microwave", "oven", "toaster", "toilet", "sink", "bathtub", "hottub", "watermain", "radiator", "gym", "incinerator", "carpentry", "planter", "aquarium"],
	_wallers: ["ramp", "elevator"],
	_wallerers: ["wall", "gate"],
	_controllable: ["elevator", "waterheater", "boiler", "generator", "hoist", "compactor", "sump", "ejector", "airhandler", "grinder", "dehumidifier", "washer", "dryer", "microwave", "oven", "toaster", "toilet", "sink", "bathtub", "shower", "hottub", "watermain"],
	_togglable: ["waterheater", "boiler", "generator", "hoist", "compactor", "sump", "ejector", "airhandler", "grinder", "dehumidifier", "washer", "dryer", "microwave", "oven", "toaster", "toilet", "sink", "bathtub", "shower", "hottub", "watermain"],
	_usable: ["computer", "vcr", "radiator", "vent", "gym"],
	_openable: ["gate", "chutehatch", "ejector", "airhandler", "incinerator", "greasetrap", "dehumidifier", "washer", "dryer", "fridge", "microwave", "oven", "toaster", "toilet"],
	_interactives: {
		brittle: ["boulder", "stala"],
		frozen: ["boulder", "stala"],
		flammable: ["wall"]
	},
	_moshAxes: ["slide", "weave"],
	removables: function() {
		return this.parts.concat(this.objects);
	},
	tick: function(dts, rdts) {
		var obj;
		for (obj of this.objects)
			obj.tick && obj.tick(dts, rdts);
		for (obj of this._tickers)
			obj.tick(dts, rdts);
		if (this.particles)
			for (obj in this.particles)
				this.particles[obj].tick(dts, rdts);
		if (this.swarm)
			for (obj in this.swarm)
				this.swarm[obj].tick();
		this.perMenagerie(men => men.tick(dts));
		this.jostle();
	},
	perControllable: function(cb) {
		this.perKinds(this._controllable, cb);
		this.perChained(cb);
	},
	// lamps with pull chains (see zero.core.Appliance.Bulb.tug()) - togglable, like the
	// _togglable kinds (their chains are their controls), but just these bulbs, not the rest
	perChained: function(cb) {
		this.perKind("bulb", b => b.opts.chain && cb(b));
	},
	perTogglable: function(cb) {
		this.perKinds(this._togglable, cb);
	},
	perOpenable: function(cb) {
		this.perKinds(this._openable, cb);
	},
	perUsable: function(cb) {
		this.perKinds(this._usable, cb);
	},
	perPanel: function(cb) {
		this.perKind("panel", cb);
	},
	perMenagerie: function(cb) {
		this.perKind("menagerie", cb);
	},
	getMounts: function() {
		var mounts = [];
		this.perMenagerie(function(men) {
			mounts = mounts.concat(men.mounts());
		});
		return mounts.concat(this.objects.filter(o => o.opts.mount)); // (and the rest - eg boats: see zero.core.Boat)
	},
	getMount: function(name) {
		for (var mount of this.getMounts())
			if (!name || mount.name == name)
				return mount;
	},
	bump: function(b1, b2, moshy) {
		var axis, s1, s2, v1, v2, vd, axes = this._moshAxes;
		moshy = moshy || this.moshiness(b1) || 20;
		zero.core.current.person.sfx("thud");
		for (axis of axes) {
			s1 = b1.springs[axis];
			s2 = b2.springs[axis];
			v1 = s1.velocity || s1.boost;
			v2 = s2.velocity || s2.boost;
			vd = v2 - v1;
			s1.shove = vd * moshy;
			s2.shove = -vd * moshy;
		}
	},
	moshiness: function(b) {
		return b.upon && b.upon.opts.moshy || this.opts.moshy;
	},
	jostle: function() {
		var zcc = zero.core.current, pz = zcc.people, you = zcc.person,
			b = you && you.body, rz = b && b.radii, pname, pbod, moshy;
		if (!b) return;// this.log("jostle() aborting - no body");
		moshy = this.moshiness(b);
		if (!moshy) return;
		var pos = b.position();
		for (pname in pz) {
			pbod = pz[pname].body;
			if ((pname == you.name) || (pbod.upon != b.upon)) continue;
			pbod.bounds.setFromObject(pbod.group);
			pbod.overlaps(pos, rz, true) && this.bump(b, pbod, moshy);
		}
	},
	regTicker: function(ticker) {
		this._tickers.push(ticker);
	},
	unregTicker: function(ticker) {
		CT.data.remove(this._tickers, ticker);
	},
	eject: function(person, port, remove) {
		var bod = person.body, wall = port && port.opts.wall,
			sz = bod.springs, pz = bod.positioners, dist = 500; // revise
		person.putBack(); // (whatever's held from here - eg a tape - goes back: see Person.carry())
		person.body.setFriction(false, true);
		person.unride();
		if (wall == 0) {
			delete sz.slide.bounds;
			sz.slide.target -= dist;
			pz.slide.min -= dist;
		} else if (wall == 1) {
			delete sz.weave.bounds;
			sz.weave.target += dist;
			pz.weave.max += dist;
		} else if (wall == 2) {
			delete sz.slide.bounds;
			sz.slide.target += dist;
			pz.slide.max += dist;
		} else if (wall == 3) {
			delete sz.weave.bounds;
			sz.weave.target -= dist;
			pz.weave.min -= dist;
		} else {
			delete sz.bob.bounds;
			sz.bob.target -= dist;
			pz.bob.min -= dist;
		}
		setTimeout(remove ? person.remove : bod.hide, 500);
	},
	inject: function(person, port) {
		var bod = person.body, wall, prop = "bob", inpos,
			sz = bod.springs, amount = -50; // revise -> should be axis diameter
		bod.setFriction(false, true);
		if (port) {
			wall = port.opts.wall;
			prop = this._moshAxes[wall % 2];
			if (wall == 1 || wall == 2)
				amount *= -1;
			person.body.setPositioners(port.position(), false, true);
			// we start out behind the door's wall (see below) - nothing under us there - so we
			// stand on whatever's under where we walk out to (eg an upper floor's hallway)
			// until we're in (see Body.setBob())
			inpos = port.position().clone();
			inpos[prop == "slide" ? "z" : "x"] -= amount;
			bod.arriving = this.getSurface(inpos, bod.radii);
		}
		sz[prop].ebound = false;
		sz[prop].value += amount;
		sz[prop].target += amount;
		delete sz[prop].bounds;
		bod.positioners[prop].unbounded = true;
		bod.show();
		setTimeout(function() {
			sz[prop].target -= 2 * amount;
		}, 500);
		setTimeout(function() {
			sz[prop].ebound = true;
			delete bod.arriving;
			bod.bindAxis(prop);
			bod.setFriction(true, true);
			bod.setBounds();
		}, 2000);
	},
	dynFloor: function(pos) {
		var zcu = zero.core.util;
		zcu.ray.set(pos, zcu.downVec);
		var isec = zcu.ray.intersectObject(this.thring)[0];
		return isec && isec.point.y;
	},
	getTop: function(pos) {
		return this.shelled ? this.dynFloor(pos) : this.getBounds().min.y + 1;
	},
	within: function(pos, radii, checkY, kind, prop) {
		kind = kind || "elemental";
		prop = prop || "kind";
		for (var i = 0; i < this.objects.length; i++) {
			obj = this.objects[i];
			if (obj.opts[prop] == kind && obj.overlaps(pos, radii, checkY))
				return obj;
		}
	},
	getFires: function(quenched, lit) {
		var fires = this.objects.filter(item => item.opts.state == "plasma");
		if (quenched)
			fires = fires.filter(item => item.quenched);
		else if (lit)
			fires = fires.filter(item => !item.quenched);
		return fires;
	},
	getFire: function(pos, quenched, lit) {
		var fires = this.getFires(quenched, lit);
		return pos ? zero.core.util.closest(pos, fires) : fires[0];
	},
	getFeaturing: function(feature) {
		var k, t, item, featurings = [];
		for (k of this._interactives[feature]) {
			for (t in this[k]) {
				item = this[k][t];
				if (item.opts[feature])
					featurings.push(item);
			}
		}
		return featurings;
	},
	getPerson: function(thing, allowed) {
		var name, person, zc = zero.core,
			peeps = zc.current.people, touching = zc.util.touching;
		for (name in peeps) {
			if (allowed && !allowed[name] && (name != allowed))
				continue;
			person = peeps[name];
			if (touching(thing, person.body, 50, false, true))
				return person;
		}
	},
	getPanel: function(overlapper) {
		return this.getKind("panel", overlapper);
	},
	getGate: function(overlapper) {
		return this.getKind("gate", overlapper);
	},
	getComputer: function(overlapper) {
		return this.getKind("computer", overlapper);
	},
	getTogglable: function(overlapper) {
		var kind, item;
		for (kind of this._togglable) {
			item = this.getKind(kind, overlapper);
			if (item)
				return item;
		}
		const zc = zero.core, touching = zc.util.touching, ov = overlapper || zc.current.person.body;
		this.perChained(b => item = item || (b.controls && touching(ov, b, 50) && b));
		return item || undefined;
	},
	getInteractive: function(overlapper, feature) {
		var item, touching = zero.core.util.touching;
		for (item of this.getFeaturing(feature))
			if (touching(overlapper, item, 50, false, true))
				return item;
	},
	getBrittle: function(overlapper) {
		return this.getInteractive(overlapper, "brittle");
	},
	getFrozen: function(overlapper) {
		return this.getInteractive(overlapper, "frozen");
	},
	getFlammable: function(overlapper) {
		return this.getInteractive(overlapper, "flammable");
	},
	getObject: function(pos, radii, checkY, kind, prop) {
		var k, w, o, obst, wobst;
		for (k of this._bumpers) {
			for (o in this[k]) {
				obst = this[k][o];
				if (obst.opts[prop] == kind && obst.overlaps(pos, radii, checkY))
					return obst;
			}
		}
		for (k of this._wallers) {
			if (this[k]) {
				for (o in this[k]) {
					obst = this[o];
					for (w of this._wallerers) {
						if (obst[w]) {
							for (k in obst[w]) {
								wobst = obst[k];
								if (wobst.overlaps(pos, radii, checkY))
									return wobst;
							}
						}
					}
				}
			}
		}
		return this.within(pos, radii, checkY, kind, prop);
	},
	getSolid: function(pos, radii, checkY, objectsOnly) {
		return this[objectsOnly ? "within" : "getObject"](pos, radii, checkY, "solid", "state");
	},
	surfaces: function(nameOnly) {
		var k, n, sz = [];
		for (k of this._surfaces) {
			if (this[k]) {
				for (n in this[k])
					sz.push(nameOnly ? n : this[n]);
			}
		}
		return sz;
	},
	getSurface: function(pos, radii, topmost) {
		var val, top, winner, test = function(obj) {
			if (obj) {
				val = obj.getTop(pos);
				if (topmost || val <= pos.y) {
					if (!top || val > top) {
						top = val;
						winner = obj;
					}
				}
			}
		}, flo, surfaces = this.surfaces();
		test(this.getSolid(pos, radii, false, true));
		for (flo of surfaces)
			flo.overlaps(pos, radii) && test(flo);
		this.shelled && test(this);
		return winner;
	},
	getPeak: function(pos, radii, topmost) {
		return (this.getSurface(pos, radii, topmost) || this).getTop(pos);
	},
	ebound: function(spr, bod) {
		if (!bod.group || !bod.radii || !this.isReady()) return;
		if (bod.riding && bod.riding.opts.free) // (its mount keeps itself in bounds - eg a boat, on its water: see zero.core.Boat)
			return bod.obstructed[spr.name] = null;
		var p = zero.core.util.posser(bod.placer.position),
			sprax = bod.positioner2axis(spr.name);
		p[sprax] = spr.target;
		var solid = this.getSolid(p, bod.radii, true);
		if (solid && solid == bod.reclining) // sitting/lying on it - we overlap it on purpose
			solid = null;
		bod.obstructed[spr.name] = solid;
		if (solid) {
			if (!p.x && !p.z) // spawning (meh?)
				spr.target = spr.value = solid.bounds.max[sprax] + 100;
			else
				spr.target = spr.value;
		}
	},
	setVolumes: function() {
		if (this.speaker) {
			for (var s of Object.values(this.speaker))
				if (s.playing)
					s.setVolume();
		}
		if (this.elemental)
			for (var s of Object.values(this.elemental))
				s.setVolume();
	},
	setBounds: function() {
		this._.preboundz.forEach(f => f());
		this._.setBounds(this.getPlacer());
		this.perKind("region", reg => reg.onReady(reg.basicBound)); // (an environment's menageries' regions - their members
		// are placed, once it's bounded: see buildEnvFauna(), Collection.preassemble())
//		this.bounds = this.bounds || new THREE.Box3();
//		this.bounds.setFromObject(this.getPlacer());
//		if (this.floor0)
//			this.bounds.min.y = this.floor0.position().y;
		Object.values(zero.core.current.people).forEach(function(person) {
			var pb = person.body;
			pb.onReady(pb.setBounds);
		});
		this.objects.forEach(furn => furn.onReady(furn.setBounds));
		for (var kind of this._structural) {
			if (this[kind])
				for (var item in this[kind])
					this[kind][item].setBounds();
		}
		this.rain && this.rain.rebound();
		this.fog && this.fog.rebound();
		this.onbound && this.onbound(this);
		this._.postboundz.forEach(f => f());
	},
	setFriction: function(grippy) {
		this.grippy = this.opts.grippy = grippy;
		Object.values(zero.core.current.people).forEach(function(person) {
			person.setFriction();
		});
	},
	assembled: function() {
		var az = this._assembled;
		if (az.lights == this.lights.length &&
			az.objects == this.objects.length &&
			this._.assembled) {
				this.setBounds();
				if (this.opts.automatons.length)
					zero.core.auto.init(this.opts.automatons, this._.built);
				else
					this._.built();
			}
	},
	it: function(kind, cb) {
		var thaz = this;
		return function() {
			thaz._assembled[kind] += 1;
			(typeof cb == "function") ? cb() : thaz.assembled();
		};
	},
	cut: function(index, down) {
		var cl = this.cameras.length;
		if (typeof index != "number")
			index = (cl + (this._cam + (down ? -1 : 1))) % cl;
		this._cam = zero.core.camera.current = index;
		zero.core.camera.perspective();
		zero.core.camera.setSprings(20);
		zero.core.camera.move(this.cameras[this._cam]);
		return index;
	},
	updateCameras: function() {
		this.bounds.setFromObject(this.getPlacer());
		var min = this.bounds.min, max = this.bounds.max,
			dpos = this.cameras[0], cpos;
		if (!dpos) {
			cpos = zero.core.camera.position();
			dpos = [cpos.x, cpos.y, cpos.z];
		}
		this.cameras = this.opts.cameras = [dpos].concat([
			[ min.x, min.y, min.z],
			[ max.x, min.y, min.z],
			[ min.x, max.y, min.z],
			[ min.x, min.y, max.z],
			[ max.x, max.y, min.z],
			[ max.x, min.y, max.z],
			[ min.x, max.y, max.z],
			[ max.x, max.y, max.z]
		]);
	},
	addCamera: function(cam) {
		this.log("adding camera");
		if (this.opts.cameras.indexOf(cam) == -1)
			this.opts.cameras.push(cam);
		this.cameras.push(cam);
		this._cam = -1;
	},
	setLights: function(lights, cb) {
		var lig, c = 0, up = function() {
			c += 1;
			(c == lights.length) && cb();
		};
		this.log("setting lights");
		this.clearLights();
		if (!lights.length) return cb();
		for (lig of lights)
			this.addLight(lig, up, true);
	},
	addLight: function(light, cb, opts2) {
		this.log("adding light");
		if (light.variety != "ambient" && !light.position)
			light.position = [0, 0, 0];
		var part = this.attach(CT.merge(light, {
			kind: "light",
			thing: "Light"
		}), this.it("lights", cb));
		this.lights.push(part);
		(opts2 == true) && this.opts.lights.push(light);
		return part;
	},
	removeLight: function(light) {
		var index = this.lights.indexOf(light);
		this.lights.splice(index, 1);
		this.opts.lights.splice(index, 1);
		this._assembled.lights -= 1;
		this.detach(light.name);
	},
	addObject: function(obj, cb) {
		this.log("adding object");
		var part = this.attach(obj, this.it("objects", cb));
		this.objects.push(part);
		return part;
	},
	removeObject: function(obj) {
		var thing;
		if (obj.removed)
			return this.log("already removed", obj.name);
		this.log("removing object", obj.name);
		for (var i = 0; i < this.objects.length; i++)
			if (this.objects[i].name == obj.name)
				thing = this.objects[i];
		CT.data.remove(this.objects, thing);
		this._assembled.objects -= 1;
		this.detach(obj.name);
	},
	getObjects: function(secondaries) { // (the zone's own - not the environment's built in ones: see _builtins)
		var obz = this.objects.filter(o => !o.opts.builtin);
		return secondaries ? obz : obz.filter(o => !o.opts.secondary);
	},
	clear: function(retain_lights, unload) {
		if (retain_lights) {
			if (this.thring) {
				this.group.remove(this.thring);
				delete this.thring;
			}
			var group = this.group;
			group.children.forEach(function(child) {
				if (!child.type.endsWith("Light"))
					group.remove(child);
			});
		} else
			unload ? this.unload() : this.remove();
	},
	clearLights: function() {
		var i, lz = this.lights, ln = lz.length;
		for (i = ln - 1; i >= 0; i--)
			this.removeLight(lz[i]);
	},
	clearBox: function() {
		var opts = this.opts, detach = this.detach;
		opts.shell && detach("shell");
		opts.outside && detach("sky");
		this._structural.forEach(function(cat) {
			opts[cat] && opts[cat].parts.forEach(part => detach(part.name));
		});
	},
	clearObjects: function() {
		this.opts.objects.forEach(this.removeObject);
		this._builtins.forEach(this.removeObject);
	},
	unload: function() {
		this.log("UNLOADING!");
		zero.core.auto.unload();
		this.unammoize();
		this.remove();
	},
	getPlacer: function() {
		this.placer = this.placer || this.thring || this.getGroup();
		return this.placer;
	},
	getGroup: function() {
		this.group = this.group || new THREE.Object3D();
		return this.group;
	},
	postassemble: function() {
		var opts = this.opts;
		opts.lights.forEach(this.addLight);
		opts.cameras.forEach(this.addCamera);
		opts.objects.forEach(this.addObject);
		this._builtins.forEach(this.addObject);
	},
	addEnv: function(ename) {
		var thaz = this;
		this.attach({
			name: ename,
			kind: "particles",
			thing: "Particles",
			bounder: this
		});
		setTimeout(function() {
			thaz[ename].rebound();
		});
	},
	buildNatural: function(variety) { // flora or fauna...
		var pz = this.opts.parts, s,
			zcn = zero.core.natural, omap = zcn.omap(variety);
		for (s in omap)
			pz.push(zcn.setter(variety, s, omap[s]));
	},
	// an environment's menageries (eopts.menageries: { name: { collection (a Fauna set - eg "cavern"), or kinds ([...])
	// and count (of each); area: "room" (the default), a part's name, or [x0, x1, z0, z1, y] - a region (invisible:
	// its top, at y, the creatures' ground); air (a region's: how high over it its fliers fly - eg bats - up to; default
	// 300) } }) - built in, like its objects: never saved, and apart from the zone's own
	// (opts.menagerie - see zero.core.natural, the pop page)
	buildEnvFauna: function() {
		var pz = this.opts.parts, mz = this._envFauna || {}, name, m, a, within;
		for (name in mz) {
			m = mz[name];
			a = m.area || "room";
			within = (a == "room") ? null : a;
			if (Array.isArray(a)) {
				within = name + "_area";
				pz.push({
					name: within,
					kind: "region",
					thing: "Thing",
					boxGeometry: [a[1] - a[0], 2, a[3] - a[2]],
					position: [(a[0] + a[1]) / 2, a[4] - 1, (a[2] + a[3]) / 2],
					air: m.air || 300,
					material: { visible: false }
				});
			}
			pz.push({
				name: name + "_menagerie",
				kind: "menagerie",
				builtin: true,
				subclass: zero.core.Fauna.Menagerie,
				collection: m.kinds || m.collection,
				count: m.count || 1,
				within: within || undefined,
				withiner: this // (its within's found on this room - not zero.core.current's: it's still the last one)
			});
		}
	},
	buildStruct: function(cat) {
		var opts = this.opts, base = opts[cat];
		if (!base || !base.parts || !base.parts.length)
			return;
		var dz = base.dimensions, sdz,
			tx = base.texture || opts.texture,
			stepper = base.stepper || opts.stepper,
			thing = "Thing", d2g = zero.core.util.d2g;
		if (["floor", "ramp", "stairs", "curtain", "clutter"].includes(cat))
			thing = CT.parse.capitalize(cat);
		base.parts.forEach(function(side, i) {
			sdz = side.dimensions || dz;
			opts.parts.push(CT.merge(side, {
				name: cat + i,
				kind: cat,
				thing: thing,
				texture: tx,
				stepper: stepper,
				scuff: base.scuff || opts.scuff, // (see zero.core.util.scuff())
				material: base.material,
				geometry: sdz && d2g(sdz),
				castShadow: opts.shadows && !side.noshad,
				receiveShadow: opts.shadows && !side.noshad
			}));
		});
	},
	// carryables (opts.carryable - eg a chair: see zero.base.carpentry): pick one up (see
	// Person.pickUp()) and it's lifted out of the room (lift(): no longer bumped into, sat on,
	// clicked), carried; set it down (Person.drop()) and it's placed back in (placePiece()) - wherever
	// you put it, for this visit (the room's data isn't changed: next time, it's where it was)
	// the nearest carryable to pos (world - eg a hand) within reach (across the floor - and not
	// too far up or down), else undefined
	carryable: function(pos, reach) {
		var near, d, p, check = function(t) {
			if (!t || !t.opts.carryable || t.opts.ensemble || t.removed || !t.isReady()) return;
			p = t.position(null, true);
			d = Math.hypot(p.x - pos.x, p.z - pos.z);
			if (d < reach && Math.abs(p.y - pos.y) < 100) {
				reach = d;
				near = t;
			}
		};
		Object.values(this.carpentry || {}).forEach(check);
		this.objects.forEach(check);
		return near;
	},
	// (a carryable) out of the room - returns its opts, to rebuild it from (see placePiece()), less
	// what its build added (its parts)
	lift: function(thing) {
		var piece = Object.assign({}, thing.opts, { parts: [] });
		// (not its build's hookups: the room assembling it - iterator - or where it went)
		["iterator", "scene", "anchor"].forEach(k => delete piece[k]);
		zero.core.click.unregister(thing);
		if (this.objects.includes(thing))
			this.removeObject(thing);
		else
			this.detach(thing.name);
		this.resolidify();
		return piece;
	},
	// (a carryable) back in the room, from its opts (see lift() - eg at a new position: see
	// Person.drop()) - solid again once it's built. (onplace(thing): eg vu.clix registering it)
	// (not place() - that's Thing's: positioning, as it builds)
	placePiece: function(piece) {
		var thing = piece.fixture ? this.attach(piece)
			: this.addObject(piece, function() {}); // (a cb: not assembled() - the room's already built)
		thing.onReady(() => {
			thing.simpleBound();
			setTimeout(this.resolidify, 300); // (after simpleBound()'s 200)
			this.onplace && this.onplace(thing);
		});
		return thing;
	},
	// the physics' static boxes (see solidify()) again - eg a carryable's been moved
	resolidify: function() {
		var zc = zero.core, tmat;
		if (!this._ammoized || !this.asolids || this.removed) return;
		tmat = zc.util.transMat();
		this.asolids.forEach(zc.ammo.delRigid);
		this.asolids = this.solidify((p, sz) => zc.ammo.rigid(0, p, sz, null, tmat));
	},
	// the nearest of a kind (eg "vcr") to pos (world), within dist - else undefined
	nearKind: function(kind, pos, dist) {
		var name, thing, d, near;
		if (!this[kind]) return;
		for (name in this[kind]) {
			thing = this[kind][name];
			if (!thing || !thing.isReady()) continue;
			d = thing.position(null, true).distanceTo(pos);
			if (d < dist) {
				dist = d;
				near = thing;
			}
		}
		return near;
	},
	elecBase: function(cat) {
		var appz = this.opts.electrical.appliances;
		if (!appz[cat])
			appz[cat] = { parts: [] };
		return appz[cat];
	},
	fixBase: function(cat) {
		var fixz = this.opts.fixtures;
		if (!fixz[cat])
			fixz[cat] = { parts: [] };
		return fixz[cat];
	},
	// fixtures (environment.fixtures{}) are unpowered built-ins - sinks, toilets, doors -
	// built like electrical appliances (same subclasses), but flagged fixture (so the
	// builder saves them back to fixtures{}) and powered: false (never plugged in)
	elecPart: function(cat, app, i, fixture) {
		var base = this[fixture ? "fixBase" : "elecBase"](cat), pbase = {
			kind: cat
		}, zca = zero.core.Appliance;
		if (fixture) {
			pbase.fixture = true;
			pbase.powered = false;
		} else
			pbase.circuit = base.circuit || "default";
		if (cat == "panel")
			pbase.thing = "Panel";
		else if (cat == "carpentry") // fixture carpentry - same Shelf (or Shelving) the furn builder makes
			pbase.thing = zero.core.Shelf.thing(app.variety);
		else if (cat == "mirror") // fixture mirror - placed by position/rotation, not wall: 0-3
			pbase.thing = "Mirror";
		else if (cat == "sign") // a sign - a notice, a plate, a board (see zero.core.Sign) - placed like a mirror
			pbase.thing = "Sign";
		else if (cat == "planter") // a potted plant - see zero.core.Flora.Planter
			pbase.subclass = zero.core.Flora.Planter;
		else if (cat == "aquarium") // a fish tank - see zero.core.Fauna.Aquarium
			pbase.subclass = zero.core.Fauna.Aquarium;
		else if (cat == "paperroll") // toilet paper, paper towels - see zero.core.PaperRoll
			pbase.subclass = zero.core.PaperRoll;
		else if (cat == "waterheater")
			pbase.subclass = zca.WaterHeater;
		else if (cat == "watermain")
			pbase.subclass = zca.WaterMain;
		else if (cat == "chutehatch")
			pbase.subclass = zca.ChuteHatch;
		else if (cat == "airhandler")
			pbase.subclass = zca.AirHandler;
		else if (cat == "greasetrap")
			pbase.subclass = zca.GreaseTrap;
		else if (cat == "floordrain")
			pbase.subclass = zca.FloorDrain;
		else if (cat == "hottub")
			pbase.subclass = zca.HotTub;
		else
			pbase.subclass = zca[CT.parse.capitalize(cat)];
		if (typeof i != "number")
			i = base.parts.length;
		return CT.merge(app, {
			index: i,
			name: (cat == "carpentry" ? app.variety : (fixture && this._fixnames[cat] || cat)) + i
		}, pbase);
	},
	addElec: function(cat, part, index) {
		return this.attach(this.elecPart(cat, part, index));
	},
	addFix: function(cat, part, index) {
		return this.attach(this.elecPart(cat, part, index, true));
	},
	buildAppliances: function(cat) {
		var oz = this.opts;
		oz.parts = oz.parts.concat(this.elecBase(cat).parts.map((a, i) => this.elecPart(cat, a, i)));
	},
	buildFixtures: function() {
		var oz = this.opts, cat;
		for (cat of this._fixtures)
			if (oz.fixtures[cat])
				oz.parts = oz.parts.concat(oz.fixtures[cat].parts.map((a, i) => this.elecPart(cat, a, i, true)));
	},
	buildElectrical: function() {
		var oz = this.opts, pz = oz.parts,
			el = oz.electrical, appy = zero.core.Appliance;
		appy.initCircuits(el.circuits);
		this._electrical.forEach(this.buildAppliances);
	},
	// the shell's floor, its own look - shell.floor: { texture, repeat ([x, z]), material } - as
	// the box's bottom face (a material per face: the shell's on the rest), not a plane laid
	// over it (which fought the shell's floor, right under it)
	floorize: function(shelly, fopts) {
		const zcu = zero.core.util, wall = shelly.material,
			floor = new THREE["Mesh" + (shelly.opts.matcat || "Phong") + "Material"](CT.merge(fopts.material, {
				side: THREE.BackSide
			}));
		if (fopts.texture) {
			floor.map = zcu.texture(fopts.texture);
			if (fopts.repeat) {
				floor.map.wrapS = floor.map.wrapT = THREE.RepeatWrapping;
				floor.map.repeat.set(fopts.repeat[0], fopts.repeat[1]);
			}
			zcu.texUpOnLoad(floor);
		}
		const fscuff = ("scuff" in fopts) ? fopts.scuff : shelly.opts.scuff;
		fscuff && zcu.scuff(floor, fscuff);
		shelly.thring.material = [wall, wall, wall, floor, wall, wall]; // (box faces: +x -x +y -y +z -z)
	},
	preassemble: function() {
		var opts = this.opts, os = opts.shell, oso,
			d2g = zero.core.util.d2g;
		if (os) {
			oso = CT.merge({
				name: "shelly",
				kind: "shell",
				receiveShadow: opts.shadows,
				geometry: d2g(os.dimensions),
				material: CT.merge({ // (shell.material: its own - eg a color, tinting its texture)
					side: THREE.BackSide
				}, os.material)
			}, os);
			if (opts.texture && !oso.texture)
				oso.texture = opts.texture;
			if (opts.scuff && !("scuff" in oso))
				oso.scuff = opts.scuff;
			if (os.floor) // its own floor (see floorize())
				oso.onbuild = shelly => this.floorize(shelly, os.floor);
			opts.parts.push(oso);
			this.hardbounds = new THREE.Box3();
			var hbmin = this.hardbounds.min,
				hbmax = this.hardbounds.max;
			this.xyz(function(dim, i) {
				hbmin[dim] = hbmax[dim] = os.dimensions[i] / 2;
				hbmin[dim] *= -1;
			});
		}
		opts.outside && opts.parts.push({
			name: "sky",
			kind: "celestial",
			matcat: "Basic",
			sphereGeometry: true,
			texture: opts.outside,
			scale: [opts.skyscale, opts.skyscale, opts.skyscale],
			material: {
				side: THREE.BackSide
			}
		});
		opts.fog && opts.parts.push(CT.merge({
			name: "fog",
			kind: "particles",
			thing: "Particles",
			bounder: this
		}, opts.fogOpts)); // (over its preset - eg a thin, dark haze)
		opts.rain && opts.parts.push({
			name: "rain",
			kind: "particles",
			thing: "Particles",
			bounder: this
		});
		// its own particles (opts.particles: [{ preset (a zero.base.particles kind - eg spores),
		// position, posVariance (spread them around it), ... }] - eg a moldy basement's spores)
		(opts.particles || []).forEach((p, i) => opts.parts.push(CT.merge(p, {
			name: "particles" + i,
			kind: "particles",
			thing: "Particles"
		})));
		this._structural.forEach(this.buildStruct);
		["flora", "fauna"].forEach(this.buildNatural);
		this.buildEnvFauna();
		this.buildElectrical();
		this.buildFixtures();
	},
	_ammoize: function() {
		var zc = zero.core, rigid = zc.ammo.rigid,
			bz = this.bounds, rz = this.radii,
			bmin = bz.min, bmax = bz.max,
			x2 = rz.x * 2, y2 = rz.y * 2, z2 = rz.z * 2,
			tmat = zc.util.transMat(),
			rig = (p, s) => rigid(0, p, s, null, tmat);
		// the floor and walls: thick slabs (T), out past the room's bounds - their inner faces right
		// at them. (they were 1 thick, centered there: fast things - eg a dropped soft body, its
		// nodes moving ~5 units a step - went right through)
		const T = 60, T2 = T / 2;
		this.asurfs = [
			rig({
				x: 0, y: bmin.y - T2, z: 0
			}, {
				x: x2 + 2 * T, y: T, z: z2 + 2 * T
			}),
			rig({
				x: bmin.x - T2, y: 0, z: 0
			}, {
				x: T, y: y2, z: z2 + 2 * T
			}),
			rig({
				x: bmax.x + T2, y: 0, z: 0
			}, {
				x: T, y: y2, z: z2 + 2 * T
			}),
			rig({
				x: 0, y: 0, z: bmin.z - T2
			}, {
				x: x2, y: y2, z: T
			}),
			rig({
				x: 0, y: 0, z: bmax.z + T2
			}, {
				x: x2, y: y2, z: T
			})
		];
		this.asolids = this.solidify(rig);
	},
	// static boxes for the room's solid things (bumpers - see _bumpers - but those that move:
	// see _movers), from their world bounds, for physics (eg clutter) to collide with. axis-
	// aligned: a rotated thing gets its whole bounding box. (flat things, eg chainlink walls, get
	// 1 unit of thickness)
	_movers: ["gate"], // (a static box would stay put while it opens)
	solidify: function(rig) {
		const solids = [], box = new THREE.Box3(), c = new THREE.Vector3(), sz = new THREE.Vector3();
		let k, n, t, o;
		for (k of this._bumpers) {
			if (this._movers.includes(k)) continue;
			for (n in this[k]) {
				t = this[k][n];
				o = t && (t.outerGroup ? t.outerGroup() : t.group);
				if (!o) continue;
				o.updateWorldMatrix(true, false); // (its ancestors' too - setFromObject() only does its own)
				box.setFromObject(o);
				if (box.isEmpty()) continue;
				box.getCenter(c);
				box.getSize(sz);
				solids.push(rig({ x: c.x, y: c.y, z: c.z },
					{ x: Math.max(1, sz.x), y: Math.max(1, sz.y), z: Math.max(1, sz.z) }));
			}
		}
		return solids;
	},
	ammoize: function() {
		if (this._ammoized) return;
		this._ammoized = true;
		this.onReady(() => zero.core.ammo.onReady(this._ammoize));
	},
	unammoize: function() {
		this._ammoized && this.asurfs.concat(this.asolids || []).forEach(zero.core.ammo.delRigid);
	},
	components: function() {
		var o, cz = [{
			identifier: "Room: " + this.name,
			owners: this.opts.owners
		}], ppref = this.name + " furnishings";
		for (o of this.opts.objects)
			cz = cz.concat(zero.core.util.components(o, ppref));
		return cz;
	},
	setShadows: function(shouldShad) {
		this.opts.receiveShadow = shouldShad;
		camera.setShadows(shouldShad);
	},
	// a zone's default lights (from the config, or the server's - zones get them when created: ctone spawners.room())
	_stockLights: [{
		variety: "ambient"
	}, {
		variety: "directional",
		color: 0xcccccc,
		intensity: 0.8,
		position: [0.5, 0.5, 0.1]
	}, {
		variety: "directional",
		color: 0xeeeeee,
		position: [-1, 1, -0.3]
	}],
	// unset lights: none, or just the stock ones - not chosen (see init(): an environment's lights apply instead)
	stockLights: function(lz) {
		if (!lz || !lz.length) return true;
		const key = l => JSON.stringify(l.map(i => [i.variety, i.color || null, i.intensity || null, i.position || null])),
			cfg = core.config.ctzero.room, k = key(lz);
		return [this._stockLights, cfg && cfg.lights].some(s => s && s.length && key(s) == k);
	},
	init: function(opts) {
		var eopts = opts.environment && CT.require("environments." + opts.environment, true);
		if (eopts && eopts.lights && eopts.lights.length && this.stockLights(opts.lights)) // (its lights - copied: the
			opts = CT.merge({ lights: JSON.parse(JSON.stringify(eopts.lights)) }, opts); // zone builder edits them, saving them to the zone)
		this.opts = opts = CT.merge({
			material: CT.merge(opts.material, eopts && eopts.material)
		}, opts, eopts, this.opts, {
			lights: [],  // Lights
			objects: [], // regular Things
			cameras: [],
			automatons: [],
			electrical: {
				circuits: { default: {} },
				appliances: {}
			},
			fixtures: {},
			skyscale: 10000,
			shadows: false
		});
		this.setShadows(opts.shadows);
		// the environment's own objects (eg styx's river - a Pool: swum in, so it's an object - see within()), added
		// after the zone's own (whose objects[] would otherwise win the merge above) - built in: not the zone's
		// furnishings (the builders leave them be - see opts.builtin), never saved
		this._builtins = ((eopts && eopts.objects) || []).map(o => CT.merge({ builtin: true }, o));
		this._envFauna = eopts && eopts.menageries; // (its menageries - built in too: see buildEnvFauna())
		this.shelled = !!opts.stripset;
		if (opts.outside && !this.shelled) {
			opts.material.transparent = true;
			opts.material.opacity = opts.material.opacity || 0;
		}
		this.lights = [];
		this.objects = [];
		this.cameras = [];
		this.automatons = [];
		this.onReady(zero.core.util.procRoomCbs);
		zero.core.util.onCurPer(() => this.setFriction(opts.grippy));
	}
}, zero.core.Thing);