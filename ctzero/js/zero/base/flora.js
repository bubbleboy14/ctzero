zero.base.flora = {
	flower: { // stem, leaves, flower
		stem: "green",
		levels: 1,
		fruits: 0,
		flowers: 2,
		minflowers: 1,
		leafsize: 4
	},
	bush: { // stems, leaves, fruit[berry]
		stems: 4,
//		segments: 3,
		scale: [2, 2, 2]
	},
	tree: { // stem[trunk], branches, leaves, fruit
		segments: 3,
		branches: 3,
		scale: [6, 6, 6]
	},
	// indoor - potted plants (see zero.core.Flora.Planter): no critters (bush and tree bring
	// theirs - see zero.core.Fauna.sets), no fruit
	houseplant: { // a leafy bush of green stems (a pothos, a peace lily)
		stem: "green",
		stems: 4,
		levels: 1,
		branches: 2,
		leaves: 4,
		minleaves: 2,
		leafsize: 5,
		fruits: 0,
		flowers: 0
	},
	flowerpot: { // a few stems, flowering
		stem: "green",
		stems: 3,
		levels: 1,
		leaves: 3,
		minleaves: 1,
		leafsize: 4,
		fruits: 0,
		flowers: 2,
		minflowers: 1,
		flower: "yellow",
		petal: "red"
	},
	ficus: { // a little indoor tree - a trunk, branching, leafy
		segments: 3,
		branches: 2,
		leaves: 4,
		minleaves: 2,
		leafsize: 5,
		fruits: 0,
		flowers: 0
	}
};