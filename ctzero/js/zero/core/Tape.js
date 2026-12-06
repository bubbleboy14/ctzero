// a vhs tape - part book, part key. like a Book, it sits on a shelf (an item of a Shelf: see
// Shelf.placeItem() - standing on its end, its labeled spine out, front facing +z) and can be
// perused there. like a key, it can be picked up and used: take it (Shelf.takeTape()) and
// you're holding it (Person.carry() - the normal held gear, but keyless: its data straight to
// the body, not loaded from the db), as an Item of variety "tape"; thrust it at a vcr
// (Item.touch()) and the vcr plays it on its tv (see Appliance.Vcr). it goes back to its shelf
// when you're done with it (eject it with no free hand, or leave the zone - see Person.putBack(),
// zero.core.Tape.home()).
// opts: name (its title), video (what it plays - anything a computer's video program does:
// "tlchan:", "tl:", "fzn:", a url - see zero.core.util.videoTexture()), label (its color)
zero.core.Tape = CT.Class({
	CLASSNAME: "zero.core.Tape",
	preassemble: function() {
		const pz = this.opts.parts;
		zero.core.Tape.parts(this.opts).forEach(p => pz.push(p));
	},
	init: function(opts) {
		this.opts = opts = CT.merge(opts, zero.core.Tape.defaults(), this.opts);
	}
}, zero.core.Thing);

zero.core.Tape.defaults = function() {
	return {
		video: "tlchan:tunes",
		label: "white",
		kind: "tape"
	};
};

// a cassette (~19 x 10 x 2.5cm: 16 x 9 x 2.2), standing on its end like a book - thin along
// x, its spine (labeled, with its title) facing +z. (shared by the held one: see carriable())
zero.core.Tape.parts = function(opts) {
	const rmat = zero.core.util.randMat;
	return [{
		name: "shell",
		kind: "cover",
		boxGeometry: [2.2, 16, 9],
		material: { color: 0x141414, shininess: 40 }
	}, {
		name: "label",
		kind: "cover",
		boxGeometry: [1.6, 13, 0.3],
		position: [0, 0, 4.6],
		matinstance: rmat(opts.label || "white"),
		parts: [{
			name: "title",
			thing: "Text",
			vertical: true,
			text: opts.name,
			position: [0, 0, 0.2]
		}]
	}];
};

// the opts to carry a tape (on a shelf: item - its item opts there) as an Item (see
// Person.carry()) - its look, what it plays, and where it came from (home: its shelf)
zero.core.Tape.carriable = function(item, home) {
	return {
		name: item.name,
		variety: "tape",
		video: item.video,
		label: item.label,
		item: item, // (as it was on the shelf - see home())
		home: home,
		parts: zero.core.Tape.parts(item)
	};
};

// back to its shelf (home) - or, if the shelf's gone (eg we're leaving the zone), just back in
// its items (the room's opts - so it's there next time)
zero.core.Tape.home = function(item, home) {
	if (!item || !home) return;
	if (home.removed || !home.isReady())
		home.opts.items.includes(item) || home.opts.items.push(item);
	else
		home.placeItem(item);
};
