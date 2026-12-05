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
	chair: {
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