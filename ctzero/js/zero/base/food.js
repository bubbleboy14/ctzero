// food: shapes (Thing opts - geometry, material, parts), at the game's pickup scale (~20 units
// across - see vu.game.Consumable, whose consumables are these, plus what they do, plus a few
// non-food ones). also what's in an appliance (a fridge, microwave, oven: opts.contents - see
// zero.core.Appliance.stow()), and what you can carry off and eat (see zero.core.Item.eat()).
// plain data only - copy one with zero.base.food.get(name) (parts arrays get built into). keep:
// where it goes in a container, by default (eg "freezer" - else "main": see Appliance.freeSpot())
(function() {
const P = Math.PI, P2 = P / 2;
zero.base.food = {
	"ice cream": {
		keep: "freezer", // (where it goes in a fridge - see zero.core.Appliance.freeSpot())
		coneGeometry: 10,
		rotation: [0, 0, P],
		material: {
			color: "#cda26f"
		},
		parts: [{
			sphereGeometry: 9,
			position: [0, -10, 0],
			material: {
				color: "#e77da3"
			}
		}]
	},
	burger: {
		sphereGeometry: 10,
		scale: [1.1, 0.7, 1.1],
		material: {
			color: "#fcb54d"
		},
		parts: [{
			sphereGeometry: 10,
			scale: [1.1, 0.7, 1.1],
			material: {
				color: "#450101"
			}
		}]
	},
	pizza: { // a slice: a crust wedge (a pie's eighth, 15.5 long), the cheese on it (leaving the crust
		// edge), pepperoni on top. (its tip at its origin, its crust toward +z)
		cylinderGeometry: [15.5, 15.5, 2.4, 1, 1, false, -P / 8, P / 4],
		material: {
			color: "#c98a3c"
		},
		parts: [{
			cylinderGeometry: [13.5, 13.5, 1, 1, 1, false, -P / 8, P / 4],
			position: [0, 1.4, 0],
			material: { color: "#f2c44f" }
		}, {
			cylinderGeometry: [2, 2, 0.6, 12],
			position: [0, 2.1, 7],
			material: { color: "#a8322b" }
		}, {
			cylinderGeometry: [1.8, 1.8, 0.6, 12],
			position: [1.8, 2.1, 11],
			material: { color: "#a8322b" }
		}, {
			cylinderGeometry: [1.6, 1.6, 0.6, 12],
			position: [-1.6, 2.1, 11.5],
			material: { color: "#a8322b" }
		}]
	},
	apple: {
		sphereGeometry: 8,
		scale: [1, 0.92, 1],
		material: {
			color: "#c0262a",
			shininess: 80
		},
		parts: [{
			cylinderGeometry: [0.6, 0.6, 4, 6],
			position: [0, 9, 0],
			rotation: [0, 0, 0.2],
			material: { color: "#5a3a1a" }
		}, {
			sphereGeometry: 2.4,
			scale: [1.6, 0.4, 0.8],
			position: [2, 9.4, 0],
			material: { color: "#3f8a2a" }
		}]
	},
	donut: {
		torusGeometry: [6, 3.4, 12, 24],
		rotation: [P2, 0, 0],
		material: {
			color: "#d29a5a"
		},
		parts: [{ // frosting - a thinner ring, slightly up (toward local -z: the donut's turned)
			torusGeometry: [6, 3, 12, 24],
			position: [0, 0, -1.2],
			scale: [1.02, 1.02, 0.8],
			material: { color: "#f08cc0", shininess: 60 }
		}]
	},
	soda: { // a can
		cylinderGeometry: [5, 5, 16, 16],
		material: {
			color: "#d61f26",
			shininess: 90
		},
		parts: [{
			cylinderGeometry: [4.6, 5, 0.8, 16],
			position: [0, 8.4, 0],
			material: { color: "#c8c8c8", shininess: 100 }
		}, {
			cylinderGeometry: [5, 4.6, 0.8, 16],
			position: [0, -8.4, 0],
			material: { color: "#c8c8c8", shininess: 100 }
		}]
	},
	"hot dog": { // a bun (lying along x), a sausage in it, mustard along the top. (the bun's turned
		// - its local +x is up)
		cylinderGeometry: [4, 4, 18, 12],
		rotation: [0, 0, P2],
		scale: [1, 1, 0.8],
		material: {
			color: "#e0a85a"
		},
		parts: [{
			cylinderGeometry: [2.6, 2.6, 22, 12],
			position: [2.6, 0, 0],
			material: { color: "#a8432b" }
		}, {
			cylinderGeometry: [0.7, 0.7, 18, 6],
			position: [5, 0, 0],
			material: { color: "#e8c21c" }
		}]
	}
};

// a copy of one (or undefined) - safe to build into, eg to put in a parts[]
zero.base.food.get = function(name) {
	const f = zero.base.food[name];
	return f && (typeof f == "object") && JSON.parse(JSON.stringify(f));
};

// the foods' names (not get())
zero.base.food.names = function() {
	return Object.keys(zero.base.food).filter(k => typeof zero.base.food[k] == "object");
};
})();
