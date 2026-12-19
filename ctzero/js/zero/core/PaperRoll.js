// a roll of toilet paper or paper towels - an environment fixture (see Room._fixtures:
// fixtures.paperroll.parts). opts: paper (toilet|towel - see zero.base.paperroll), left (how much
// of its paper's left: 1 - full - down to about 0.05), strip (how long its loose end is), and how
// it's kept:
// - standing on end (the default). position: its base (eg on a counter, or a toilet's tank)
// - holder: true - on a little chrome bar, on a wall. position: the bar's middle, at the wall's
//   surface; it faces local +z (out from the wall), its loose end hanging down in front
zero.core.PaperRoll = CT.Class({
	CLASSNAME: "zero.core.PaperRoll",
	preassemble: function() {
		const oz = this.opts, pz = oz.parts, pr = zero.base.paperroll, p = pr[oz.paper],
			roz = zero.core.current.room.opts, P2 = Math.PI / 2,
			shad = { castShadow: roz.shadows, receiveShadow: roz.shadows },
			out = p.radius + 2, // (the bar, out from the wall: clear of a full roll)
			arm = p.length / 2 + 1.2, chrome = { color: 0xb8bcc0, shininess: 100, specular: 0x888888 };
		pz.push(CT.merge({
			name: "paper",
			position: oz.holder ? [0, 0, out] : [0, p.length / 2, 0],
			rotation: oz.holder ? [0, 0, P2] : [0, 0, 0] // (on its side: its strip's down)
		}, shad, pr.shape(oz.paper, oz.left, oz.strip)));
		if (!oz.holder) return;
		pz.push(CT.merge({
			name: "bar",
			cylinderGeometry: [0.6, 0.6, arm * 2, 10],
			position: [0, 0, out],
			rotation: [0, 0, P2],
			material: chrome
		}, shad));
		[-1, 1].forEach((side, i) => pz.push(CT.merge({
			name: "arm" + i,
			boxGeometry: [0.8, 1.6, out + 0.8],
			position: [side * arm, 0, (out + 0.8) / 2],
			material: chrome
		}, shad), {
			name: "mount" + i,
			boxGeometry: [2.4, 4, 0.6],
			position: [side * arm, 0, 0.3],
			material: chrome
		}));
	},
	init: function(opts) {
		this.opts = CT.merge(opts, {
			paper: "toilet",
			left: 1,
			holder: false
		}, this.opts);
	}
}, zero.core.Thing);
