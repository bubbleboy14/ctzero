zero.base.carpentry = {
	table: {
		// defaults
	},
	box: {
		back: true,
		front: true,
		sides: "tall",
		legs: {
			length: 0
		}
	},
	chest: {
		lid: true,
		back: true,
		front: true,
		sides: "tall",
		spacing: 40,
		legs: {
			length: 0
		},
		material: {
			side: THREE.DoubleSide
		}
	},
	desk: {
		width: 50,
		depth: 30,
		levels: 2,
		drawers: 1,
		spacing: 10,
		thickness: 2,
		back: "tall",
		sides: true
	},
	barstool: { // a tall, backless stool for a counter or an island (its seat top ~64.5 up: ~20
		// under an 85 countertop): a square seat on four slim legs - carryable, like a chair
		carryable: true,
		width: 16,
		depth: 16,
		thickness: 3,
		legs: {
			length: 63,
			width: 2.5,
			full: false
		}
	},
	chair: {
		carryable: true, // (pick it up, set it down somewhere else - see Person.pickUp())
		width: 20,
		depth: 20,
		spacing: 30,
		thickness: 2,
		back: "tall",
		legs: {
			width: 2
		}
	},
	cabinet: {
		sittable: false,
		back: true,
		sides: true,
		levels: 5,
		depth: 30,
		thickness: 1,
		legs: {
			length: 0,
			full: false
		}
	},
	counter: { // kitchen base cabinet + countertop - body 80 tall, top 5 (85 total, ~98cm)
		width: 60,
		depth: 55,
		levels: 2,
		spacing: 40,
		thickness: 2,
		sides: "tall",
		back: true, // NOT "tall" - for Shelf that's sides + one more spacing (bookshelf-style)
		doors: 1,
		handles: "top",
		top: {
			thickness: 5,
			overhang: 5
		},
		legs: {
			length: 0,
			full: false
		}
	},
	cupboard: { // wall-hung upper cabinet - body 70 tall, closed top
		sittable: false,
		width: 60,
		depth: 35,
		levels: 2,
		spacing: 35,
		thickness: 2,
		sides: "tall",
		back: true, // NOT "tall" - for Shelf that's sides + one more spacing (bookshelf-style)
		doors: 1,
		handles: "bottom",
		top: {
			thickness: 2
		},
		legs: {
			length: 0,
			full: false
		}
	},
	couch: { // a 3-seater (~180x85cm at the counters' ~1.15cm/unit): a cushion of a seat on short
		// legs (top ~39 up), padded arms (~13 above it) and back (~71 up) - "tall" sides and back
		// rise one and two spacings over the seat
		width: 155,
		depth: 74,
		spacing: 19,
		thickness: 12,
		panel: 12,
		sides: "tall",
		back: "tall",
		legs: {
			length: 33,
			width: 4,
			full: false
		}
	},
	// ensembles (see zero.core.Shelving): pieces laid out around the middle of the footprint, at
	// floor level - x/z offset each piece's middle, y lifts its base. facing +z, like any carpentry
	entcenter: { // an entertainment center: a low console (doors) between two tall open shelving
		// towers (150), a bridge of shelves over the top, flush with them, and on the console, an
		// open media shelf - a slot for a vcr (or the like: its floor's at floor + 47.5, 10 clear)
		// under a top for the tv (eg computer "tv", at floor + 58.5)
		pieces: [
			{ variety: "cabinet", x: -50, width: 30, depth: 40, levels: 6, spacing: 30 },
			{ variety: "cabinet", x: 50, width: 30, depth: 40, levels: 6, spacing: 30 },
			{ variety: "counter", width: 70, depth: 40, levels: 2, spacing: 22, doors: 2,
				top: { thickness: 3, overhang: 0 } },
			{ variety: "cabinet", y: 125, width: 70, depth: 40, levels: 2, spacing: 25 },
			{ variety: "cabinet", y: 47, width: 70, depth: 40, levels: 2, spacing: 11, back: false }
		]
	},
	bed: { // a double (~140x200cm at the counters' scale): a mattress on short legs, a padded
		// headboard at its -z end (where lying puts your head - see Doer.recliners.lie()).
		// mattress top ~35 up, headboard ~75
		lieable: true,
		width: 120,
		depth: 174,
		spacing: 50,
		thickness: 20,
		panel: 6,
		back: "tall",
		legs: {
			length: 25,
			width: 6,
			full: false
		}
	},
	nightstand: { // a little bedside cabinet: a drawer over a shelf, ~52 tall
		sittable: false,
		width: 40,
		depth: 35,
		levels: 2,
		spacing: 22,
		thickness: 2,
		sides: "tall",
		back: true,
		drawers: 1,
		top: {
			thickness: 2
		},
		legs: {
			length: 8,
			width: 3,
			full: false
		}
	},
	dresser: { // three drawers, ~81 tall (with its top)
		sittable: false,
		width: 100,
		depth: 45,
		levels: 3,
		spacing: 25,
		thickness: 2,
		sides: "tall",
		back: true,
		drawers: 3,
		top: {
			thickness: 3
		},
		legs: {
			length: 6,
			width: 4,
			full: false
		}
	},
	wardrobe: { // a tall, two-door closet cabinet - 180 tall, no legs
		sittable: false,
		width: 90,
		depth: 55,
		levels: 2,
		spacing: 90,
		thickness: 2,
		sides: "tall",
		back: true,
		doors: 2,
		handles: "top",
		top: {
			thickness: 2
		},
		legs: {
			length: 0,
			full: false
		}
	},
	entcenterwide: { // a wider entertainment center (210, vs 140): 130 console, media shelf and
		// bridge, 40 towers - room for a big tv (eg computer "widescreen", on the media shelf's top
		// at floor + 58.5: 63 tall, it clears the bridge, at 125, by 3.5)
		pieces: [
			{ variety: "cabinet", x: -85, width: 40, depth: 40, levels: 6, spacing: 30 },
			{ variety: "cabinet", x: 85, width: 40, depth: 40, levels: 6, spacing: 30 },
			{ variety: "counter", width: 130, depth: 40, levels: 2, spacing: 22, doors: 2,
				top: { thickness: 3, overhang: 0 } },
			{ variety: "cabinet", y: 125, width: 130, depth: 40, levels: 2, spacing: 25 },
			{ variety: "cabinet", y: 47, width: 130, depth: 40, levels: 2, spacing: 11, back: false }
		]
	},
	cot: { // a low camp bed: a long frame on short legs (lieable: see vu.clix) - ~190x70cm, ~36cm
		// high at the counters' scale. long along its z (depth), like any bed: lying turns you
		// to its yaw, head toward its -z (see Doer.recliners.lie())
		lieable: true,
		width: 60,
		depth: 165,
		thickness: 2,
		legs: {
			length: 30,
			width: 3
		}
	},
	// a futon: a mattress on a low frame, folding between two states (see zero.core.Shelf
	// restate()) - a couch (sittable: the seat, and the back upright) and a bed (lieable: the
	// seat slid forward on the frame, its front legs with it, and the back folded down flat
	// behind it, its top running down the wall - see Shelf.foldTo()). fold: the back's hinged
	// (along its bottom edge, on the seat) instead of fixed. lain across, along its x (lieTurn).
	// its position: the couch's middle (the bed's is in front - see Shelf.restOffset())
	futon: {
		width: 160,
		depth: 75,
		thickness: 12, // (the seat's - and, laid flat, the bed's - thickness)
		panel: 12, // (the back's)
		spacing: 58, // (the back's height: the bed's 75 + 58 - 12 = 121 deep)
		back: "tall",
		fold: true,
		state: "couch",
		states: {
			couch: {
				folded: false,
				sittable: true,
				lieable: false
			},
			bed: {
				folded: true,
				sittable: false,
				lieable: true,
				lieTurn: Math.PI / 2 // (lying along its x, its width)
			}
		},
		legs: {
			length: 22,
			width: 5,
			full: false
		}
	},
	utilityshelf: { // open utility shelving (basements, garages): five thin shelves on corner posts
		// running the full height (legs full) - 90 wide, 40 deep, 130 tall, the bottom shelf 10 up
		sittable: false,
		width: 90,
		depth: 40,
		levels: 5,
		spacing: 30,
		thickness: 2,
		legs: {
			length: 10,
			width: 3,
			full: true
		}
	},
	trophycase: { // a tall glass-front display cabinet: five shelves behind a pair of glazed
		// doors (see zero.core.Shelf.glaze()), on short feet, a crown on top - 100 wide, 40 deep,
		// ~212 tall (the shelves' tops at 9, 49, 89, 129, 169 over its feet's bottoms)
		sittable: false,
		width: 100,
		depth: 40,
		levels: 5,
		spacing: 40,
		thickness: 2,
		sides: "tall",
		back: true,
		doors: 2,
		glazed: true,
		top: {
			thickness: 4,
			overhang: 2,
			sideOverhang: 2
		},
		legs: {
			length: 8,
			width: 5,
			full: false
		}
	},
	bookshelf: {
		sittable: false,
		width: 120,
		depth: 20,
		levels: 4,
		legs: {
			length: 0
		}
	}
};
