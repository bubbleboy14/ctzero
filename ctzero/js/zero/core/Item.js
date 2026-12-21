zero.core.Item = CT.Class({
	CLASSNAME: "zero.core.Item",
	varieties: ["knocker", "smasher", "grabber", "flamer", "quest", "key", "tape", "food", "mopper", "wrencher", "driver", "hammerer", "plunger", "filterer"],
	_wreck: function(thing, variety) {
		if (!thing) return;
		var zcc = zero.core.current, sploder = zcc.sploder;
		this.log(variety, thing.name);
		CT.event.emit(variety, thing.name);
		if (sploder)
			sploder[variety](thing);
		else
			zcc.room.removeObject(thing);
	},
	_key: function() {
		return this.opts.key || this.opts.fakeKey;
	},
	smash: function() {
		this._wreck(zero.core.current.room.getBrittle(this), "shart");
	},
	melt: function() {
		this.fire.quenched || this._wreck(zero.core.current.room.getFrozen(this), "melt");
	},
	burn: function() {
		this.fire.quenched || this._wreck(zero.core.current.room.getFlammable(this), "burn");
	},
	ignite: function() {
		var other = zero.core.current.room.within(this.position(null, true),
			this.radii, true, "plasma", "state"), f = this.fire;
		if (!other) return;
		if (f.quenched) // ignite self
			other.quenched || f.ignite();
		else // ignite others
			other.quenched && other.ignite();
	},
	give: function(targets) {
		var receiver = zero.core.current.receiver,
			recipient = receiver && receiver(this, targets);
		if (recipient) {
			this.unhold();
			recipient.hold(this._key(), recipient.freeHand());
			if (recipient.isYou())
				this.log("you got", this.name);
			else {
				this.log("you gave", this.name, "to", recipient.name);
				CT.event.emit("receive", {
					actor: recipient.name,
					item: this.name
				});
			}
		}
	},
	// a key, thrust: a padlock (a block - eg a gate's chain: see zero.core.Chain) its head's at -
	// unlocked, if it fits - else (a game) the game's unlocker (see vu.game.Scene.unlock()) - else
	// back on its shelf, if that's in reach
	unlock: function() {
		var per = this.person, lock = this.blockAt("unlock"), res,
			unlocker = zero.core.current.unlocker;
		if (lock) {
			res = lock.unlock(this.opts.name);
			if (res == "open")
				per.sayone(["the key fits!", "unlocked", "there we go", "it's open"]);
			else if (res == "wrong")
				per.sayone(["it doesn't fit", "wrong key", "that's not the right key"]);
			else
				per.sayone(["it's already open", "that's unlocked"]);
			return;
		}
		if (unlocker)
			return unlocker(this) && this.unhold();
		this.stow();
	},
	// the block (a portal's or a gate's - eg boards, a chain: see Thing.blockade()) its head's at
	// (see the block's hits()), that has a method (eg knock, unlock) - else undefined
	blockAt: function(method) {
		var r = zero.core.current.room, hp = (this.head || this).position(null, true), hit;
		["portal", "gate"].forEach(function(kind) {
			r.perKind(kind, function(t) {
				var b = t.block;
				if (!hit && b && b[method] && b.hits && b.hits(hp))
					hit = b;
			});
		});
		this.log(this.name + ": head at", hp.x.toFixed(0), hp.y.toFixed(0), hp.z.toFixed(0),
			hit ? "- at " + hit.opts.key : "- no block");
		return hit;
	},
	// a tape (see zero.core.Tape), carried: into the vcr in reach, which plays it - else, if
	// its shelf's in reach, back on it
	insert: function() {
		var zc = zero.core, per = this.person, oz = this.opts, side = this.hand(),
			vcr = zc.current.room.nearKind("vcr", this.position(null, true), 60);
		if (vcr) {
			if (!vcr.insert({ item: oz.item, home: oz.home }))
				return per.sayone(["there's already a tape in there", "it's got a tape in it"]);
			return per.uncarry(side);
		}
		if (oz.home && !oz.home.removed && oz.home.isReady()
			&& oz.home.position(null, true).distanceTo(this.position(null, true)) < 80) {
			per.uncarry(side, true);
			return per.sayone(["back on the shelf", "there we go"]);
		}
		per.sayone(["there's no vcr here", "where's the vcr?", "i need a vcr for this"]);
	},
	// food (see zero.base.food), carried (eg out of a fridge: Appliance.lookInside()): eaten -
	// gone for this visit (its container gets it back as we leave: see Appliance.eaten())
	eat: function() {
		var per = this.person, oz = this.opts;
		per.sayone(["yum!", "mmm", "delicious", "that hit the spot", "nom nom"]);
		per.uncarry(this.hand());
		oz.home && oz.home.eaten ? oz.home.eaten(oz.item) : zero.core.Item.home(oz.item, oz.home);
	},
	// a mop (see zero.base.items.mop), thrust: the puddle (the room's puddle{} - see
	// zero.core.Puddle: eg a Leaker's) its head's over (see Thing.getKind(): justover) sops up a
	// bit - it shrinks by sop (its scale - down to dry: as small as it gets)
	mop: function() {
		var oz = this.opts, hp = (this.head || this).position(null, true),
			pud = zero.core.current.room.getKind("puddle", hp, true), sc;
		this.log("mop(): head at", hp.x.toFixed(0), hp.y.toFixed(0), hp.z.toFixed(0),
			pud ? "- over " + pud.name : "- no puddle under it");
		if (!pud) return this.scoop(hp) || this.stow();
		this.person.sfx("splash");
		sc = pud.group.scale.x;
		if (sc > oz.dry)
			pud.drip(-Math.min(oz.sop, sc - oz.dry));
	},
	// (a mop, thrust - no puddle there) into an open grease trap (see zero.core.Appliance.GreaseTrap): a scoop of it
	// out. (true: there was one)
	scoop: function(hp) {
		var per = this.person, trap = zero.core.current.room.getKind("greasetrap", hp, true), res;
		if (!trap) return false;
		res = trap.scoop();
		if (res == "shut")
			per.sayone(["the lid's shut", "i need to open it first"]);
		else if (res == "clean")
			per.sayone(["that's about as clean as it gets", "it's empty - well, emptyish"]);
		else {
			per.sfx("splash");
			per.sayone(["ugh - grease", "that's disgusting", "one more scoop", "gross. but it's working"]);
		}
		return true;
	},
	// a wrench (see zero.base.items.wrench), thrust: whatever leaky appliance (see
	// zero.core.Appliance.Leaker - a boiler, a sink...) its head's in stops leaking
	wrench: function() {
		var per = this.person, leaker = this.struck("fixLeak");
		if (!leaker) return this.stow();
		if (leaker.fixLeak())
			per.sayone(["there - that should hold", "no more drips", "fixed it", "nice and tight"]);
		else
			per.sayone(["it's not leaking", "that's not leaking", "seems fine"]);
	},
	// a screwdriver (see zero.base.items.screwdriver), thrust: whatever appliance its head's in,
	// if it's shorting (see zero.core.Appliance.short()), is fixed
	screw: function() {
		var per = this.person, rad = this.struck("bleed"), app = rad || this.struck("fixShort");
		if (!app) return this.stow();
		if (rad) // (a radiator's bleed valve - see Appliance.Radiator.bleed())
			return this.bleed(rad);
		if (app.shorting && this.isDull()) // (it won't bite - sharpen it: see Appliance.Grinder.grind())
			per.sayone(["it just slips - the tip's too dull", "it won't bite - it's worn smooth",
				"this thing's too dull to turn anything"]);
		else if (app.fixShort())
			per.sayone(["there - good as new", "that's better", "fixed it", "no more sparks"]);
		else if (app.shorting) // (the trouble's elsewhere - see Appliance.short(): fritzes)
			per.sayone(["the problem's not here", "nothing wrong with this part", "it must be the machine"]);
		else
			per.sayone(["it's working fine", "nothing wrong with that", "seems fine"]);
	},
	// a screwdriver at a radiator (see screw()): its bleed valve - air in it (it's knocking, and only lukewarm)? out it hisses
	bleed: function(rad) {
		var per = this.person;
		if (this.isDull())
			per.sayone(["it just slips - the tip's too dull", "it won't turn the valve - it's worn smooth"]);
		else if (rad.bleed())
			per.sayone(["*hsssss* - there's the air", "that's the air out - it should heat all the way now",
				"hear that? air. that's why it was banging"]);
		else
			per.sayone(["just water - no air in this one", "nothing to bleed", "it's not air-locked"]);
	},
	// an air filter (see zero.base.items.filter), thrust: into an air handler (see zero.core.Appliance.AirHandler)
	// whose access door's open - swapped in (out of your hands: the old one's out, and done with)
	refilter: function() {
		var per = this.person, app = this.struck("refilter"), res;
		if (!app) return this.stow();
		res = app.refilter();
		if (res == "shut")
			per.sayone(["the door's shut - i need to open it first", "i can't get at the filter - it's closed up"]);
		else if (res == "clean")
			per.sayone(["the one in there's still clean", "no need - it's practically new"]);
		else {
			per.uncarry(this.hand()); // (in it now - not back on its shelf)
			per.sayone(["fresh filter - that's better", "out with the old...", "whoa, the old one was filthy",
				"there - it should breathe now"]);
		}
	},
	// a plunger (see zero.base.items.plunger), thrust: whatever clogged toilet, sink or tub (see
	// zero.core.Appliance.Leaker.drainage()) its head's in is unclogged - unless the trouble's further down
	plunge: function() {
		var per = this.person, app = this.struck("unclog");
		if (!app) return this.stow();
		this.person.sfx("splash");
		if (app.unclog())
			per.sayone(["there it goes", "unclogged!", "*schlorp* - that did it", "it's draining"]);
		else if (app.drainage() == "backed")
			per.sayone(["it's not this one - it's backing up from below", "the whole building's backed up",
				"it's coming back up - something's wrong downstairs"]);
		else if (app.drainage() == "slow")
			per.sayone(["it's still slow - that's grease, not a clog", "it's not clogged - just sluggish"]);
		else
			per.sayone(["it's draining fine", "nothing stuck in there", "seems clear"]);
	},
	// a hammer (see zero.base.items.hammer), thrust: the boards (see zero.core.Boards - a portal's
	// or a gate's block) its head's at take a whack - a plank loosens, or comes off (and once
	// they're all off, it's open)
	hammer: function() {
		var per = this.person, boards = this.blockAt("knock"), res;
		if (!boards) return this.stow();
		res = boards.knock((this.head || this).position(null, true));
		if (res == "back")
			per.sayone(["they're nailed on from the other side", "i can't get at the nails from here"]);
		else if (res == "off")
			per.sayone(["one down", "there goes one", "that's one"]);
		else if (res == "clear")
			per.sayone(["that's the last of them", "it's open!", "all clear"]);
		else if (!res)
			per.sayone(["there's nothing left to knock off", "it's already open"]);
	},
	// (a tool - eg a wrench, a screwdriver) the appliance (or fixture) its head's in (over: see
	// Thing.getKind() - justover) that has a method (eg fixLeak) - else undefined
	struck: function(method) {
		var r = zero.core.current.room, hp = (this.head || this).position(null, true), hit;
		r._electrical.concat(r._fixtures).some(function(kind) {
			var t = r.getKind(kind, hp, true);
			return t && t[method] && (hit = t);
		});
		this.log(this.name + ": head at", hp.x.toFixed(0), hp.y.toFixed(0), hp.z.toFixed(0),
			hit ? "- in " + hit.name : "- nothing to fix");
		return hit;
	},
	// dull (opts.item.dull - its shelf item's: see Item.isDull()) - eg a screwdriver whose tip's
	// worn smooth: it won't do its job (see screw()) till it's sharpened (see Appliance.Grinder)
	isDull: function() {
		return zero.core.Item.isDull(this.opts.item);
	},
	sharpen: function() {
		if (!this.isDull()) return false;
		zero.core.Item.sharpened[zero.core.Item.dullKey(this.opts.item)] = true;
		zero.core.Item.dullLook(this.head, false);
		return true;
	},
	// a metal tool (a wrench, a screwdriver, a hammer, a key), thrust: its head at a bench grinder
	// (see zero.core.Appliance.Grinder) - sparks, if it's spinning. (true: it was - nothing else happens)
	grinds: function() {
		if (!(this.wrencher || this.driver || this.hammerer || this.key)) return false;
		var r = zero.core.current.room, hp = (this.head || this).position(null, true),
			grinder = r.getKind("grinder", hp, true);
		return !!grinder && grinder.grind(this);
	},
	// something carried, thrust at a trash chute's hatch in reach (see zero.core.Appliance.ChuteHatch):
	// down the chute. (true: there was one - nothing else happens)
	chutes: function() {
		var r = zero.core.current.room, hatch = r.nearKind("chutehatch",
			(this.head || this).position(null, true), this.opts.chuteReach || 45);
		return !!hatch && (hatch.take(this), true);
	},
	// something carried, thrust at an incinerator's charging door in reach (see zero.core.Appliance.Incinerator.burn()):
	// into the fire - if its door's open, and the ash pit's not choked. (true: there was one - nothing else happens)
	burns: function() {
		var r = zero.core.current.room, per = this.person, side = this.hand(), inc, res,
			hp = (this.head || this).position(null, true);
		inc = r.incinerator && Object.values(r.incinerator).find(i => i.isReady() && i.mouth().distanceTo(hp)
			< (this.opts.burnReach || 50));
		if (!inc) return false;
		res = inc.burn(this);
		if (res == "shut")
			per.sayone(["the door's shut", "i'd have to open it first"]);
		else if (res == "big")
			per.sayone(["that won't fit", "way too big for that door"]);
		else if (res == "mine")
			per.sayone(["i'd better hang on to that", "no way - i need that", "not that"]);
		else if (res == "choked")
			per.sayone(["it's choked with ash - it won't take any more", "the grate's buried in ash",
				"there's no air getting to it - the pit's full"]);
		else {
			per.uncarry(side); // (gone: burnt up)
			per.sayone(["into the fire", "whoosh - look at it go", "it's gone", "up in smoke",
				"no evidence, no problem", "nobody saw that"]);
		}
		return true;
	},
	// (something carried from a shelf - eg a tool: see zero.core.Tool) back on its shelf, if
	// it's in reach - eg a mop, thrust there with no puddle to mop
	stow: function() {
		var oz = this.opts, per = this.person;
		if (!oz.home || oz.home.removed || !oz.home.isReady() || oz.home.position(null, true)
			.distanceTo(this.position(null, true)) > 100) return;
		per.uncarry(this.hand(), true);
		per.sayone(["back on the shelf", "there we go", "put away"]);
	},
	unhold: function() {
		this.person.unhold(this.hand());
	},
	hand: function() {
		var side, key = this._key(),
			held = this.person.opts.gear.held;
		for (side in held)
			if (held[side] == key)
				return side;
	},
	touch: function(targets) {
		if (this.grinds()) return; // (put to a grinder's wheel - just sparks)
		if (this.chutes()) return; // (put to a trash chute's hatch - down it goes)
		if (this.burns()) return; // (put to an incinerator's door - into the fire)
		this.quest && this.give(targets);
		this.smasher && this.smash();
		this.key && this.unlock();
		this.tape && this.insert();
		this.food && this.eat();
		this.mopper && this.mop();
		this.wrencher && this.wrench();
		this.driver && this.screw();
		this.hammerer && this.hammer();
		this.plunger && this.plunge();
		this.filterer && this.refilter();
		if (this.flamer) {
			if (this.opts.clicker && this.fire.quenched)
				this.fire.ignite();
			this.melt();
			this.burn();
			this.ignite();
		}
	},
	setWicker: function() {
		this.fire.burner = f => this.adjust("scale", "y", f);
	},
	init: function(opts) {
		var tmp = zero.base.items[this.opts.name];
		if (tmp && tmp.parts && opts.parts)
			opts.parts = opts.parts.concat(tmp.parts);
		this.opts = opts = CT.merge(opts, tmp, {
			castShadow: true,
			variety: "knocker",
			sop: 0.15, // (mopper: how much a puddle shrinks - its scale - each time)
			dry: 0.02 // (mopper: as small as a puddle gets)
		}, this.opts);
		this.person = opts.person;
		for (var v of this.varieties)
			this[v] = opts.variety == v;
		opts.wicker && this.onReady(this.setWicker);
		this.onReady(() => this.isDull() && zero.core.Item.dullLook(this.head, true));
	}
}, zero.core.Thing);

// dull tools (a shelf item's opts.dull - true, or a key of its own): sharpened this session (see
// Item.sharpen()) - dullKey() -> true
zero.core.Item.sharpened = {};
zero.core.Item.dullKey = function(io) { // (io: its shelf item's opts - default key: room:tool)
	var r = zero.core.current.room;
	return typeof io.dull == "string" ? io.dull : ((r && r.name) + ":" + (io.tool || io.name));
};
zero.core.Item.isDull = function(io) {
	return !!(io && io.dull) && !zero.core.Item.sharpened[zero.core.Item.dullKey(io)];
};
// a tool's working end (part - eg a screwdriver's head), dull (worn, dark, no shine) - or sharp
// again (as it was)
zero.core.Item.dullLook = function(part, dull) {
	var m = part && part.material;
	if (!m) return;
	part._sharp = part._sharp || { color: m.color.getHex(), shininess: m.shininess,
		specular: m.specular && m.specular.getHex() };
	var look = dull ? { color: 0x7a6e62, shininess: 6, specular: 0x111111 } : part._sharp;
	m.color.setHex(look.color);
	m.shininess = look.shininess;
	m.specular && look.specular !== undefined && m.specular.setHex(look.specular);
};

// the opts to carry (Person.carry()) something from somewhere (home - eg food from an
// appliance: item, one of its contents - see Appliance.lookInside()) as an Item - its shape
// (zero.base.food), scaled like it was in there, and where it came from (see home())
zero.core.Item.carriable = function(item, home) {
	var sc = (home && home.opts.contentScale) || 0.5;
	return {
		name: item.name,
		variety: "food",
		item: item,
		home: home,
		scale: [sc, sc, sc],
		parts: [zero.base.food.get(item.food || item.name)]
	};
};

// back where it came from (home - a Shelf, an Appliance: anything with placeItem() and
// stock()) - or, if home's gone (eg we're leaving the zone), just back in its stock (the
// room's opts - so it's there next time)
zero.core.Item.home = function(item, home) {
	if (!item || !home) return;
	var stock = home.stock ? home.stock() : home.opts.items;
	if (home.removed || !home.isReady())
		stock.includes(item) || stock.push(item);
	else
		home.placeItem(item);
};
