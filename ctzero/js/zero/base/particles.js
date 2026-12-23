zero.base.particles = {
	bubbles: {
		velocity: [0, 25, 0],
		variance: [1, 0, 1],
		sharemat: true,
		pmat: {
			opacity: 0.3,
			alphaTest: 0.3,
			shininess: 150,
			color: 0x22ccff,
			transparent: true
		}
	},
	bubbletrail: {
		count: 30,
		velocity: [0, -400, 0],
		velVariance: [25, 25, 25],
		variance: [1, 1, 1],
		dissolve: 0.5,
		pmat: {
			opacity: 0,
			alphaTest: 0.1,
			shininess: 150,
			color: 0x22ccff,
			transparent: true
		}
	},
	splash: {
		count: 40,
		size: 1,
		sizeVariance: 2,
		velocity: [0, 200, 0],
		acceleration: [0, -500, 0],
		velVariance: [100, 0, 100],
		floorbound: true,
		sharemat: true,
		pmat: {
			opacity: 0,
			shininess: 150,
			color: 0x22ccff,
			transparent: true
		}
	},
	shards: {
		count: 10,
		size: 3,
//		sizeVariance: 2,
		velocity: [0, 200, 0],
		acceleration: [0, -500, 0],
		velVariance: [100, 0, 100],
		floorbound: true,
		refloor: true,
		sharemat: true,
		bitshape: {
			sphereGeometry: true,
			spin: true,
			ranges: {
				sphereSegs: {
					base: 3,
					variance: 5
				},
				geoThetaLength: {
					isFloat: true,
					variance: Math.PI / 2
				}
			}
		},
		pmat: {
			opacity: 0,
//			color: 0x545761,
			transparent: true,
			side: THREE.DoubleSide
		}
	},
	nuts: {
		count: 10,
		size: 3,
		sizeVariance: 2,
		velocity: [0, 200, 0],
		acceleration: [0, -500, 0],
		velVariance: [100, 0, 100],
		floorbound: true,
		refloor: true,
		sharemat: true,
		bitshape: {
			torusGeometry: true,
			spin: true
		},
		pmat: {
			opacity: 0,
			shininess: 150,
			color: 0x545761,
			transparent: true
		}
	},
	bolts: {
		count: 6,
		size: 1,
		sizeVariance: 2,
		velocity: [0, 200, 0],
		acceleration: [0, -500, 0],
		velVariance: [100, 0, 100],
		floorbound: true,
		refloor: true,
		sharemat: true,
		bitshape: {
			cylinderGeometry: true,
			geomult: 5,
			spin: true,
			sharemat: true,
			parts: [{
				torusGeometry: 1,
				torusTubeRadius: 1,
				position: [0, 2, 0],
				rotation: [Math.PI / 2, 0, 0]
			}]
		},
		pmat: {
			opacity: 0,
			shininess: 150,
			color: 0x457516,
			transparent: true
		}
	},
	confetti: {
		count: 30,
		size: 0.5,
		sizeVariance: 2,
		velocity: [0, 100, 0],
		acceleration: [0, -50, 0],
		velVariance: [100, 0, 100],
		floorbound: true,
		refloor: true,
		sharemats: ["red", "white", "blue", "yellow", "green", "orange", "pink"],
		pmat: {
			opacity: 0,
			shininess: 150,
			transparent: true
		}
	},
	sparks: {
		count: 20,
		size: 0.5,
		sizeVariance: 2,
		velocity: [0, 40, 0],
		acceleration: [0, -40, 0],
		velVariance: [80, 0, 80],
		dissolve: 0.25,
		drip: true,
		pmat: {
			opacity: 0,
			alphaTest: 0.1,
			shininess: 150,
			color: 0xff2222,
			transparent: true
		}
	},
	dust: {
		count: 20,
		size: 1,
		sizeVariance: 2,
		velocity: [0, 24, 0],
		acceleration: [0, -24, 0],
		velVariance: [40, 0, 40],
		dissolve: 0.25,
		drip: true,
		pmat: {
			opacity: 0,
			alphaTest: 0.1,
			shininess: 150,
			color: 0xffffff,
			transparent: true
		}
	},
	smoke: {
		matcat: "Lambert", // (matte - Phong's highlights make puffs look like glass bubbles - and cheaper)
		count: 4,
		size: 10,
		sizeVariance: 10,
		velocity: [0, 8, 0],
		velVariance: [4, 0, 4],
		dissolve: 0.1,
		grow: 0.2,
		drip: true,
		pmat: {
			opacity: 0,
			alphaTest: 0.1,
			color: 0x888888,
			transparent: true,
			side: THREE.DoubleSide
		}
	},
	spores: { // mold spores: fine pale motes, drifting - slowly, every which way - catching the light
		// (eg a damp, moldy basement - spread them out with posVariance: see a room's particles)
		count: 70,
		size: 0.35,
		sizeVariance: 0.5,
		velocity: [0, 1.2, 0],
		velVariance: [5, 2.5, 5],
		dissolve: 0.05, // (~14 seconds each, from their opacity)
		drip: true,
		opacity: 0.7,
		pmat: {
			opacity: 0,
			alphaTest: 0.05,
			shininess: 80,
			color: 0xd8dcc0,
			emissive: 0x2a2c20, // (a faint glow - so they show, dim as it is)
			transparent: true
		},
		ambients: []
	},
	must: { // a musty haze: big, faint, slow gray-green puffs, low over the floor (see spores)
		count: 10,
		size: 50,
		sizeVariance: 40,
		velocity: [0, 0.6, 0],
		velVariance: [2.5, 0.4, 2.5],
		dissolve: 0.007, // (~20 seconds each, from their opacity)
		grow: 1, // (spreading out - another 20 or so over their lives)
		drip: true,
		opacity: 0.14,
		pmat: {
			opacity: 0,
			alphaTest: 0.01,
			color: 0x6c7560,
			transparent: true,
			depthWrite: false,
			side: THREE.DoubleSide
		},
		ambients: []
	},
	stink: { // a low, lingering, sickly green-brown haze (eg over a trash pile - see Clutter)
		count: 8,
		size: 14,
		sizeVariance: 10,
		velocity: [0, 3, 0],
		velVariance: [5, 1, 5],
		opacity: 0.45, // (each puff starts this faint - Particles' default's 0.9)
		dissolve: 0.03, // (half as fast: each still lasts 15s - opacity / dissolve - and grows as big)
		grow: 0.12,
		drip: true,
		pmat: {
			opacity: 0,
			alphaTest: 0.05,
			color: 0x7d8a3a,
			transparent: true,
			depthWrite: false,
			side: THREE.DoubleSide
		}
	},
	fog: {
		matcat: "Lambert", // (matte - Phong's highlights make puffs look like glass bubbles - and cheaper)
		count: 6,
//		drip: true,
//		grow: 0.02,
//		dissolve: 0.02,
		sizeVariance: 0.8,
//		posVariance: [200, 20, 200],
		velVariance: [1, 0.5, 1],
		scale: [200, 20, 400],
		pmat: {
			opacity: 1,
			alphaTest: 0.1,
			color: 0x999999,
			transparent: true,
			side: THREE.DoubleSide
		}
	},
	rain: {
		count: 200,
		size: 2,
		velocity: [0, -300, 0],
		scale: [1, 4, 1],
		topobound: true,
		sharemat: true,
		pmat: {
			opacity: 0.6,
			shininess: 150,
			color: 0x22ccff,
			transparent: true
		}
	}
};