// clutter presets (a Clutter's opts.variety - see zero.core.Clutter): a physics pile of simple
// shapes (geotype: box|cone|sphere|random; ransize: random sizes), each with one of looks (its
// material - { texture, material, scuff }, picked at random per piece), plus extras:
// - junk: { count, names } - zero.base.junk pieces, tumbled on top (the interesting stuff)
// - flies: a menagerie of them, buzzing around the pile (see zero.base.fauna.fly)
// - stink: a haze over it (see zero.base.particles.stink)
(function() {
const P2 = Math.PI / 2, DS = THREE.DoubleSide;
// paper rolls (toilet paper, paper towels) - for the trash (see junk, below) and for rooms (see
// zero.core.PaperRoll): radius (a full one's), length, hole (its cardboard tube's radius), color
zero.base.paperroll = {
	toilet: { radius: 6, length: 12, hole: 2.4, color: "#f3f1ea" },
	towel: { radius: 6.5, length: 28, hole: 2.6, color: "#f7f6f0" },
	// its shape (Thing opts), standing on end (its axis along y, its middle at 0): left - how much
	// of its paper's left (1: full). a started one's a bit shorter than its tube - whose bare ends
	// show - and has a loose strip (strip long - default: its radius), down (-x) its +z side.
	// point: the strip's end's folded to a point (like a nice hotel's)
	shape: function(paper, left, strip, point) {
		const p = zero.base.paperroll[paper], len = p.length, tube = p.hole + 0.3, full = left >= 1,
			r = Math.sqrt(tube * tube + left * (p.radius * p.radius - tube * tube)), // (by area)
			sl = strip || r, end = side => ({ // (an end of its tube: the hole)
				circleGeometry: p.hole,
				circleSegs: 12,
				position: [0, side * (len / 2 + 0.05), 0],
				rotation: [-side * P2, 0, 0],
				material: { color: "#6e5232" }
			});
		return {
			cylinderGeometry: [r, r, len - (full ? 0 : 0.8), 24],
			material: { color: p.color },
			parts: [end(1), end(-1)].concat(full ? [] : [{
				cylinderGeometry: [tube, tube, len, 12, 1, true],
				material: { color: "#b08a5c", side: DS }
			}, {
				boxGeometry: [sl, len - 0.8, 0.15],
				position: [-sl / 2, 0, r + 0.1],
				rotation: [0, 0.12, 0], // (a little loose: its end out from the roll)
				material: { color: p.color, side: DS },
				parts: point ? [{ // (a triangle - a 3-sided circle: 1.5 by sqrt(3), unscaled - 4.5 long)
					circleGeometry: 1,
					circleSegs: 3,
					position: [-sl / 2 - 1.5, 0, 0],
					rotation: [0, 0, Math.PI],
					scale: [3, (len - 0.8) / Math.sqrt(3), 1],
					material: { color: p.color, side: DS }
				}] : []
			}])
		};
	}
};
const CANS = ["#d61f26", "#1f4fa8", "#1d8a3c", "#f2f2f2", "#e8c21c", "#7a1f6e", "#222222"],
	// a paper roll, as junk: lying on its side (its axis along x) - see zero.base.paperroll
	ROLL = (paper, left) => {
		const shape = zero.base.paperroll.shape(paper, left), g = shape.cylinderGeometry,
			len = zero.base.paperroll[paper].length, d = 2 * g[0] + (left < 1 ? 1 : 0);
		return CT.merge({ collider: [len, d, d], rotation: [0, 0, P2] }, shape);
	},
	W = "/maps/one/white.jpg",
	CARDBOARD = { texture: W, material: { color: 0xb08a5c } },
	BAG = { texture: null, material: { color: 0x151515, shininess: 90, specular: 0x444444 } };
zero.base.clutter = {
	boxes: { // cardboard boxes
		looks: [CARDBOARD, { texture: W, material: { color: 0xa47f52 } }, { texture: W, material: { color: 0xbb9767 } }],
		scuff: "scuffed",
		geotype: "box"
	},
	crates: { // wooden crates - heavier, a bit grippier
		looks: [
			{ texture: "/maps/one/wood.jpg" },
			{ texture: "/maps/one/wood.jpg", material: { color: 0xc8a882 } },
			{ texture: "/maps/one/hardwood.jpg", material: { color: 0xd8c0a0 } }
		],
		scuff: "worn",
		geotype: "box",
		size: 40,
		mass: 2,
		friction: 0.6
	},
	bricks: { // loose bricks (eg knocked out of a wall): brick-shaped (see Clutter.getDims()) - ~20cm
		// long at the counters' scale - some broken in half. red-brown, a few mortar-crusted, dirty
		looks: [0x9c4a32, 0x8a3f2b, 0xa85a3e, 0x7f3a28, 0xa8826e].map(c => ({
			texture: W,
			material: { color: c, shininess: 5 }
		})),
		scuff: "dirty",
		geotype: "box",
		size: 18,
		shape: [1, 0.32, 0.48],
		halves: 0.25,
		rows: 3,
		cols: 3,
		layers: 4,
		mass: 1.5,
		friction: 0.8
	},
	rubble: { // broken rock and concrete - lots of little, random chunks: low-poly and flat shaded,
		// faceted like chipped stone (like a boulder - just how they're drawn: the physics' sphere
		// and cone shapes come from their radius, not their faces - see zero.core.ammo.shape())
		looks: ["rock", "rock2", "rock3", "rock5", "cement"].map(t => ({
			texture: "/maps/one/" + t + ".jpg",
			material: { flatShading: true }
		})),
		geopts: {
			sphereSegs: 4,
			geoRadialSegs: 5
		},
		scuff: "dirty",
		geotype: "random",
		ransize: true,
		size: 22,
		rows: 3,
		cols: 3,
		layers: 2,
		mass: 3,
		friction: 0.9
	},
	laundry: { // a heap of cloth (see laundry{} - zero.core.Clutter.buildLaundry()): towels (biggest
		// first) and loose garments on top - grippy, damped, with big margins; just after the last
		// one lands, it rests (out of the physics - no jitter), till a thrust into it stirs it up (see disturb())
		size: 15,
		rows: 2,
		cols: 4,
		layers: 0,
		laundry: {
			towels: [ // [width, height]s (flat - laid flat, dropped), how many, their colors
				{ size: [48, 80], count: 2 }, // bath towels
				{ size: [32, 48], count: 2 }, // hand towels
				{ size: [24, 24], count: 3 } // washcloths
			],
			colors: [0xf2f0ea, 0x8fb3d9, 0xe7a9b8, 0xe9d68a, 0x9fbf9a, 0xd9d4ca],
			// textures (/maps/one/...), tinted with a color: null - just the color (plain). towels and
			// garments each pick one of their own, at random
			textures: [null, null, "cloth.jpg", "bluefab.jpg", "yellowcloth.jpg"],
			garmentTextures: [null, "cloth.jpg", "bluecloth.jpg", "bluefab.jpg", "yellowcloth.jpg", "shirt.jpg"],
			garments: { // single-cloth ones (see zero.base.clothes - sleeveless tops, a skirt...): on top
				count: 4,
				names: [["ribs", "jumper"], ["ribs", "jersey"], ["ribs", "tunic"], ["ribs", "pinafore"],
					["pelvis", "skirt"], ["ribs", "apron"], ["neck", "cape"]]
			},
			garmentColors: [0x2d3b55, 0x8a2f2f, 0x3f6b4a, 0xc9a227, 0x6b4a8a, 0x222222, 0xd8d0c0],
			interval: 450, // (ms between drops)
			restAfter: 1500, // (ms after a piece lands till it rests - and after a disturbance, till they all do: see Clutter.rest())
			drop: 25, // (how high over it they're dropped)
			cloth: { // every piece's physics (Cloth opts)
				collideCloth: true,
				// (people's colliders - see zero.base.clothes.colliders - passed through: an arm swinging
				// into the pile flung cloth across the room. a thrust stirs it up instead: see disturb())
				ignore: ["left", "right", "pelvis", "arms", "head", "torso"],
				margin: 1.2,
				relDamping: 0.15,
				tweaks: { kDF: 1, kCHR: 1, kDP: 0.03 }
			}
		}
	},
	trash: { // a heap of junk (no basic shapes - just zero.base.junk: bags, peels, a fish skeleton,
		// leftovers...), flies, and a stink
		scuff: "dirty",
		size: 30,
		rows: 3,
		cols: 3,
		layers: 0,
		friction: 0.8,
		junk: {
			count: 24,
			names: ["banana peel", "fish skeleton", "crumpled paper", "crumpled paper", "crushed can",
				"crushed can", "soda can", "soda can", "pizza box", "pizza box", "open pizza box",
				"spent toilet paper roll", "spent paper towel roll", "cardboard tube", "cardboard tube",
				"plastic bottle", "coffee cup", "milk carton", "takeout box",
				"trash bag", "trash bag", "trash bag", "burger", "pizza", "apple", "donut", "hot dog",
				"soda"] // (bags, paper, cans, boxes and tubes twice: bulk. rolls: spent ones - see junk's rolls)
		},
		flies: 6,
		stink: true
	}
};

// junk (see zero.base.clutter's junk): a piece's simple physics shape (collider: [x, y, z] - a
// box, invisible), and what's seen, riding it - its own shape (Thing opts), or a food's (food:
// a zero.base.food name). offset: the shape from the collider's middle. colors: its material's
// color, picked at random per piece (eg cans: a few brands). or soft: a soft volume
// (see zero.core.ammo.softVolume() - { radius, stretch, mass, pressure, stiffness, friction,
// material }) - eg a trash bag
zero.base.junk = {
	"banana peel": { // a stub, and four strips flopped out from it
		collider: [16, 4, 16],
		cylinderGeometry: [1.4, 1.8, 3, 8],
		material: { color: "#7a5a1e" },
		parts: [0, 1, 2, 3].map(i => ({
			boxGeometry: [2.6, 0.5, 9],
			position: [Math.sin(i * Math.PI / 2) * 4, -1, Math.cos(i * Math.PI / 2) * 4],
			rotation: [0.35, i * Math.PI / 2, 0],
			material: { color: i % 2 ? "#e6c23a" : "#d9b42e" }
		}))
	},
	"fish skeleton": { // a spine (along x), ribs, a head and a tail - lying on its side
		collider: [30, 12, 3],
		cylinderGeometry: [0.5, 0.5, 20, 6],
		rotation: [0, 0, Math.PI / 2],
		material: { color: "#e8e2cc" },
		parts: [-6, -3, 0, 3, 6].map(y => ({ // (the spine's turned: its local y is along x)
			cylinderGeometry: [0.3, 0.3, 10 - Math.abs(y), 4],
			rotation: [0, 0, Math.PI / 2],
			position: [0, y, 0],
			material: { color: "#e8e2cc" }
		})).concat([{
			coneGeometry: 4,
			position: [0, -12, 0],
			rotation: [0, 0, Math.PI],
			material: { color: "#d8d0b4" }
		}, {
			coneGeometry: 3.5,
			position: [0, 12, 0],
			scale: [1.4, 0.6, 0.25],
			material: { color: "#d8d0b4" }
		}])
	},
	"crumpled paper": {
		collider: [12, 10, 12],
		icosahedronGeometry: true,
		scale: [6, 5, 6],
		material: { color: "#f0ede2", flatShading: true }
	},
	"crushed can": { // a soda can, squashed flat-ish
		collider: [12, 6, 12],
		colors: CANS,
		cylinderGeometry: [5, 5, 8, 12],
		rotation: [Math.PI / 2, 0, 0.3],
		scale: [1.2, 1, 0.55],
		material: { color: "#d61f26", shininess: 90 },
		parts: [{
			cylinderGeometry: [4.8, 5, 0.8, 12],
			position: [0, 4.2, 0],
			material: { color: "#c8c8c8", shininess: 100 }
		}]
	},
	"pizza box": { // greasy, a little crushed
		collider: [30, 4, 30],
		boxGeometry: [30, 4, 30],
		rotation: [0, 0, 0.04],
		material: { color: "#c4a072" },
		parts: [{
			cylinderGeometry: [8, 8, 0.2, 16],
			position: [4, 2.05, -3],
			material: { color: "#7a5a2a", transparent: true, opacity: 0.6 }
		}]
	},
	"soda can": { // a whole one, lying on its side (its axis along x)
		collider: [17, 10, 10],
		colors: CANS,
		cylinderGeometry: [5, 5, 16, 16],
		rotation: [0, 0, P2],
		material: { color: "#d61f26", shininess: 90 },
		parts: [8.4, -8.4].map(y => ({
			cylinderGeometry: y > 0 ? [4.6, 5, 0.8, 16] : [5, 4.6, 0.8, 16],
			position: [0, y, 0],
			material: { color: "#c8c8c8", shininess: 100 }
		}))
	},
	"open pizza box": { // opened out flat - the lid lying behind it (from its hinge along the back
		// edge, a little lifted) - a few crusts and a grease stain inside. (the collider takes in the lid too: offset)
		collider: [30, 3, 60],
		offset: [0, -1, 15],
		boxGeometry: [30, 2, 30],
		position: [0, 1, 0],
		material: { color: "#c4a072" },
		parts: [{
			boxGeometry: [30, 0.6, 30],
			position: [0, 1.3, -30],
			rotation: [-0.06, 0, 0],
			material: { color: "#c4a072" }
		}, {
			cylinderGeometry: [9, 9, 0.2, 16],
			position: [-2, 1.05, 2],
			material: { color: "#7a5a2a", transparent: true, opacity: 0.6 }
		}].concat([[6, 5, 0.4], [-7, -4, 2.1], [1, 9, -0.9]].map(c => ({ // (crusts: little arcs)
			torusGeometry: [3, 0.9, 6, 10, Math.PI],
			position: [c[0], 1.9, c[1]],
			rotation: [-P2, 0, c[2]],
			material: { color: "#d9a35a" }
		})))
	},
	// paper rolls: full ones (not in the trash), and spent ones - a thin layer left, a torn strip
	"toilet paper roll": ROLL("toilet", 1),
	"paper towel roll": ROLL("towel", 1),
	"spent toilet paper roll": ROLL("toilet", 0.06),
	"spent paper towel roll": ROLL("towel", 0.07),
	"cardboard tube": { // an empty roll's - a little squashed
		collider: [12, 5, 6],
		cylinderGeometry: [2.5, 2.5, 12, 12, 1, true],
		rotation: [0, 0, P2],
		scale: [0.8, 1, 1],
		material: { color: "#b08a5c", side: DS }
	},
	"plastic bottle": { // a water bottle, lying down (along x): its body, shoulder, cap
		collider: [22, 7, 7],
		offset: [2.7, 0, 0], // (its neck's toward -x: turned, its local y is -x)
		cylinderGeometry: [3.2, 3.2, 16, 12],
		rotation: [0, 0, P2],
		material: { color: "#bcd8e8", transparent: true, opacity: 0.5, shininess: 100 },
		parts: [{
			cylinderGeometry: [1.2, 3.2, 4, 12],
			position: [0, 10, 0],
			material: { color: "#bcd8e8", transparent: true, opacity: 0.5, shininess: 100 }
		}, {
			cylinderGeometry: [1.3, 1.3, 1.5, 10],
			position: [0, 12.7, 0],
			material: { color: "#2a5fb0" }
		}]
	},
	"coffee cup": { // a paper one (tapered, a sleeve, a lid), on its side
		collider: [14, 9, 9],
		offset: [0.6, 0, 0],
		cylinderGeometry: [4.2, 3.2, 12, 16],
		rotation: [0, 0, P2],
		material: { color: "#f2efe8" },
		parts: [{
			cylinderGeometry: [4.05, 3.65, 4, 16],
			position: [0, 0.5, 0],
			material: { color: "#8a6a44" }
		}, {
			cylinderGeometry: [4.5, 4.4, 1.2, 16],
			position: [0, 6.5, 0],
			material: { color: "#222222" }
		}]
	},
	"milk carton": { // a box with a gable top (a prism: a 3-sided cylinder, its ridge along z), a blue band
		collider: [7, 15, 7],
		offset: [0, -7.5, 0],
		boxGeometry: [7, 9, 7],
		position: [0, 4.5, 0],
		material: { color: "#f4f4f0" },
		parts: [{
			cylinderGeometry: [4.04, 4.04, 7, 3],
			position: [0, 6.52, 0], // (from the box's middle: its base - 2.02 under its middle - on the box's top)
			rotation: [-P2, 0, 0],
			material: { color: "#f4f4f0", flatShading: true }
		}, {
			boxGeometry: [7.05, 2.5, 7.05],
			position: [0, 0.5, 0],
			material: { color: "#2a6fc4" }
		}]
	},
	"takeout box": { // a folded paper food box (a square frustum - a 4-sided cylinder), its wire handle
		collider: [10, 13, 10],
		offset: [0, -2, 0], // (the handle sticks up)
		cylinderGeometry: [7, 5, 9, 4],
		rotation: [0, Math.PI / 4, 0],
		material: { color: "#f4f1e8", flatShading: true },
		parts: [{
			torusGeometry: [4, 0.15, 4, 12, Math.PI],
			position: [0, 4.5, 0],
			rotation: [0, -Math.PI / 4, 0],
			material: { color: "#aaaaaa", shininess: 100 }
		}]
	},
	"trash bag": { // a full black bag - soft (a pressurized soft body: it slumps and squishes - see
		// zero.core.ammo.softVolume()), not a rigid riding a collider
		soft: {
			radius: 13,
			stretch: [1, 1.15, 1],
			mass: 1,
			pressure: 250, // (tune: puffier - more; floppier - less)
			stiffness: 0.4,
			friction: 0.7,
			material: { color: 0x141414, shininess: 90, specular: 0x444444 }
		}
	},
	burger: { food: "burger", collider: [22, 14, 22] },
	pizza: { food: "pizza", collider: [12, 3, 16], offset: [0, 0, -8] }, // (its tip's at its origin)
	apple: { food: "apple", collider: [16, 16, 16] },
	donut: { food: "donut", collider: [19, 8, 19] },
	"hot dog": { food: "hot dog", collider: [22, 8, 8] },
	soda: { food: "soda", collider: [10, 17, 10] }
};
})();
