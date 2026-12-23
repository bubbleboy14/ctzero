zero.core.Appliance = CT.Class({
	CLASSNAME: "zero.core.Appliance",
	powered: true, // false -> never plugged into a circuit (eg Toilet). plumbing is a separate trait (Leaker)
	setPower: function(p) { // override?
		this.power = p;
	},
	// (its circuit's power - see Circuit.feed()) through to setPower() - unless it's shorting
	feed: function(p) {
		this._fed = p;
		this.setPower(this.shorting ? 0 : p);
		this.shorting && this.isReady() && (p ? this.fritz() : this.unfritz()); // (sparks only while it's live)
	},
	// on the fritz: shorting (opts.shorted: it starts out that way - unless it's been fixed this
	// session: see Appliance.shorts). no power gets through (see feed()): it's dead - but while
	// its circuit's live, it sparks (in bursts, zapping), smokes, and its diode (if it has one)
	// flashes orange. a screwdriver fixes it (see fixShort(), Item.screw()). opts.fritzes: false -
	// the trouble's elsewhere (eg an elevator, whose machine's shorting, in another zone - see
	// stateKey()): it's just dead (no show, nothing to fix here)
	short: function() {
		if (!this.powered || this.shorting) return false;
		this.shorting = true;
		zero.core.Appliance.shorts[this.stateKey()] = true;
		this.setPower(0);
		this.isReady() && this._fed && this.fritz();
		return true;
	},
	fixShort: function() {
		if (!this.shorting || this.opts.fritzes === false) return false;
		this.shorting = false;
		zero.core.Appliance.shorts[this.stateKey()] = false;
		this.unfritz();
		this.sound("click");
		this.setPower(this._fed || 0);
		this.setMode && this.setMode(); // (its diode, as it was - eg see Boiler)
		return true;
	},
	// (its room's name and its own - for what lasts the session) - or opts.stateKey: shared (eg
	// an elevator and its machine, in different zones: one's shorting, so's the other)
	// water (a plumbed one - see Appliance.plumbed): is its main (opts.main - default "building")
	// open? (see Appliance.WaterMain). onWater(): its main's just been opened or shut
	watered: function() {
		return zero.core.Appliance.watered(this.opts.main);
	},
	onWater: function(open) {},
	stateKey: function() {
		const r = zero.core.current.room;
		if (this.opts.stateKey) return this.opts.stateKey;
		return (r ? r.name : "") + ":" + this.name;
	},
	// where its sparks fly from: opts.fritzAt (a local position), else its diode, else its top
	fritzSpot: function() {
		const oz = this.opts, d = this.diode;
		if (oz.fritzAt) return oz.fritzAt;
		if (d && d.opts && d.opts.position) return d.opts.position;
		return [0, this.getRadii().y, 0];
	},
	diodeColor: function(c) { // (a Bulb diode - or a plain glowing part: see Generator)
		const d = this.diode;
		if (!d || !d.isReady || !d.isReady()) return;
		if (d.setColor) return d.setColor(c);
		d.material && d.material.color.setHex(c);
		d.material && d.material.emissive && d.material.emissive.setHex(c);
	},
	// the show (see short()): sparks and smoke (its own parts, ticked here), bursts, the flashing
	fritz: function() {
		if (this._fritzTick || this.opts.fritzes === false) return;
		const pos = this.fritzSpot(), origin = new THREE.Vector3(), zcu = zero.core.util;
		this.sparks = this.attach({
			name: "sparks",
			kind: "particles",
			thing: "Particles",
			drip: false, // (bursts - see below)
			count: 24,
			velocity: [0, 50, 0],
			acceleration: [0, -160, 0],
			velVariance: [90, 50, 90],
			dissolve: 0.6,
			pmat: {
				opacity: 0,
				alphaTest: 0.1,
				shininess: 150,
				color: 0xffe9a0, // (electric: white-hot yellow - not a fire's red)
				emissive: 0xffb030,
				transparent: true
			},
			position: pos
		});
		this.smoke = this.attach({
			name: "smoke",
			kind: "particles",
			thing: "Particles",
			size: 3,
			sizeVariance: 4,
			position: [pos[0], pos[1] + 4, pos[2]]
		});
		this._fritzTick = dts => {
			if (this.removed) return this.unfritz();
			this.sparks.isReady() && this.sparks.tick(dts);
			this.smoke.isReady() && this.smoke.tick(dts);
		};
		zcu.ontick(this._fritzTick);
		const burst = () => {
			if (this.removed || !this.shorting) return;
			this.sound("zap");
			this.sparks.isReady() && this.sparks.release(6 + CT.data.random(10), origin);
			this._fritzer = setTimeout(burst, 400 + CT.data.random(2400));
		};
		this._fritzer = setTimeout(burst, 300);
		this._flash = 0;
		this._flasher = setInterval(() => {
			if (this.removed) return this.unfritz();
			this.diodeColor((this._flash = 1 - this._flash) ? 0xff8800 : 0x000000);
		}, 250);
	},
	unfritz: function() {
		clearTimeout(this._fritzer);
		clearInterval(this._flasher);
		if (this._fritzTick) {
			zero.core.util.untick(this._fritzTick);
			delete this._fritzTick;
		}
		if (!this.removed)
			["sparks", "smoke"].forEach(p => this[p] && this.detach(p));
		delete this.sparks;
		delete this.smoke;
	},
	// (see init()) on the fritz from the start? (opts.shorted - or as it was left this session)
	initShort: function() {
		const sz = zero.core.Appliance.shorts, key = this.stateKey();
		this.shorting = this.powered && ((key in sz) ? sz[key] : !!this.opts.shorted);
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
		this.onReady(this.initShort); // (before it's plugged in: shorting, nothing gets through)
		this.onReady(this.initCircuit);
		this.onReady(this.stow);
		this.onReady(() => this.shorting && this._fed && this.fritz());
	}
}, zero.core.Thing);

zero.core.Appliance.varieties = ["panel", "bulb", "gate", "elevator", "computer", "waterheater", "boiler", "generator", "hoist", "compactor", "sump", "ejector", "airhandler", "grinder", "dehumidifier", "meter", "washer", "dryer", "fan", "fridge", "microwave", "oven", "toaster", "vcr"]; // electrical
zero.core.Appliance.fixtures = ["gate", "sink", "toilet", "bathtub", "shower", "hottub", "drip", "watermain", "chutehatch", "greasetrap", "floordrain", "radiator", "vent", "gym", "incinerator"]; // unpowered built-ins (see Room._fixtures)
zero.core.Appliance.kinds = function() { // everything built as an Appliance, either way
	const zca = zero.core.Appliance;
	return zca.varieties.concat(zca.fixtures.filter(f => !zca.varieties.includes(f)));
};
zero.core.Appliance.shorts = {}; // shorting this session (see short()) - stateKey() -> true/false (fixed)
zero.core.Appliance.containers = ["fridge", "microwave", "oven", "toaster"]; // (things go in them - see stow())
// water: a second network (like the circuits - see Appliance.circuitry): mains (see WaterMain),
// shut for the session (main name -> true) - and what's on them (plumbed: they've got water only
// while theirs is open - see Appliance.watered()), in any zone
zero.core.Appliance.mains = {};
zero.core.Appliance.plumbed = ["sink", "bathtub", "shower", "hottub", "toilet", "washer", "waterheater", "drip"];
zero.core.Appliance.watered = function(main) {
	return !zero.core.Appliance.mains[main || "building"];
};
// (main: open or shut) and everything on it, here, told (see Appliance.onWater())
zero.core.Appliance.setMain = function(main, open) {
	const zca = zero.core.Appliance, r = zero.core.current.room;
	zca.mains[main] = !open;
	r && r.perKinds(zca.plumbed, app => (app.opts.main || "building") == main && app.isReady() && app.onWater(open));
};
zero.core.Appliance.templates = {}; // filled in by one

zero.core.Appliance.tmpopts = function(app) {
	const tz = zero.core.Appliance.templates[app.vlower];
	return tz && tz[app.opts.variety];
};

// drains: the water's way out - a third network (see mains). a sewer (a plumbed appliance's opts.sewer - default
// "building") is the basin everything on it drains into (an Ejector's, in some zone - see Appliance.Ejector), and its
// pump, which keeps it down: a toilet's flush, a sink's running water, a washer's - and the building's other tenants,
// all the time (inflow) - raise it (see drain()). once it's full (backed up - see backedUp()), nothing on it drains,
// in any zone: toilets overflow, sinks fill and stay full (see Leaker.drainage()). its pump runs (pumping: on, as last
// seen in its zone - or, never seen, as it starts out), between onLevel and offLevel. and its grease trap (see
// Appliance.GreaseTrap) fills with what the kitchen sinks send down (and the building's, slowly): full, they drain slowly.
// it's kept for the session - while its ejector's not around (watched), it's played out as it's looked at (see sewer())
zero.core.Appliance.sewers = {};
zero.core.Appliance.sewerDefaults = {
	level: 0.3, // (0 - empty - to 1: backed up)
	grease: 0.55, // (the grease trap's: full at 1)
	pumping: true,
	running: false,
	inflow: 0.002, // (a fraction of the basin a second - the rest of the building: full in ~8 minutes, its pump off)
	greaseRate: 0.0004, // (~20 minutes to fill the trap, from empty)
	pumpRate: 0.06,
	onLevel: 0.6,
	offLevel: 0.15,
	catchUp: 1800 // (seconds - at most)
};
zero.core.Appliance.sewer = function(name) {
	const zca = zero.core.Appliance, now = Date.now();
	name = name || "building";
	let s = zca.sewers[name];
	if (!s)
		s = zca.sewers[name] = CT.merge({ at: now }, zca.sewerDefaults);
	if (!s.watched) // (its ejector's here: it steps it itself - see Ejector.tick())
		for (let t = Math.min(s.catchUp, (now - s.at) / 1000); t > 0; t--)
			zca.sewerStep(s, Math.min(1, t));
	s.at = now;
	return s;
};
// a moment (dts seconds) of a sewer: in, and pumped out. returns "start" or "stop" if its pump just did
zero.core.Appliance.sewerStep = function(s, dts) {
	let change;
	s.level = Math.min(1, s.level + s.inflow * dts);
	s.grease = Math.min(1, s.grease + s.greaseRate * dts);
	if (s.pumping && !s.running && s.level >= s.onLevel) {
		s.running = true;
		change = "start";
	} else if (s.running && (!s.pumping || s.level <= s.offLevel)) {
		s.running = false;
		change = "stop";
	}
	if (s.running)
		s.level = Math.max(0, s.level - s.pumpRate * dts);
	return change;
};
// something going down the drain (amount: of the basin - eg a flush's 0.03), and, from a kitchen sink, grease
zero.core.Appliance.drain = function(name, amount, grease) {
	const s = zero.core.Appliance.sewer(name);
	s.level = Math.min(1, s.level + amount);
	grease && (s.grease = Math.min(1, s.grease + grease));
};
zero.core.Appliance.backedUp = function(name) {
	return zero.core.Appliance.sewer(name).level >= 1;
};

// heat: another network (like the water mains and the sewers) - the boiler's (see Boiler), by name (opts.heat
// - default "building"), in any zone: on (it's running: powered, switched on, not shorting - as of when its zone
// was last loaded: it carries on that way), switched (its own switch - kept for the session) and temp (the
// pipes' - 0, cold, to 1: warming while it runs, cooling while it doesn't - caught up by time whenever it's
// asked for). radiators (see Radiator) warm and cool with it. (it starts out running, and hot - till a
// boiler says otherwise: switched off, shorting, its circuit off)
zero.core.Appliance.heats = {};
zero.core.Appliance.heatDefaults = {
	on: true,
	temp: 1,
	warmRate: 1 / 60, // (cold to hot: a minute)
	coolRate: 1 / 240 // (hot to cold: four)
};
zero.core.Appliance.heating = function(name) {
	name = name || "building";
	const hs = zero.core.Appliance.heats, now = Date.now();
	let h = hs[name];
	if (!h)
		h = hs[name] = CT.merge({ name: name, at: now }, zero.core.Appliance.heatDefaults);
	const dts = (now - h.at) / 1000;
	h.at = now;
	h.temp = h.on ? Math.min(1, h.temp + dts * h.warmRate) : Math.max(0, h.temp - dts * h.coolRate);
	return h;
};

// hot water: another network (like heating()) - a water heater's (see WaterHeater), by name (opts.hot - default
// "building"), in any zone: on (it's heating: powered, switched on, not shorting - as of when its zone was last loaded:
// it carries on that way), switched (its own switch - kept for the session) and temp (the tank's - 0, cold, to 1:
// heating up while it's on, slowly cooling while it isn't - caught up by time whenever it's asked for). the hot taps
// (sinks, tubs - see Sink.hotness()) run as hot as it is. (it starts out on, and hot - till a water heater says
// otherwise: switched off, shorting, its circuit off)
zero.core.Appliance.hots = {};
zero.core.Appliance.hotDefaults = {
	on: true,
	temp: 1,
	warmRate: 1 / 180, // (cold to hot: three minutes)
	coolRate: 1 / 600 // (hot to cold: ten - a tank holds its heat a while)
};
zero.core.Appliance.hotwater = function(name) {
	name = name || "building";
	const hs = zero.core.Appliance.hots, now = Date.now();
	let h = hs[name];
	if (!h)
		h = hs[name] = CT.merge({ name: name, at: now }, zero.core.Appliance.hotDefaults);
	const dts = (now - h.at) / 1000;
	h.at = now;
	h.temp = h.on ? Math.min(1, h.temp + dts * h.warmRate) : Math.max(0, h.temp - dts * h.coolRate);
	return h;
};
// how something feels (temp: 0, cold, to 1, hot) - a line for a person to say (see WaterHeater.feel(), Sink.feel())
zero.core.Appliance.feels = function(temp, lines) {
	const i = temp < 0.2 ? 0 : temp < 0.5 ? 1 : temp < 0.85 ? 2 : 3;
	zero.core.current.person && zero.core.current.person.sayone(lines[i]);
};

// air: another network (like heating()) - an air handler's (see AirHandler), by name (opts.air - default
// "building"), in any zone: on (it's running: powered, switched on, not shorting - as of when its zone was last
// loaded: it carries on that way), switched (its own switch - kept for the session) and dirt (its filter's: 0,
// clean, to 1, clogged - it clogs while it runs, caught up by time whenever it's asked for). vents (see Vent)
// blow with it (see breeze()). (it starts out running, its filter well used - swap it: see AirHandler.refilter())
zero.core.Appliance.airs = {};
zero.core.Appliance.airDefaults = {
	on: true,
	dirt: 0.6,
	clogRate: 1 / 3600 // (clean to clogged: an hour, running)
};
zero.core.Appliance.airflow = function(name) {
	name = name || "building";
	const as = zero.core.Appliance.airs, now = Date.now();
	let a = as[name];
	if (!a)
		a = as[name] = CT.merge({ name: name, at: now }, zero.core.Appliance.airDefaults);
	if (a.on)
		a.dirt = Math.min(1, a.dirt + (now - a.at) / 1000 * a.clogRate);
	a.at = now;
	return a;
};
// how hard the vents blow (0 to 1): nothing, off - and less, the dirtier its filter (clogged: a trickle)
zero.core.Appliance.breeze = function(name) {
	const a = zero.core.Appliance.airflow(name);
	return a.on ? 1 - 0.9 * a.dirt * a.dirt : 0;
};
