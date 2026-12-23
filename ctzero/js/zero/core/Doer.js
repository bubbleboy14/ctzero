zero.core.Doer = CT.Class({
	CLASSNAME: "zero.core.Doer",
	recliners: {
		lie: function(target) {
			var bod = this.person.body, tp = target.position(),
				os = bod.springs.orientation, TAU = 2 * Math.PI,
				// (its world yaw - eg a piece of an ensemble turns with it: see Shelving)
				yaw = new THREE.Euler().setFromQuaternion(target.placer.getWorldQuaternion(new THREE.Quaternion()), "YXZ").y;
			bod.lying = true;
			this.recliners.from(target);
			// lie tips us back around our own x axis (Body's YXZ rotation order), so our head
			// ends up opposite our facing - turn to the bed's yaw, putting our head toward its
			// local -z (its headboard end, by convention - and where heads went back when lie
			// always tipped around the room's x axis). nearest equivalent angle, so no big spin
			// (lieTurn: eg a futon's bed, lain across - along its x. restOffset(): eg that bed's
			// middle, in front of the futon's position - see Shelf.stateShift())
			const roff = target.restOffset ? target.restOffset() : 0;
			bod.adjust("position", "x", tp.x + Math.sin(yaw) * roff);
			bod.adjust("position", "z", tp.z + Math.cos(yaw) * roff);
			yaw += target.opts.lieTurn || 0;
			os.target = yaw + TAU * Math.round((os.target - yaw) / TAU);
		},
		sit: function(target) {
			var bod = this.person.body, tp = target.position(),
				vec = zero.core.util.vector(bod.position(), tp, true);
			bod.sitting = true;
			this.recliners.from(target);
			bod.springs.orientation.target += Math.PI;
			bod.adjust("position", "x", vec.x * 2 / 3, true);
			bod.adjust("position", "z", vec.z * 2 / 3, true);
		},
		// remember where we were standing (outside target - we approached it) so stand() can
		// put us back there, and what we're reclining on - Body treats it as what we're upon
		// (so we end up at its real top) and ignores its bounds (we're overlapping it now)
		from: function(target) {
			var bod = this.person.body, sz = bod.springs;
			bod.reclining = target;
			bod.reclinedFrom = { weave: sz.weave.value, slide: sz.slide.value };
		},
		rest: function(target, variety, cb) {
			var per = this.person;
			variety = variety || "lie";
			per.gesture(variety);
			this.recliners[variety](target);
			per.body.radSwap(variety);
			cb && this.timeout(cb);
		},
		recline: function(target, variety, cb, instant) {
			if (typeof target == "string")
				target = zero.core.current.room[target];
			var per = this.person,
				recliner = () => this.recliners.rest(target, variety, cb);
			if (variety == "sit" && target.opts.sittable === false)
				return per.say("i can't sit there");
			if (variety == "lie" && target.opts.lieable === false) // (eg a futon, folded up)
				return per.say("i can't lie down there");
			per.body.onReady(() => instant ? recliner() : per.approach(target, recliner));
		}
	},
	lighters: {
		phrases: {
			nofire: ["i don't see anything to light the torch", "where's the fire?", "i don't see a fire"],
			notorch: ["i don't see a torch", "i'd need a torch", "i need a torch to light that"],
			failed: ["dag nab it", "must be wet", "why won't this light", "almost got it"]
		},
		getTorch: function(cb) {
			var per = this.person, torch = zero.core.current.room.torch;
			if (!torch)
				return per.say(CT.data.choice(this.lighters.phrases.notorch));
			per.get(torch, cb);
		},
		lightTorch: function(cb, nobuff) {
			var per = this.person, lz = this.lighters,
				lightable = zero.core.current.room.getFire(per.body.position(), false, true),
				doLight = () => lz.tryLight(per.holding("torch", true).fire, cb, () => lz.lightTorch(cb, true));
			if (!lightable)
				return per.say(CT.data.choice(lz.phrases.nofire));
			per.approach(lightable, () => lz.leanAnd(doLight), false, false, null, nobuff);
		},
		lightFire: function(lightable, cb, nobuff) {
			var retry = () => this.lighters.lightFire(lightable, cb, true),
				doLight = () => this.lighters.tryLight(lightable, cb, retry);
			this.person.approach(lightable, () => this.lighters.leanAnd(doLight), false, false, null, nobuff);
		},
		leanAnd: function(cb) {
			this.person.body.springs.bow.target = Math.PI / 8;
			this.timeout(cb);
		},
		tryLight: function(lightable, cb, fb) {
			var per = this.person;
			per.thruster.thrust(per.holding("torch"));
			this.timeout(() => this.lighters.checkLight(lightable, cb, fb));
		},
		checkLight: function(lightable, cb, fb) {
			var per = this.person, lz = this.lighters;
			per.thruster.unthrust(per.holding("torch"));
			lightable.quenched ? per.say(CT.data.choice(lz.phrases.failed), fb) : (cb && cb());
		}
	},
	blowers: {
		blow: function(name, cb, wait) {
			var per = this.person, side = per.holding(name);
			per.thruster.drink(side);
			this.timeout(() => this.blowers.unblow(side, cb), wait || 3000);
		},
		unblow: function(side, cb) {
			var per = this.person;
			per.thruster.undrink(side);
			per.watch();
			cb && cb();
		}
	},
	riders: {
		mount: function(mount, cb, instant) {
			var p = this.person, b = p.body;
			instant && b.setPositioners(mount.position(), false, true);
			mount.onmount && mount.onmount(p); // (eg a boat's: the rider, aboard)
			mount.rider = p;
			b.riding = mount;
			zero.core.camera.angle("behind", null, null, true);
			mount.ambience("walk");
			p.go();
			cb && cb();
			CT.event.emit("mount", mount.name);
		},
		dismount: function(mount) {
			var bod = this.person.body;
			delete bod.riding;
			const land = mount.landing && mount.landing(); // (eg a boat's: the nearest shore)
			mount.unmount();
			zero.core.camera.angle("preferred");
			if (land)
				bod.setPositioners(land, false, true);
			else
				bod.adjust("position", "y", mount.position().y);
		}
	},
	givers: {
		approach: function(item, recip, cb) {
			this.person.chase(recip.body, () => this.givers.hand(item, recip, cb));
		},
		hand: function(item, recip, cb) {
			var per = this.person, side = per.holding(item);
			if (!side)
				return per.say("i don't have that");
			per.thruster.thrust(side);
			this.timeout(() => this.givers.check(item, recip, cb));
		},
		check: function(item, recip, cb) {
			var per = this.person;
			per.target = recip.name;
			per.thruster.unthrust(per.holding(item));
			delete per.target;
			per.holding(item) ? this.givers.approach(item, recip, cb) : cb();
		}
	},
	give: function(item, recip, cb) {
		var cur = zero.core.current;
		if (typeof recip == "string")
			recip = (recip == "player") ? cur.person : cur.people[recip];
		if (!recip)
			return this.person.say("i don't see that person");
		this.givers.approach(item, recip, cb);
	},
	ride: function(mount, cb, instant) {
		if (typeof mount == "string")
			mount = zero.core.current.room.getMount(mount);
		var domount = () => this.riders.mount(mount, cb, instant),
			mountonready = () => mount.onReady(domount);
		instant ? mountonready() : this.person.chase(mount, mountonready);
	},
	unride: function() {
		var mount = this.person.body.riding;
		mount && this.riders.dismount(mount);
	},
	recline: function(target, variety, cb, instant) {
		this.recliners.recline(target, variety, cb, instant);
	},
	light: function(lightable, cb) {
		if (typeof lightable == "string")
			lightable = zero.core.current.room[lightable];
		var lz = this.lighters, torch = this.person.holding("torch", true),
			lightFire = () => lz.lightFire(lightable, cb),
			lightTorch = () => lz.lightTorch(lightFire);
		if (torch) {
			if (torch.fire.quenched)
				lightTorch();
			else
				lightFire();
		} else
			lz.getTorch(lightTorch);
	},
	blow: function(horn, cb) {
		var per = this.person;
		horn = horn || "horn";
		if (typeof horn == "string")
			horn = per.holding(horn, true) || zero.core.current.room[horn];
		if (!horn)
			return per.say("what horn?");
		var name = horn.name,
			blowHorn = () => this.blowers.blow(name, cb),
			getHorn = () => per.get(horn, blowHorn);
		per.holding(name) ? blowHorn() : getHorn();
	},
	timeout: function(cb, interval) {
		this.timer = setTimeout(cb, interval || 1000);
	},
	stop: function() {
		delete this.person;
		clearTimeout(this.timer);
	},
	init: function(opts) {
		this.opts = opts;
		this.person = opts.person;
	}
});