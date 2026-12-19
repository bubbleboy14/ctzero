// a roll of toilet paper or paper towels - an environment fixture (see Room._fixtures:
// fixtures.paperroll.parts). opts: paper (toilet|towel - see zero.base.paperroll), left (how much
// of its paper's left: 1 - full - down to about 0.05), strip (how long its loose end is), point
// (that end's folded to a point - fancy), finish (its holder's or stand's: see finishes), and how
// it's kept:
// - standing on end (the default). position: its base (eg on a counter, or a toilet's tank)
// - holder: true - on a little bar, on a wall. position: the bar's middle, at the wall's
//   surface; it faces local +z (out from the wall), its loose end hanging down in front
// - stand: true - on a stand: position: the stand's base. paper towels: upright, on a post (eg on
//   a counter). toilet paper: a floor stand - the roll on an arm at its top (out to local +x, its
//   loose end in front: +z), spares (how many) stacked on its post
zero.core.PaperRoll = CT.Class({
	CLASSNAME: "zero.core.PaperRoll",
	finishes: {
		chrome: { color: 0xb8bcc0, shininess: 100, specular: 0x888888 },
		brass: { color: 0xb08d57, shininess: 80, specular: 0xffe2a8 } // (as the lamps - see Appliance.Bulb)
	},
	metal: function(name, shape) { // (a piece of its holder or stand)
		const roz = zero.core.current.room.opts;
		this.opts.parts.push(CT.merge(shape, {
			name: name,
			castShadow: roz.shadows,
			receiveShadow: roz.shadows,
			material: this.finishes[this.opts.finish]
		}));
	},
	paperAt: function(name, position, lying, full) { // (lying: on its side - its strip's down)
		const oz = this.opts, roz = zero.core.current.room.opts;
		oz.parts.push(CT.merge({
			name: name,
			castShadow: roz.shadows,
			receiveShadow: roz.shadows,
			position: position,
			rotation: [0, 0, lying ? Math.PI / 2 : 0]
		}, zero.base.paperroll.shape(oz.paper, full ? 1 : oz.left, oz.strip, oz.point)));
	},
	buildHolder: function(p) {
		const out = p.radius + 2, // (the bar, out from the wall: clear of a full roll)
			arm = p.length / 2 + 1.2;
		this.paperAt("paper", [0, 0, out], true);
		this.metal("bar", {
			cylinderGeometry: [0.6, 0.6, arm * 2, 10],
			position: [0, 0, out],
			rotation: [0, 0, Math.PI / 2]
		});
		[-1, 1].forEach((side, i) => {
			this.metal("arm" + i, {
				boxGeometry: [0.8, 1.6, out + 0.8],
				position: [side * arm, 0, (out + 0.8) / 2]
			});
			this.metal("mount" + i, {
				boxGeometry: [2.4, 4, 0.6],
				position: [side * arm, 0, 0.3]
			});
		});
	},
	buildStand: function(p) {
		const oz = this.opts, towel = oz.paper == "towel", lip = 1.6, // (its foot's top)
			tall = towel ? lip + p.length + 2 : oz.standHeight, // (its post's top)
			r = p.radius + 2, ax = p.length / 2 + 1.5; // (the roll's middle, along the arm)
		this.metal("standfoot", { cylinderGeometry: [r, r + 0.6, 1, 32], position: [0, 0.5, 0] });
		this.metal("standstep", { cylinderGeometry: [r - 1.6, r - 0.6, lip - 1, 32], position: [0, (1 + lip) / 2, 0] });
		this.metal("post", { cylinderGeometry: [0.7, 0.7, tall, 12], position: [0, tall / 2, 0] });
		this.metal("collar", { cylinderGeometry: [1.2, 1.2, 0.6, 16], position: [0, tall - 0.9, 0] });
		this.metal("finial", { sphereGeometry: 1.5, position: [0, tall + 1, 0] });
		if (towel)
			return this.paperAt("paper", [0, lip + p.length / 2, 0]);
		for (let i = 0; i < oz.spares; i++)
			this.paperAt("spare" + i, [0, lip + p.length * (i + 0.5) + i * 0.2, 0], false, true);
		const ay = tall - 3; // (the arm: from the post, through the roll, to a knob)
		this.paperAt("paper", [ax, ay, 0], true);
		this.metal("bar", {
			cylinderGeometry: [0.6, 0.6, ax * 2, 10],
			position: [ax, ay, 0],
			rotation: [0, 0, Math.PI / 2]
		});
		this.metal("knob", { sphereGeometry: 1.1, position: [ax * 2, ay, 0] });
	},
	preassemble: function() {
		const oz = this.opts, p = zero.base.paperroll[oz.paper];
		if (oz.holder)
			this.buildHolder(p);
		else if (oz.stand)
			this.buildStand(p);
		else
			this.paperAt("paper", [0, p.length / 2, 0]);
	},
	init: function(opts) {
		this.opts = CT.merge(opts, {
			paper: "toilet",
			left: 1,
			holder: false,
			stand: false,
			standHeight: 62, // (a toilet paper stand's)
			spares: 0,
			point: false,
			finish: "chrome"
		}, this.opts);
	}
}, zero.core.Thing);
