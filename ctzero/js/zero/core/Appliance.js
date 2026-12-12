zero.core.Appliance = CT.Class({
	CLASSNAME: "zero.core.Appliance",
	powered: true, // false -> never plugged into a circuit (eg Toilet). plumbing is a separate trait (Leaker)
	setPower: function(p) { // override?
		this.power = p;
	},
	plug: function(circuit) {
		this.circuit = zero.core.Appliance.circuit(circuit);
		this.circuit.plug(this);
	},
	unplug: function() {
		if (!this.circuit) return;
		this.circuit.unplug(this);
		delete this.circuit;
	},
	do: function(order) {
		this.log("do:", order);
	},
	sound: function(name) { // skips sounds that aren't mapped (optional ones like ding, lid)
		const aud = zero.core.Appliance.audio[name];
		aud && this.sfx(aud);
	},
	onremove: function() {
		this.unambient();
		this.unplug();
	},
	initCircuit: function() {
		const oz = this.opts, appy = zero.core.Appliance;
		if (!this.powered) return;
		if (oz.ownCircuit) {
			appy.circuit(oz.circuit).plug(appy.circuit(this.name));
			return this.plug(this.name);
		}
		this.plug(oz.circuit);
	},
	// a door (a part) out to target ({ position, rotation } - like slides()), held open while
	// anyone's at it (see attended() - like a Gate's doorway: it won't close on you), then back
	// to where it was. onopen: once it's open (and right away, if it's already open/opening);
	// onclose: once it's closed again. (eg Fridge, Microwave, Oven - see open())
	swing: function(door, target, onopen, onclose, wait) {
		const back = {}, xyz = ["x", "y", "z"], closer = () => {
			if (this.removed) return;
			if (this.attended())
				return setTimeout(closer, 500);
			door.slides(back, () => {
				door._swinging = false;
				onclose && onclose();
			});
		};
		if (door._swinging)
			return onopen && onopen();
		door._swinging = true;
		for (const kind in target) {
			back[kind] = {};
			for (const dim in target[kind])
				back[kind][dim] = door.opts[kind] ? door.opts[kind][xyz.indexOf(dim)] : 0;
		}
		door.slides(target, () => {
			onopen && onopen();
			setTimeout(closer, wait || 5000);
		});
	},
	// anyone standing at it? (within reach of its middle, on the floor plane)
	attended: function() {
		const pz = zero.core.current.people, oz = this.opts, me = this.position(null, true),
			reach = Math.max(oz.width || 40, oz.depth || 40) / 2 + 60;
		let p, bod, bp;
		for (p in pz) {
			bod = pz[p].body;
			if (!bod || !bod.placer || bod.removed) continue;
			bp = bod.placer.position;
			if (Math.hypot(bp.x - me.x, bp.z - me.z) < reach)
				return true;
		}
		return false;
	},
	// containers (eg a fridge, microwave, oven - see zero.core.Appliance.containers): what's in
	// it (opts.contents - food: [{ name, area }], shapes from zero.base.food), each at one of its
	// stowSpots() (local positions, inside its interior - per class, set in its preassemble():
	// this._spots - grouped by area: see stowAreas(), freeSpot()). take one (lookInside()) and you're holding it (Person.carry() - like a tape
	// off a shelf: back here when you leave - or eat it: see Item.eat()). in a game, its
	// treasure goes in when it's opened (see vu.game.dropper.stash())
	isContainer: function() {
		return !!this.stowSpots().length;
	},
	stowSpots: function() {
		return this._spots || [];
	},
	// its spots, by area (eg a fridge's "main" and "freezer" - this._areas, set with _spots)
	// - { area: [spot indices] }. (no areas set: they're all "main")
	stowAreas: function() {
		return this._areas || { main: this.stowSpots().map((s, i) => i) };
	},
	// a free spot (index) for item - in its area (item.area, else its food's - eg ice cream's
	// "freezer": see zero.base.food - else "main"), else anywhere free. (-1 if it's full)
	freeSpot: function(item) {
		const used = Array.from((this._stowed || new Map()).values()).map(t => t._spot),
			food = zero.base.food[item.food || item.name],
			area = this.stowAreas()[item.area || (food && food.keep) || "main"] || [],
			free = i => !used.includes(i);
		let i = area.find(free);
		if (i === undefined)
			i = this.stowSpots().findIndex((s, j) => free(j));
		return i;
	},
	stock: function() { // (also what Shelf calls its items - see zero.core.Item.home())
		const oz = this.opts;
		oz.contents = oz.contents || [];
		return oz.contents;
	},
	// (one of its contents) inside it - at a free spot in its area (see freeSpot()), scaled down to
	// fit (opts.contentScale). (i - a number: it's already in its stock - eg stow())
	placeItem: function(item, i) {
		const cz = this.stock(), spots = this.stowSpots(), food = zero.base.food.get(item.food || item.name);
		if (!spots.length || !food) return this.log("placeItem(): can't place", item.name);
		typeof i == "number" || cz.includes(item) || cz.push(item);
		const spot = this.freeSpot(item);
		if (spot < 0) return this.log("placeItem(): no room for", item.name); // (still in its stock)
		const sc = this.opts.contentScale || 0.5, thing = this.attach({
			name: "content" + (this._stowCount = (this._stowCount || 0) + 1),
			kind: "content",
			position: spots[spot].slice(),
			scale: [sc, sc, sc],
			parts: [food]
		});
		thing._spot = spot;
		this._stowed = this._stowed || new Map();
		this._stowed.set(item, thing);
	},
	removeItem: function(item) {
		const thing = this._stowed && this._stowed.get(item);
		CT.data.remove(this.stock(), item);
		if (thing) {
			this._stowed.delete(item);
			this.detach(thing.name);
		}
	},
	stow: function() { // (its contents, inside - once it's built: see init())
		this.isContainer() && this.stock().forEach(this.placeItem);
	},
	// a world position inside, for a stashed treasure (its first spot)
	stowPosition: function() {
		const s = this.stowSpots()[0] || [0, 0, 0];
		return this.placer.localToWorld(new THREE.Vector3(s[0], s[1], s[2]));
	},
	// play: open it up, and take something (if there's anything)
	lookInside: function() {
		const per = zero.core.current.person;
		per.touch(this, () => this.open(() => {
			const cz = this.stock();
			if (!cz.length)
				return per.sayone(["there's nothing in here", "it's empty", "nothing good"]);
			CT.modal.choice({
				prompt: "take something?",
				data: cz.map(item => ({ name: item.name, item: item })),
				cb: sel => per.carry(zero.core.Item.carriable(sel.item, this)) && this.removeItem(sel.item)
			});
		}));
	},
	lookbutt: function() {
		return CT.dom.button("look inside", this.lookInside);
	},
	// (eaten - see Item.eat()) gone for this visit, but back next time: its contents (the room's
	// opts) get it back as it's removed (see unstow())
	eaten: function(item) {
		this._eaten = this._eaten || [];
		this._eaten.push(item);
	},
	unstow: function() { // (as it's removed - eg leaving the zone)
		const cz = this.stock();
		(this._eaten || []).forEach(item => cz.includes(item) || cz.push(item));
		this._eaten = [];
	},
	rebuild: function() {
		this.opts = CT.merge(zero.core.Appliance.tmpopts(this), this.opts);
		this.refresh();
		this.start && setTimeout(this.start, 200);
	},
	init: function(opts) {
		this.opts = CT.merge(opts, zero.core.Appliance.tmpopts(this), {
			circuit: "default"
		}, this.opts);
		if ("powered" in this.opts) // per-instance override, eg Room sets powered: false on fixtures
			this.powered = this.opts.powered;
		if (zero.core.Appliance.containers.includes(this.opts.kind))
			this.opts.lockable = true; // (in a game, a container can be locked - see vu.game.Scene.unlock())
		this.onReady(this.initCircuit);
		this.onReady(this.stow);
	}
}, zero.core.Thing);

zero.core.Appliance.varieties = ["panel", "bulb", "gate", "elevator", "computer", "waterheater", "boiler", "generator", "meter", "washer", "dryer", "fan", "fridge", "microwave", "oven", "vcr"]; // electrical
zero.core.Appliance.fixtures = ["gate", "sink", "toilet", "bathtub"]; // unpowered built-ins (see Room._fixtures)
zero.core.Appliance.kinds = function() { // everything built as an Appliance, either way
	const zca = zero.core.Appliance;
	return zca.varieties.concat(zca.fixtures.filter(f => !zca.varieties.includes(f)));
};
zero.core.Appliance.containers = ["fridge", "microwave", "oven"]; // (things go in them - see stow())
zero.core.Appliance.templates = {}; // filled in by one

zero.core.Appliance.tmpopts = function(app) {
	const tz = zero.core.Appliance.templates[app.vlower];
	return tz && tz[app.opts.variety];
};