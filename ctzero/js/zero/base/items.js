var P2 = Math.PI / 2, P4 = P2 / 2, C4 = ["curve4", 3, 0.5, 3];

zero.base.items = {
	bouquet: {
		variety: "quest",
		parts: [{
			thing: "Flora",
			kind: "flower",
			basicBound: false,
			rotation: [0.2, 0, 0]
		}, {
			thing: "Flora",
			kind: "flower",
			basicBound: false,
			rotation: [-0.2, 0, 0]
		}, {
			thing: "Flora",
			kind: "flower",
			basicBound: false,
			rotation: [0, 0, 0.2]
		}, {
			thing: "Flora",
			kind: "flower",
			basicBound: false,
			rotation: [0, 0, -0.2]
		}]
	},
	kingsfoil: {
		variety: "quest",
		parts: [{
			thing: "Flora",
			kind: "flower",
			basicBound: false
		}]
	},
	"dragon's tail": {
		variety: "quest",
		parts: [CT.merge({
			thing: "Tail",
			material: {
				color: "#111111"
			}
		}, zero.base.body.tail.lizard)]
	},
	key: {
		variety: "key",
		cylinderGeometry: 0.5,
		geomult: 20,
		parts: [{
			cylinderGeometry: 0.25,
			geomult: 6,
			position: [0, 4, 1],
			rotation: [P2, 0, 0]
		}, {
			cylinderGeometry: 0.25,
			geomult: 8,
			position: [0, 3, 1],
			rotation: [P2, 0, 0]
		}, {
			cylinderGeometry: 0.25,
			geomult: 6,
			position: [0, 2, 1],
			rotation: [P2, 0, 0]
		}, {
			cylinderGeometry: 0.2,
			geomult: 10,
			position: [0, -5, 0],
			rotation: [P2, 0, 0]
		}, {
			torusGeometry: true,
			torusTubeRadius: 4,
			position: [0, -5, 0],
			rotation: [0, P2, 0]
		}]
	},
	candle: {
		variety: "flamer",
		cylinderGeometry: true,
		wicker: true,
		geomult: 10,
//		rotation: [P2, 0, 0],
		position: [0, -1, 2],
		material: {
			color: "#ffffff"
		},
		parts: [{
			thing: "Fire",
			name: "fire",
			regTick: true,
			faceUp: true,
			quenched: true,
			burnRate: 20,
			lightIntensity: 0.4,
			position: [0, 5, 0],
			scale: [0.1, 0.1, 0.1]
		}, {
			name: "wick",
			cylinderGeometry: 0.1,
			geomult: 10,
			position: [0, 5, 0],
			material: {
				color: "#000000"
			}
		}]
	},
	lighter: {
		variety: "flamer",
		cylinderGeometry: 0.5,
		clicker: true,
		geomult: 10,
		rotation: [P2, 0, 0],
		position: [0, -1, 2],
		material: {
			color: "#000000"
		},
		parts: [{
			thing: "Fire",
			name: "fire",
			regTick: true,
			faceUp: true,
			quenched: true,
			loudIgnite: true,
			burnRate: 30,
			lightIntensity: 0.2,
			position: [0, 3, 0],
			scale: [0.08, 0.08, 0.08]
		}, {
			name: "handle",
			boxGeometry: [0.8, 3, 1],
			position: [0, -3, 0.1],
			material: {
				color: "#ff0000"
			}
		}, {
			name: "guard",
			torusGeometry: 0.5,
			torusTubeRadius: 0.1,
			position: [0, -1.3, 0.5],
			rotation: [0, P2, 0],
			material: {
				color: "#ff0000"
			}
		}, {
			name: "trig",
			boxGeometry: [0.2, 1.5, 0.05],
			position: [0, -1.5, 0],
			rotation: [Math.PI * 3 / 8, 0, 0],
			material: {
				color: "#000000"
			}
		}]
	},
	torch: {
		variety: "flamer",
		cylinderGeometry: true,
		geomult: 60,
		rotation: [P2, 0, 0],
		position: [0, -8, 25],
		material: {
			color: "#4a3728"
		},
		parts: [{
			thing: "Fire",
			name: "fire",
			regTick: true,
			faceUp: true,
			quenched: true,
			position: [0, 30, 0],
			scale: [0.5, 0.5, 0.5]
		}, {
			name: "head",
			cylinderGeometry: 3,
			position: [0, 30, 0],
			material: {
				color: "#36454f"
			}
		}]
	},
	mallet: {
		variety: "smasher",
		cylinderGeometry: 2,
		geomult: 30,
		rotation: [P2, 0, 0],
		position: [0, -8, 25],
		material: {
			color: "#4a3728"
		},
		parts: [{
			name: "head",
			cylinderGeometry: 10,
			position: [0, 30, 0],
			rotation: [P2, 0, 0],
			material: {
				color: "#00ff00"
			}
		}]
	},
	mop: { // a string mop: a wooden handle, angled down and out in front of the hand (local y: along
		// the handle, toward the head), a steel collar at its end, a fringe of cotton strands splayed
		// out past it - thrust it into a puddle (a push along the floor: Thruster's mop) and it sops
		// some up (see Item.mop()). held, arm down, its fringe hovers just off the floor ~85 out front
		// (see harness/pose: the wrist's ~60 up)
		variety: "mopper",
		thrust: "mop", // (see zero.core.Thruster.thrusters.arms)
		rest: { lean: true, foot: 72, span: 122 }, // (on a shelf, leaning: its fringe's tips, to its handle's end - see zero.core.Tool)
		cylinderGeometry: [1.2, 1.2, 100, 8],
		rotation: [P2 + 0.48, 0, 0], // (down and forward)
		position: [0, -20, 22], // (gripped 25 down from its top end, in the palm)
		material: {
			color: "#b08a5a"
		},
		parts: [{
			name: "head",
			position: [0, 50, 0],
			parts: [{
				name: "collar",
				cylinderGeometry: [2.2, 3, 6, 12],
				position: [0, 1, 0],
				material: { color: "#8a8d90", shininess: 60 }
			}, {
				name: "fringe",
				position: [0, 4, 0],
				parts: (function() { // (strands, in two rings - splayed out from the collar)
					var strands = [], i, a, r, t, n = 16;
					for (i = 0; i < n; i++) {
						a = i * 2 * Math.PI / n;
						r = (i % 2) ? 1.2 : 2.4;
						t = (i % 2) ? 0.25 : 0.5;
						strands.push({
							name: "strand" + i,
							cylinderGeometry: [0.7, 0.9, 20, 5],
							position: [Math.cos(a) * (r + 2.5), 9, Math.sin(a) * (r + 2.5)],
							rotation: [Math.sin(a) * t, 0, -Math.cos(a) * t],
							material: { color: "#ddd6c4" }
						});
					}
					return strands;
				})()
			}]
		}]
	},
	plunger: { // a red rubber cup on a wooden handle, held like a mop (cup down, out front) - thrust it into a clogged
		// toilet, sink or tub (see Appliance.Leaker.drainage()) and the clog's gone (see Item.plunge())
		variety: "plunger",
		thrust: "mop", // (a push, down and forward - see zero.core.Thruster.thrusters.arms)
		rest: { lean: true, foot: 37, span: 67 }, // (leaning on a shelf, cup down: its rim, to its handle's end)
		cylinderGeometry: [1.1, 1.1, 60, 8],
		rotation: [P2 + 0.48, 0, 0], // (down and forward)
		position: [0, -10, 14],
		material: { color: "#a8824e", shininess: 25 },
		parts: [{
			name: "head",
			position: [0, 30, 0],
			parts: [{
				name: "cup", // (its dome at the handle - open at the far end)
				halfSphere: 7,
				sphereSegs: 16,
				scale: [1, 1, 1],
				position: [0, 7, 0],
				rotation: [Math.PI, 0, 0],
				material: { color: "#a01c18", shininess: 50, side: THREE.DoubleSide }
			}, {
				name: "lip",
				torusGeometry: [6.8, 0.6, 6, 18],
				position: [0, 7, 0],
				rotation: [P2, 0, 0],
				material: { color: "#8a1814", shininess: 50 }
			}]
		}]
	},
	filter: { // an air filter (see zero.core.Appliance.AirHandler): a cardboard frame round pleated white media,
		// held up in front, flat side forward (local y: out of the hand) - thrust it into an air handler whose access
		// door's open and it's swapped in for the old one (see Item.refilter()). on a shelf, it lies flat
		variety: "filterer",
		rest: { lift: 1.2, rotation: [P2, 0, 0] },
		boxGeometry: [34, 34, 1.2],
		position: [0, 14, 4],
		material: { color: "#f0eee4", shininess: 5 },
		parts: [].concat([-1, 1].map((s, i) => ({
			name: "side" + i,
			boxGeometry: [2.4, 34, 2.4],
			position: [s * 16, 0, 0],
			material: { color: "#a88a5c", shininess: 5 }
		})), [-1, 1].map((s, i) => ({
			name: "end" + i,
			boxGeometry: [34, 2.4, 2.4],
			position: [0, s * 16, 0],
			material: { color: "#a88a5c", shininess: 5 }
		})), [...Array(6).keys()].map(i => ({
			name: "rib" + i, // (the pleats' creases)
			boxGeometry: [0.6, 30, 1.6],
			position: [-12.5 + i * 5, 0, 0],
			material: { color: "#d8d4c8", shininess: 5 }
		})), [{
			name: "head", // (its far edge - see Item.refilter())
			boxGeometry: [4, 1, 1],
			position: [0, 17, 0],
			material: { color: "#a88a5c", shininess: 5 }
		}])
	},
	pitchfork: { // a devil's: a dark shaft, upright at the side (arm down, its foot's just off the floor), and
		// three barbed tines up top
		cylinderGeometry: [0.8, 0.8, 100, 8],
		rotation: [0.06, 0, 0],
		position: [0, -7, 3], // (gripped about its middle)
		material: { color: "#2a1a16", shininess: 40 },
		parts: [{
			name: "head",
			position: [0, 50, 0],
			parts: [{
				name: "socket",
				cylinderGeometry: [1.3, 1, 5, 10],
				material: { color: "#8c1512", shininess: 100 }
			}, {
				name: "bow", // (a half hoop, its ends up)
				torusGeometry: [6, 0.7, 8, 20, Math.PI],
				position: [0, 8, 0],
				rotation: [0, 0, Math.PI],
				material: { color: "#8c1512", shininess: 100 }
			}].concat(...[-1, 0, 1].map(i => [{
				name: "tine" + i,
				cylinderGeometry: [0.6, 0.7, i ? 9 : 16, 8],
				position: [i * 6, i ? 12.5 : 10, 0],
				material: { color: "#8c1512", shininess: 100 }
			}, {
				name: "barb" + i,
				coneGeometry: 1.7,
				geomult: 2.6,
				position: [i * 6, i ? 19 : 20, 0],
				scale: [1, 1, 0.45],
				material: { color: "#8c1512", shininess: 100 }
			}]))
		}]
	},
	scythe: { // a reaper's: a long, dark snath, upright at the side (arm down, gripped low), a nib (the hand grip) partway
		// up it - and at its top, the great curved blade, out forward and sweeping down
		cylinderGeometry: [0.75, 0.9, 130, 8],
		rotation: [0.05, 0, 0],
		position: [0, 22, 3], // (gripped well below its middle)
		material: { color: "#2b211b", shininess: 30 },
		parts: [{
			name: "nib",
			cylinderGeometry: [0.55, 0.55, 9, 8],
			position: [0, 22, 4],
			rotation: [Math.PI / 2, 0, 0],
			material: { color: "#2b211b", shininess: 30 }
		}, {
			name: "collar", // (iron, binding the blade's tang to the snath)
			cylinderGeometry: [1.25, 1.25, 4, 10],
			position: [0, 62, 0],
			material: { color: "#3a3a3e", shininess: 70 }
		}, {
			name: "blade", // (a quarter circle: from the snath's top, forward, curving down to its point - flat, its edge inside)
			torusGeometry: [26, 2.6, 6, 28, Math.PI / 2],
			position: [0, 64 - 26, 0],
			rotation: [0, -Math.PI / 2, 0],
			scale: [1, 1, 0.22],
			material: { color: "#b9bcc2", shininess: 140, specular: "#ffffff" }
		}, {
			name: "edge", // (its honed edge: brighter, along the inside of the curve)
			torusGeometry: [23.6, 0.5, 4, 28, Math.PI / 2],
			position: [0, 64 - 26, 0],
			rotation: [0, -Math.PI / 2, 0],
			scale: [1, 1, 0.3],
			material: { color: "#eef0f4", shininess: 200, specular: "#ffffff" }
		}]
	},
	hourglass: { // a reaper's: dark wood caps on turned posts, the glass between - the sand running out (most of it below).
		// held up in front, to be seen (its carry: see zero.core.Body.carry())
		carry: "present",
		cylinderGeometry: [3.4, 3.4, 1, 16], // (the bottom cap)
		rotation: [P2, 0, 0], // (upright, with the forearm out level: the hand's z is up then - see carry)
		position: [0, -4, -3], // (gripped round its waist)
		material: { color: "#3b2416", shininess: 50 },
		parts: [{
			name: "topcap",
			cylinderGeometry: [3.4, 3.4, 1, 16],
			position: [0, 11, 0],
			material: { color: "#3b2416", shininess: 50 }
		}].concat([0, 1, 2].map(i => ({
			name: "post" + i,
			cylinderGeometry: [0.35, 0.35, 10, 6],
			position: [2.8 * Math.cos(i * 2.094), 5.5, 2.8 * Math.sin(i * 2.094)],
			material: { color: "#3b2416", shininess: 50 }
		})), [{
			name: "lower", // (the glass bulbs: two cones, point to point - faint, see-through)
			coneGeometry: 2.4,
			geomult: 2.1,
			geoRadialSegs: 16,
			position: [0, 3, 0],
			rotation: [Math.PI, 0, 0],
			material: { color: "#e8f2f4", transparent: true, opacity: 0.3, alphaTest: 0.01, shininess: 160, specular: "#ffffff" }
		}, {
			name: "upper",
			coneGeometry: 2.4,
			geomult: 2.1,
			geoRadialSegs: 16,
			position: [0, 8, 0],
			material: { color: "#e8f2f4", transparent: true, opacity: 0.3, alphaTest: 0.01, shininess: 160, specular: "#ffffff" }
		}, {
			name: "heap", // (the sand, run down - a mound in the lower bulb)
			coneGeometry: 1.9,
			geomult: 0.9,
			geoRadialSegs: 12,
			position: [0, 1.4, 0],
			material: { color: "#d8b878", shininess: 10 }
		}, {
			name: "left", // (what's left up top: a little, in the neck)
			coneGeometry: 0.9,
			geomult: 1.4,
			geoRadialSegs: 10,
			position: [0, 6.5, 0],
			rotation: [Math.PI, 0, 0],
			material: { color: "#d8b878", shininess: 10 }
		}, {
			name: "trickle",
			cylinderGeometry: [0.1, 0.1, 3.6, 4],
			position: [0, 4, 0],
			material: { color: "#d8b878" }
		}])
	},
	battleaxe: { // an orc's: two-bladed, upright at the side (arm down), gripped low on its shaft
		cylinderGeometry: [1.1, 1.2, 76, 8],
		rotation: [0.06, 0, 0],
		position: [0, 8, 3],
		material: { color: "#4a3220", shininess: 20 },
		parts: [{
			name: "head",
			position: [0, 30, 0],
			rotation: [0, P2, 0], // (blades fore and aft - clear of the body)
			parts: [{
				name: "socket",
				cylinderGeometry: [2, 2, 8, 10],
				material: { color: "#3c3f42", shininess: 60 }
			}, {
				name: "spike",
				coneGeometry: 1.6,
				geomult: 5,
				position: [0, 11, 0],
				material: { color: "#8a8e92", shininess: 90 }
			}].concat([1, 3].map(q => ({
				name: "blade" + q,
				cylinderGeometry: [14, 14, 0.9, 16, 1, false, q * P2 - 0.7, 1.4], // (a wedge, its arc the edge)
				rotation: [P2, 0, 0],
				material: { color: "#7d8286", shininess: 100, specular: "#cccccc", side: THREE.DoubleSide }
			})))
		}]
	},
	dagger: { // a goblin's: a crude, notched little blade, pointing forward out of the fist
		cylinderGeometry: [0.8, 0.9, 7, 8],
		rotation: [P2, 0, 0],
		position: [0, -7, 3],
		material: { color: "#3a2416", shininess: 10 },
		parts: [{
			name: "guard",
			boxGeometry: [1, 0.9, 5],
			position: [0, 3.8, 0],
			material: { color: "#6b5a2c", shininess: 60 }
		}, {
			name: "head", // (the blade)
			coneGeometry: 1.7,
			geomult: 9,
			position: [0, 11.6, 0],
			scale: [0.25, 1, 1],
			material: { color: "#8b8577", shininess: 80, specular: "#aaaaaa" }
		}, {
			name: "notch",
			coneGeometry: 0.8,
			geomult: 2.5,
			position: [0, 7.5, 1.5],
			rotation: [0.9, 0, 0],
			scale: [0.3, 1, 1],
			material: { color: "#8b8577", shininess: 80, specular: "#aaaaaa" }
		}]
	},
	longbow: { // an elf's: a slender bow, upright at the side, its string toward the back
		cylinderGeometry: [0.9, 0.9, 7, 10], // (the grip)
		rotation: [0.06, 0, 0],
		position: [0, -7, 3],
		material: { color: "#3b2a1c", shininess: 30 },
		parts: [{
			name: "limbs",
			torusGeometry: [44, 0.55, 8, 40, 1.9],
			position: [0, 0, -44],
			rotation: [0, -P2, -0.95], // (an arc about its middle, bulging forward)
			material: { color: "#8a6236", shininess: 70 }
		}, {
			name: "string",
			cylinderGeometry: [0.1, 0.1, 71.6, 5],
			position: [0, 0, -18.4],
			material: { color: "#e8e4d8" }
		}]
	},
	warhammer: { // a dwarf's: a stout shaft, a great square head, bound in brass
		cylinderGeometry: [1.1, 1.2, 58, 8],
		rotation: [0.06, 0, 0],
		position: [0, 8, 3],
		material: { color: "#4a2f1a", shininess: 20 },
		parts: [{
			name: "head",
			position: [0, 27, 0],
			parts: [{
				name: "block",
				boxGeometry: [7, 7.5, 13],
				material: { color: "#6d7276", shininess: 70, specular: "#999999" }
			}].concat([-1, 1].map(s => ({
				name: "band" + s,
				boxGeometry: [7.6, 8.1, 1.8],
				position: [0, 0, s * 5],
				material: { color: "#b08a35", shininess: 90 }
			})), [{
				name: "cap",
				coneGeometry: 1.6,
				geomult: 2,
				position: [0, 5.2, 0],
				material: { color: "#b08a35", shininess: 90 }
			}])
		}, {
			name: "pommel",
			sphereGeometry: 1.8,
			position: [0, -29, 0],
			material: { color: "#b08a35", shininess: 90 }
		}]
	},
	club: { // a troll's: most of a small tree, knots and all
		cylinderGeometry: [4.6, 1.5, 62, 10],
		rotation: [0.12, 0, 0],
		position: [0, 12, 4],
		material: { color: "#5b4028", shininess: 5 },
		parts: [{
			name: "end",
			sphereGeometry: 4.6,
			position: [0, 31, 0],
			scale: [1, 0.5, 1],
			material: { color: "#6b4d31", shininess: 5 }
		}].concat([[0.4, 24], [2.3, 17], [4, 27], [5.2, 12], [1.4, 8]].map(([a, h], i) => ({
			name: "knot" + i,
			sphereGeometry: 1.6,
			position: [Math.cos(a) * (2.6 + h * 0.05), h, Math.sin(a) * (2.6 + h * 0.05)],
			material: { color: "#4a3320", shininess: 5 }
		})))
	},
	fryingpan: { // a hobbit's: cast iron, always ready (out in front of the fist)
		cylinderGeometry: [0.7, 0.9, 14, 8],
		rotation: [P2, 0, 0],
		position: [0, -7, 6],
		material: { color: "#222426", shininess: 40 },
		parts: [{
			name: "head",
			position: [0, 13.5, 0],
			rotation: [P2, 0, 0], // (level)
			parts: [{
				name: "base",
				cylinderGeometry: [7, 6.4, 0.5, 28],
				material: { color: "#1b1d1f", shininess: 60 }
			}, {
				name: "side",
				cylinderGeometry: [6.4, 7.6, 2.4, 28, 1, true],
				position: [0, -1.2, 0],
				material: { color: "#26292b", shininess: 60, side: THREE.DoubleSide }
			}]
		}]
	},
	wrench: { // a combination wrench: chrome, open jaws at the head end (forward - local y, out of
		// the hand), a box end at the back - thrust it into a leaky appliance and the leak's fixed
		// (see Item.wrench()). on a shelf, it lies flat on the board (see zero.core.Tool)
		variety: "wrencher",
		rest: { lift: 1, rotation: [P2, 0, 0] },
		boxGeometry: [3.2, 24, 1.2],
		rotation: [P2, P2, 0], // (pointing forward, on edge)
		position: [0, -6, 10],
		material: { color: "#b8bcc0", shininess: 100, specular: "#ffffff" },
		parts: [{
			name: "head",
			position: [0, 13, 0],
			parts: [{
				name: "palm", // (the jaws' base)
				boxGeometry: [8, 3, 1.6],
				material: { color: "#b8bcc0", shininess: 100, specular: "#ffffff" }
			}, {
				name: "jaw0",
				boxGeometry: [2, 5, 1.6],
				position: [-2.8, 3.5, 0],
				material: { color: "#b8bcc0", shininess: 100, specular: "#ffffff" }
			}, {
				name: "jaw1",
				boxGeometry: [2, 5, 1.6],
				position: [2.8, 3.5, 0],
				material: { color: "#b8bcc0", shininess: 100, specular: "#ffffff" }
			}]
		}, {
			name: "boxend",
			torusGeometry: [2.6, 0.9, 6, 16],
			position: [0, -13.5, 0],
			material: { color: "#b8bcc0", shininess: 100, specular: "#ffffff" }
		}]
	},
	screwdriver: { // a flathead: an amber plastic handle, a steel shaft, its tip forward (local y, out
		// of the hand) - thrust it into a shorting appliance and it's fixed (see Item.screw()). on a
		// shelf, it lies on the board (see zero.core.Tool)
		variety: "driver",
		rest: { lift: 1.7, rotation: [P2, 0, 0] },
		cylinderGeometry: [1.5, 1.7, 10, 12],
		rotation: [P2, 0, 0], // (pointing forward)
		position: [0, -6, 4],
		material: { color: "#d08a1c", shininess: 80, specular: "#ffffff", transparent: true, opacity: 0.9 },
		parts: [{
			name: "ferrule", // (where the shaft goes in)
			cylinderGeometry: [0.9, 1.5, 1.5, 12],
			position: [0, 5.7, 0],
			material: { color: "#d08a1c", shininess: 80 }
		}, {
			name: "shaft",
			cylinderGeometry: [0.4, 0.4, 11, 8],
			position: [0, 11.5, 0],
			material: { color: "#c0c4c8", shininess: 100, specular: "#ffffff" }
		}, {
			name: "head", // (the flat tip)
			boxGeometry: [1.1, 1.6, 0.25],
			position: [0, 17.6, 0],
			material: { color: "#c0c4c8", shininess: 100, specular: "#ffffff" }
		}]
	},
	hammer: { // a claw hammer: a wooden handle, out of the hand (local y), its steel head across the
		// end (along local z: its face down, its claw up, held) - thrust it at boards nailed over a
		// portal (a low swing: Thruster's hammer) and they come off, a plank at a time (see
		// Item.hammer(), zero.core.Boards). on a shelf, it lies on its side (see zero.core.Tool)
		variety: "hammerer",
		thrust: "hammer", // (see zero.core.Thruster.thrusters.arms)
		rest: { lift: 1.6, rotation: [0, 0, P2] },
		cylinderGeometry: [1.2, 1.5, 26, 10],
		rotation: [P2, 0, 0], // (pointing forward)
		position: [0, -6, 9], // (gripped near its end)
		material: { color: "#a77b4a", shininess: 30 },
		parts: [{
			name: "head",
			position: [0, 13.5, 0],
			parts: [{
				name: "block",
				boxGeometry: [2.6, 2.8, 9],
				material: { color: "#55595d", shininess: 90, specular: "#bbbbbb" }
			}, {
				name: "face",
				cylinderGeometry: [1.6, 1.6, 2.6, 12],
				rotation: [P2, 0, 0],
				position: [0, 0, 5.6],
				material: { color: "#8a8e92", shininess: 110, specular: "#ffffff" }
			}, {
				name: "claw0",
				boxGeometry: [0.9, 2, 6],
				rotation: [0.35, 0, 0],
				position: [-0.75, -0.6, -6.8],
				material: { color: "#55595d", shininess: 90, specular: "#bbbbbb" }
			}, {
				name: "claw1",
				boxGeometry: [0.9, 2, 6],
				rotation: [0.35, 0, 0],
				position: [0.75, -0.6, -6.8],
				material: { color: "#55595d", shininess: 90, specular: "#bbbbbb" }
			}]
		}]
	},
	"padlock key": { // a small brass key: its bow (a ring) in the hand, its blade forward (local y) -
		// thrust it at a padlock it fits (eg a gate's chain - see zero.core.Chain) and it's unlocked
		// (see Item.unlock()). on a shelf, it lies flat (see zero.core.Tool)
		variety: "key",
		rest: { lift: 0.6, rotation: [P2, 0, 0] },
		boxGeometry: [1.2, 6, 0.5], // (the blade)
		rotation: [P2, 0, 0], // (pointing forward)
		position: [0, -6, 6],
		material: { color: "#c8a048", shininess: 100, specular: "#fff0c0" },
		parts: [{
			name: "bow",
			torusGeometry: [2.2, 0.6, 6, 14],
			position: [0, -4.8, 0],
			material: { color: "#c8a048", shininess: 100, specular: "#fff0c0" }
		}, {
			name: "head", // (the bit - its teeth: what goes in the lock)
			boxGeometry: [1.4, 1.6, 0.5],
			position: [0.9, 2.2, 0],
			material: { color: "#c8a048", shininess: 100, specular: "#fff0c0" }
		}]
	},
	"lacrosse stick": {
		variety: "grabber",
		cylinderGeometry: true,
		geomult: 60,
		rotation: [P2, 0, 0],
		position: [0, -8, 25],
		material: {
			color: "#0000ff"
		},
		parts: [{
			name: "perch",
			position: [0, 30, 0],
			parts: [{
				tubeGeometry: C4,
				rotation: [0, -P2, 0]
			}, {
				tubeGeometry: C4,
				rotation: [0, -P4, 0]
			}, {
				tubeGeometry: C4,
				rotation: [0, 0, 0]
			}, {
				tubeGeometry: C4,
				rotation: [0, P4, 0]
			}, {
				tubeGeometry: C4,
				rotation: [0, P2, 0]
			}]
		}]
	}
};
// trophies (ornaments - eg on a trophy case's shelves, just for looking at: see zero.core.Shelf's
// placeItem() - an item's ornament, its key here): "<metal> <kind>" - gold, silver, bronze - cup (a
// loving cup, handles and all, on a walnut plinth), figure (a little figure on a column, arms up),
// plaque (a walnut plaque, a plate on it - leaning back a little, against whatever's behind it).
// standing on y 0 (their bottoms)
(function() {
	const MARBLE = { color: 0x1d1d1f, specular: 0x666666, shininess: 90 },
		WALNUT = { color: 0x5a3622, shininess: 60, specular: 0x333333 },
		metals = {
			gold: { color: 0xd4af37, specular: 0xfff0b0, shininess: 100 },
			silver: { color: 0xc8ccd0, specular: 0xffffff, shininess: 100 },
			bronze: { color: 0xa8692e, specular: 0xffcc99, shininess: 70 }
		}, kinds = { // (part names: never a method's, or "body"/"head" - see Thing.attach())
			cup: m => [
				{ name: "base", boxGeometry: [8, 3, 8], position: [0, 1.5, 0], material: MARBLE },
				{ name: "plinth", boxGeometry: [6, 3, 6], position: [0, 4.5, 0], material: WALNUT },
				{ name: "foot", cylinderGeometry: [1.2, 2.2, 1.5, 16], position: [0, 6.75, 0], material: m },
				{ name: "stem", cylinderGeometry: [0.7, 0.9, 3, 10], position: [0, 9, 0], material: m },
				{ name: "cup", cylinderGeometry: [4.2, 1.4, 8, 20, 1, true], position: [0, 14.5, 0],
					material: CT.merge({ side: THREE.DoubleSide }, m) },
				{ name: "lip", torusGeometry: [4.2, 0.3, 6, 24], rotation: [P2, 0, 0], position: [0, 18.5, 0], material: m },
				{ name: "handle0", torusGeometry: [2, 0.35, 6, 16], position: [-4.2, 14.5, 0], material: m },
				{ name: "handle1", torusGeometry: [2, 0.35, 6, 16], position: [4.2, 14.5, 0], material: m }
			],
			figure: m => [
				{ name: "base", boxGeometry: [7, 2.5, 7], position: [0, 1.25, 0], material: MARBLE },
				{ name: "column", boxGeometry: [4, 10, 4], position: [0, 7.5, 0], material: m },
				{ name: "figure", cylinderGeometry: [0.9, 1.3, 5, 10], position: [0, 15, 0], material: m },
				{ name: "noggin", sphereGeometry: 1.1, position: [0, 18.4, 0], material: m },
				{ name: "arm0", cylinderGeometry: [0.3, 0.3, 4, 6], rotation: [0, 0, 0.5], position: [-1.6, 18.6, 0], material: m },
				{ name: "arm1", cylinderGeometry: [0.3, 0.3, 4, 6], rotation: [0, 0, -0.5], position: [1.6, 18.6, 0], material: m }
			],
			plaque: m => [
				{ name: "board", boxGeometry: [12, 15, 1.5], rotation: [-0.15, 0, 0], position: [0, 7.5, -1], material: WALNUT },
				{ name: "plate", boxGeometry: [9, 10, 0.3], rotation: [-0.15, 0, 0], position: [0, 7.6, -0.1], material: m }
			]
		};
	for (const metal in metals)
		for (const kind in kinds)
			zero.base.items[metal + " " + kind] = { parts: kinds[kind](metals[metal]) };
})();
