// an ensemble of carpentry: several Shelf pieces laid out together - eg an entertainment
// center (towers around a console, a bridge over the top) - configured in zero.base.carpentry
// like any variety, but with pieces[] (see zero.core.Shelf.thing(): what Room and the furn
// builder make for a variety). its position is the middle of its footprint, AT FLOOR LEVEL
// (not a center, as a Shelf's is), and the pieces are laid out around it, in its own space:
// - pieces: [{ variety, x, y, z, ...any Shelf opts }]: x and z offset the piece's middle,
//   y lifts its base off the floor (default 0) - its center's worked out from its height
//   (see zero.core.Shelf.height()). a piece without a texture gets the ensemble's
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
		this.pieces.forEach(p => p.opts.ownTexture || p.update({ texture: tx }));
	},
	preassemble: function() {
		const oz = this.opts, pz = oz.parts;
		oz.pieces.forEach(function(pc, i) {
			const popts = Object.assign({
				texture: oz.texture
			}, pc, {
				name: pc.name || (pc.variety + i),
				thing: "Shelf",
				kind: "carpentry",
				ensemble: true,
				ownTexture: "texture" in pc,
				fixture: oz.fixture,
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
		this.opts = opts = CT.merge(opts, zero.base.carpentry[opts.variety], {
			pieces: [],
			items: [],
			sittable: false
		}, this.opts);
	}
}, zero.core.Thing);
