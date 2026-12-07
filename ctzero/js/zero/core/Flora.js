zero.core.Flora = CT.Class({
	CLASSNAME: "zero.core.Flora",
	preassemble: function() {
		var i, oz = this.opts, pz = oz.parts;
		for (i = 0; i < oz.stems; i++) {
			pz.push({
				subclass: zero.core.Flora.Stem,
				index: i,
				name: "stem" + i,
				kind: "stem",
				levels: oz.levels,
				plant: this,
				position: [0, -20, 0]
			});
		}
		(oz.kind in zero.core.Fauna.sets) && pz.push({
			within: this,
			regTick: true,
			name: "critters",
			kind: "menagerie",
			collection: oz.kind,
			scale: oz.scale.map(s => 1 / s),
			subclass: zero.core.Fauna.Menagerie
		});
	},
	buildMaterials: function() {
		var oz = this.opts, mats = this.materials = {};
		if (oz.leaves)
			mats.leaf = zero.core.util.randMat(oz.leaf);
		["stem", "fruit", "flower", "petal"].forEach(function(part) {
			if (oz[part + "s"])
				mats[part] = zero.core.util.randMat(oz[part]);
		});
	},
	init: function(opts) {
		this.opts = CT.merge(opts, zero.base.flora[opts.kind], {
			basicBound: true,
			stem: "brown",
			leaf: "green",
			fruit: "red",
			flower: "blue",
			petal: "yellow",
			stems: 1,
			levels: 2, // depth (branch layers)
			segments: 2, // per stem/branch
			branches: 2, // per segment
			flowers: 1, // max per (outer) segment
			petals: 8, // max per flower
			fruits: 1, // max per (outer) segment
			leaves: 3, // max per segment
			leafsize: 8,
			fruitsize: 4,
			flowersize: 2,
			minleaves: 0,
			minfruits: 0,
			minflowers: 0
		}, this.opts);
		this.buildMaterials();
	}
}, zero.core.Thing);

zero.core.Flora.Stem = CT.Class({
	CLASSNAME: "zero.core.Flora.Stem",
	preassemble: function() {
		var oz = this.opts, pz = oz.parts, ploz = oz.plant.opts,
			soz, s = 1, i, lev = oz.levels - 1, r = Math.random;
		for (i = 0; i < ploz.segments; i++) {
			s -= 0.1;
			soz = {
				subclass: zero.core.Flora.Segment,
				index: i,
				name: "segment" + i,
				kind: "segment",
				levels: lev,
				plant: oz.plant,
				scale: [s, s, s],
				position: [0, 10, 0],
				rotation: [r() - 0.5, r() - 0.5, r() - 0.5]
			};
			pz.push(soz);
			pz = soz.parts = [];
		}
	}
}, zero.core.Thing);

zero.core.Flora.Branch = CT.Class({
	CLASSNAME: "zero.core.Flora.Branch"
}, zero.core.Flora.Stem);

zero.core.Flora.Segment = CT.Class({
	CLASSNAME: "zero.core.Flora.Segment",
	enders: function(variety) {
		var oz = this.opts, pz = oz.parts,
			i, ploz = oz.plant.opts,
			endz = zero.core.Flora.enders,
			sing = endz.sings[variety],
			subclass = endz.subclasses[sing],
			num = Math.max(ploz["min" + variety], CT.data.random(ploz[variety] + 1));
		for (i = 0; i < num; i ++) {
			pz.push({
				subclass: subclass,
				index: i,
				name: sing + i,
				kind: sing,
				plant: oz.plant,
				position: [CT.data.random(10) - 5,
					5, CT.data.random(10) - 5]
			});
		}
	},
	preassemble: function() {
		var i, oz = this.opts, pz = oz.parts,
			ploz = oz.plant.opts, r = Math.random;
		if (oz.levels) {
			for (i = 0; i < ploz.branches; i++) {
				pz.push({
					subclass: zero.core.Flora.Branch,
					index: i,
					name: "branch" + i,
					kind: "branch",
					plant: oz.plant,
					scale: [0.8, 0.8, 0.8],
//					rotation: [0, Math.random * 2 * Math.PI, 1 + Math.random()],
					rotation: [r() - 0.5, r() - 0.5, r() - 0.5]
				});
			}
		} else if (oz.index)
			["leaves", "fruits", "flowers"].forEach(this.enders);
		else
			this.enders("leaves");
	},
	init: function(opts) {
		var basics = {
			matinstance: opts.plant.materials.stem,
			cylinderGeometry: 1,
			geomult: 10
		};
		if (opts.plant.opts.kind == "tree") {
			basics.cylinderGeometry = 4;
			basics.geomult = 2.5;
		}
		this.opts = CT.merge(opts, basics, this.opts);
	}
}, zero.core.Thing);

zero.core.Flora.Leaf = CT.Class({
	CLASSNAME: "zero.core.Flora.Leaf",
	init: function(opts) {
		var plant = opts.plant;
		this.opts = CT.merge(opts, {
			coneGeometry: plant.opts.leafsize,
			rotation: [0, CT.data.random(Math.PI, true), 2],
			scale: [0.3, 1, 1],
			matinstance: plant.materials.leaf
		}, this.opts);
	}
}, zero.core.Thing);

zero.core.Flora.Fruit = CT.Class({
	CLASSNAME: "zero.core.Flora.Fruit",
	init: function(opts) {
		var plant = opts.plant;
		this.opts = CT.merge(opts, {
			sphereGeometry: plant.opts.fruitsize,
//			rotation: [0, CT.data.random(Math.PI, true), 1],
			matinstance: plant.materials.fruit
		}, this.opts);
	}
}, zero.core.Thing);

zero.core.Flora.Flower = CT.Class({
	CLASSNAME: "zero.core.Flora.Flower",
	preassemble: function() {
		var i, oz = this.opts, pz = oz.parts,
			ploz = oz.plant.opts, seg = Math.PI * 2 / ploz.petals;
		for (i = 0; i < ploz.petals; i++) {
			pz.push({
				subclass: zero.core.Flora.Petal,
				index: i,
				name: "petal" + i,
				kind: "petal",
				plant: oz.plant,
				rotation: [0, i * seg, 1 + Math.random()]
			});
		}
	},
	init: function(opts) {
		var plant = opts.plant;
		this.opts = CT.merge(opts, {
			sphereGeometry: plant.opts.flowersize,
			matinstance: plant.materials.flower
		}, this.opts);
	}
}, zero.core.Thing);

zero.core.Flora.Petal = CT.Class({
	CLASSNAME: "zero.core.Flora.Petal",
	init: function(opts) {
		this.opts = CT.merge(opts, {
			coneGeometry: 3,
			scale: [0.2, 1, 1],
			matinstance: opts.plant.materials.petal
		}, this.opts);
	}
}, zero.core.Thing);

// a potted plant - an environment fixture (see Room._fixtures: fixtures.planter.parts): a tapered
// pot with a rim, soil, and a Flora plant growing out of it (plant: a zero.base.flora kind - an
// indoor one: houseplant, flowerpot, ficus). position: its base (the pot's bottom - eg on the floor,
// or a table's top). opts: pot (a style - see Planter.pots - or a material), potRadius (its top's),
// potHeight, plantScale
zero.core.Flora.Planter = CT.Class({
	CLASSNAME: "zero.core.Flora.Planter",
	preassemble: function() {
		var oz = this.opts, pz = oz.parts, r = oz.potRadius, h = oz.potHeight,
			s = oz.plantScale, soil = h - 1.5,
			pot = zero.core.Flora.Planter.pots[oz.pot] || oz.pot;
		pz.push({
			name: "pot",
			kind: "pot",
			cylinderGeometry: [r, r * 0.72, h, 20],
			position: [0, h / 2, 0],
			material: pot
		}, {
			name: "rim",
			kind: "rim",
			torusGeometry: [r, Math.max(0.6, r * 0.08), 8, 24],
			rotation: [Math.PI / 2, 0, 0],
			position: [0, h, 0],
			material: pot
		}, {
			name: "soil",
			kind: "soil",
			cylinderGeometry: [r * 0.94, r * 0.94, 1, 20],
			position: [0, soil, 0],
			material: { color: 0x3b2a1e, shininess: 2 }
		}, {
			// (a Flora's stems start 20 below its origin, its first segment's bottom ~14.5 below:
			// sunk a little into the soil)
			name: "plant",
			kind: oz.plant,
			thing: "Flora",
			basicBound: false, // (it'd settle on the floor - it grows out of the pot)
			scale: [s, s, s],
			position: [0, soil + 13.5 * s, 0]
		});
	},
	init: function(opts) {
		this.opts = CT.merge(opts, {
			plant: "houseplant",
			pot: "terracotta",
			potRadius: 10,
			potHeight: 18,
			plantScale: 1.5
		}, this.opts);
	}
}, zero.core.Thing);
zero.core.Flora.Planter.pots = {
	terracotta: { color: 0xb35a32, shininess: 8 },
	ceramic: { color: 0xeeebe4, shininess: 90 },
	glazed: { color: 0x2e7d84, shininess: 70 },
	black: { color: 0x232323, shininess: 40 }
};

var F = zero.core.Flora;
F.enders = {
	subclasses: {
		leaf: F.Leaf,
		fruit: F.Fruit,
		flower: F.Flower
	},
	sings: {
		leaves: "leaf",
		fruits: "fruit",
		flowers: "flower"
	}
};

zero.core.Flora.sets = {
	patch: {
		flower: 10,
		bush: 3
	},
	forest: {
		tree: 4,
		bush: 3,
		flower: 2
	}
};
zero.core.Flora.setter = "garden";
zero.core.Flora.kinds = ["tree", "bush", "flower"];
zero.core.Flora.Garden = CT.Class({
	CLASSNAME: "zero.core.Flora.Garden",
	kinds: zero.core.Flora.kinds,
	sets: zero.core.Flora.sets,
	counts: {
		flower: 10,
		bush: 4,
		tree: 2
	},
	member: "Flora",
	removables: false,
	onremove: function() {
		for (var part of this.parts)
			part.critters && part.critters.remove();
	}
}, zero.core.Collection);