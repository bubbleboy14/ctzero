// clutter presets (a Clutter's opts.variety - see zero.core.Clutter): a physics pile of simple
// shapes (geotype: box|cone|sphere|random; ransize: random sizes), each with one of looks (its
// material - { texture, material, scuff }, picked at random per piece), plus extras:
// - junk: { count, names } - zero.base.junk pieces, tumbled on top (the interesting stuff)
// - flies: a menagerie of them, buzzing around the pile (see zero.base.fauna.fly)
// - stink: a haze over it (see zero.base.particles.stink)
(function() {
const W = "/maps/one/white.jpg",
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
	trash: { // a heap of junk (no basic shapes - just zero.base.junk: bags, peels, a fish skeleton,
		// leftovers...), flies, and a stink
		scuff: "dirty",
		size: 30,
		rows: 3,
		cols: 3,
		layers: 0,
		friction: 0.8,
		junk: {
			count: 16,
			names: ["banana peel", "fish skeleton", "crumpled paper", "crumpled paper", "crushed can",
				"crushed can", "pizza box", "trash bag", "trash bag", "trash bag", "burger", "pizza",
				"apple", "donut", "hot dog", "soda"] // (bags and paper twice: bulk)
		},
		flies: 6,
		stink: true
	}
};

// junk (see zero.base.clutter's junk): a piece's simple physics shape (collider: [x, y, z] - a
// box, invisible), and what's seen, riding it - its own shape (Thing opts), or a food's (food:
// a zero.base.food name). offset: the shape from the collider's middle. or soft: a soft volume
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
