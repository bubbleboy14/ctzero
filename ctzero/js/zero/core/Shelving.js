// an ensemble of carpentry: several Shelf pieces laid out together - eg an entertainment
// center (towers around a console, a bridge over the top) - configured in zero.base.carpentry
// like any variety, but with pieces[] (see zero.core.Shelf.thing(): what Room and the furn
// builder make for a variety). its position is the middle of its footprint, AT FLOOR LEVEL
// (not a center, as a Shelf's is), and the pieces are laid out around it, in its own space:
// - pieces: [{ variety, x, y, z, ...any Shelf opts }]: x and z offset the piece's middle,
//   y lifts its base off the floor (default 0) - its center's worked out from its height
//   (see zero.core.Shelf.height()). a piece without a texture (of its own or its style's)
//   gets the ensemble's
// - style: a look (see zero.core.Shelf.style()) - the ensemble's own (eg a texture), and its
//   pieces' (a piece's style is the ensemble's unless it names its own)
// - wear: a modifier over the look (see zero.core.Shelf.wears) - likewise its pieces'
// - items: books, tapes (see Shelf.placeItem()) - each on a piece: item.piece (its index in
//   pieces[]), else the first (eg a tower)
// the pieces are real Shelfs (kind carpentry - sit on them, open them, peruse their items),
// each reporting its world position (see Shelf.position()). vu.clix registers the pieces,
// not the ensemble (see register()); to the room (bumping, surfaces - see getTop()), it's one
// thing, its bounds around them all
zero.core.Shelving = CT.Class({
	CLASSNAME: "zero.core.Shelving",
	// the top of whichever piece is under pos (as Stairs does with its steps) - else the floor
	getTop: function(pos) {
		const piece = this.pieces.find(p => p.isReady() && p.overlaps(pos));
		return piece ? piece.getTop(pos) : this.getBounds().min.y;
	},
	// (eg from the furn builder) - the pieces that took the ensemble's texture (not their own)
	setTexture: function(tx) {
		this.opts.texture = tx;
		this.pieces.forEach(p => p.ownsTexture() || p.update({ texture: tx }));
	},
	// (eg from the builder) - its own look, and its pieces' (those without their own style)
	restyle: function(style) {
		const zcs = zero.core.Shelf, oz = this.opts,
			old = zcs.style(oz.variety, oz.style), nu = zcs.style(oz.variety, style);
		for (const k in old)
			(oz[k] === old[k]) && delete oz[k];
		if (style)
			oz.style = style;
		else
			delete oz.style;
		for (const k in nu)
			(k in oz) || (oz[k] = nu[k]);
		this.pieces.forEach(p => p.opts.ownStyle || p.restyle(style, (oz.texture === undefined) ? null : oz.texture));
	},
	// (eg from the builder) - its pieces' wear (those without their own)
	rewear: function(wear) {
		const oz = this.opts;
		if (wear)
			oz.wear = wear;
		else
			delete oz.wear;
		this.pieces.forEach(p => p.opts.ownWear || p.rewear(wear));
	},
	preassemble: function() {
		const oz = this.opts, pz = oz.parts;
		oz.pieces.forEach(function(pc, i) {
			const style = pc.style || oz.style,
				ps = zero.core.Shelf.style(pc.variety, style),
				popts = Object.assign(("texture" in ps) ? {} : {
					texture: oz.texture
				}, pc, {
					name: pc.name || (pc.variety + i),
					style: style,
					ownStyle: "style" in pc,
					wear: pc.wear || oz.wear,
					scuff: ("scuff" in pc) ? pc.scuff : oz.scuff,
					ownWear: "wear" in pc,
					thing: "Shelf",
					kind: "carpentry",
					ensemble: true,
					ownTexture: "texture" in pc,
					fixture: oz.fixture,
					items: (pc.items || []).concat(oz.items.filter(item => (item.piece || 0) == i)),
					position: [pc.x || 0, (pc.y || 0) + zero.core.Shelf.height(pc) / 2, pc.z || 0]
				});
			delete popts.x;
			delete popts.y;
			delete popts.z;
			pz.push(popts);
		});
	},
	postassemble: function() {
		this.pieces = this.opts.parts.filter(p => p.ensemble).map(p => this[p.name]);
	},
	init: function(opts) {
		this.opts = opts = CT.merge(opts, zero.core.Shelf.style(opts.variety, opts.style), zero.base.carpentry[opts.variety], {
			pieces: [],
			items: [],
			sittable: false
		}, this.opts);
	}
}, zero.core.Thing);
