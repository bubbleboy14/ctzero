// a tool on a shelf (an item of a Shelf, like a Book or a Tape: see Shelf.placeItem()) - a held
// item's look (zero.base.items[tool] - eg a mop), at rest. most sit on a shelf level (rest.lift: how
// high its center sits over the board, rest.rotation: lying how), but a long one (rest.lean - eg a
// mop) leans against the front of the shelf: this thing sits at its foot (the end that's on the
// floor - rest.foot: from the item's center, along its y), tipped back (rotation x - see
// Shelf.placeItem()) so the far end rests on the shelf. take it (Shelf.takeTool()) and you're
// holding it (Person.carry() - an Item, its look and use from zero.base.items); it goes back to its
// shelf when you're done with it (use it at the shelf, with nothing for it to do - see Item.stow() -
// or leave the zone: see Person.putBack()).
// opts: tool (its zero.base.items key - else its name), dull (it's worn - it won't work till it's
// sharpened: see zero.core.Item.isDull(), Appliance.Grinder)
zero.core.Tool = CT.Class({
	CLASSNAME: "zero.core.Tool",
	preassemble: function() {
		const oz = this.opts, tmp = zero.core.Tool.template(oz), rest = tmp.rest || {},
			shape = Object.assign({}, tmp, {
				name: "shape",
				position: [0, rest.lean ? -rest.foot : 0, 0],
				rotation: rest.lean ? [0, 0, 0] : (rest.rotation || [0, 0, 0])
			});
		["variety", "rest"].forEach(k => delete shape[k]);
		oz.parts.push(shape);
	},
	init: function(opts) {
		this.opts = opts = CT.merge(opts, {
			kind: "tool"
		}, this.opts);
		// (dull - eg a worn screwdriver: it looks it - see zero.core.Item.isDull())
		this.onReady(() => zero.core.Item.isDull(opts) && zero.core.Item.dullLook(this.shape.head, true));
	}
}, zero.core.Thing);

// its held item's template (zero.base.items - see Tool)
zero.core.Tool.template = function(opts) {
	return zero.base.items[opts.tool || opts.name] || {};
};

// the opts to carry a tool (on a shelf: item - its item opts there) as an Item (see Person.carry()):
// its look and use come from zero.base.items (see Item.init()), and where it came from (home: its shelf)
zero.core.Tool.carriable = function(item, home) {
	return {
		name: item.tool || item.name,
		item: item, // (as it was on the shelf - see Item.home())
		home: home
	};
};
