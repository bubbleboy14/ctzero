var P2 = Math.PI / 2;

zero.base.clothes = {
	pelvis: {
		// a tube Cloth (side edges sewn together - see ammo._.tube) hung from the frame, fitted
		// to the default body: its hips are ~9.9 in radius, centered ~4.5 behind the pelvis
		// bone. the body's default pelvis collider (see Body._ammoize) fills the skirt above the
		// legs (without it, cloth folds in over the thighs - when sitting, say - and gets stuck
		// perched on them); the thigh colliders ride the hip joints, so the legs push the skirt
		// around as they move
		skirt: {
			boxGeometry: [2, 2, 2], // the (invisible) anchor frame - kept small, inside the waistband
			position: [0, 6, -4.5],
			material: {
				transparent: true,
				opacity: 0
			},
			onlyTex: ["skirt"],
			colliders: ["thighs", "shins"], // see zero.base.clothes.colliders
			parts: [{
				name: "waistband",
				torusGeometry: [11.46, 0.8, 8, 32], // the tube's radius: segLen * 16 / 2pi
				rotation: [P2, 0, 0]
			}, {
				thing: "Cloth",
				name: "skirt",
				tube: true,
				// A-line: a fuller hem (2x the waist circumference) stands clear of the knees, has
				// room for a walking stride, and flares out when spinning. (fuller than ~2 doesn't
				// help strides further - the extra cloth just bunches against the thighs)
				flare: 2,
				width: 67.5, // circumference = width + segLen = 72 - clear of the pelvis collider (10.5)
				height: 31.5, // to just below the knee - spinning lifts the hem ~3, and at 27 that bared the knees
				segLen: 4.5,
				anchorPoints: "full" // the whole top row
			}]
		}
	},
	lumbar: {},
	ribs: {
		apron: {
			boxGeometry: true,
			scale: [10, 30, 10],
			position: [0, 0, 2.5],
			material: {
				transparent: true,
				opacity: 0
			},
			parts: [{
				thing: "Cloth",
				name: "cloth",
				height: 16,
				width: 20,
				displacement: { x: 0, y: -10, z: 6 }
			}]
		}
	},
	neck: {
		necklace: {
			torusGeometry: true,
			rotation: [2, 0, 0],
			scale: [4, 4, 4]
		},
		frills: {
			torusGeometry: [1, 0.6],
			position: [0, 2, 0],
			rotation: [2, 0, 0],
			scale: [8, 8, 2]
		},
		bowtie: {
			torusGeometry: true,
			rotation: [2, 0, 0],
			position: [0, 2, 2],
			scale: [3.5, 3.5, 3.5],
			parts: [{
				name: "left",
				coneGeometry: true,
				scale: [0.5, 1, 1],
				position: [0, 1, 0],
				rotation: [0, 0, P2]
			}, {
				name: "right",
				coneGeometry: true,
				scale: [0.5, 1, 1],
				position: [0, 1, 0],
				rotation: [0, 0, -P2]
			}]
		},
		necktie: {
			boxGeometry: true,
			scale: [15, 30, 10],
			position: [0, -18, 5],
			material: {
				transparent: true,
				opacity: 0,
				color: "#ff0000"
			},
			parts: [{
				name: "ring",
				torusGeometry: true,
				rotation: [1.8, 0, 0],
				scale: [0.25, 0.3, 0.25],
				position: [0, 0.6, -0.25]
			}, {
				thing: "Cloth",
				name: "tie",
				height: 28,
				width: 4,
				displacement: { x: 0, y: -12, z: 3 }
			}]
		},
		cape: {
			boxGeometry: true,
			scale: [20, 80, 18],
			position: [0, 0, 4],
			material: {
				transparent: true,
				opacity: 0,
				color: "#ff0000"
			},
			parts: [{
				thing: "Cloth",
				name: "cape",
				height: 40,
				width: 20,
				segLen: 10,
				displacement: { x: 0, y: -40, z: -10 }
			}]
		},
		cloak: {
			boxGeometry: true,
			scale: [22, 44, 22],
			position: [0, -15, 0],
			material: {
				transparent: true,
				opacity: 0,
				color: "#ff0000"
			},
			rigids: ["weight"],
			parts: [{
				name: "weight",
				friction: 1000,
				sphereGeometry: 0.25,
				position: [0, 0.6, 0],
//				boxGeometry: [1, 0.25, 1],
//				position: [0, 0.63, 0],
				material: {
					transparent: true,
					opacity: 0,
					color: "#ff0000"
				}
			}, {
				thing: "Cloth",
				name: "cloak",
				height: 120,
				width: 120,
				segLen: 12,
				flatDim: "y",
				anchorFriction: 2,
				anchorPoints: "none",
				displacement: { x: 0, y: 20, z: 0 },
				tweaks: {
					kDF: 1
				}
			}]
		},
		fznpak: {
			fzreen: "fzreen",
			parts: [{
				name: "strap",
				torusGeometry: [6, 2],
				rotation: [2, 0, 0]
			}, {
				name: "ball",
				sphereGeometry: 8,
				position: [0, 0, -10]
			}, {
				name: "cone",
				coneGeometry: true,
				position: [0, 10, -10],
				scale: [20, -10, 2]
			}, {
				name: "fzreen",
				kind: "stream",
				position: [0, 46, -10],
				planeGeometry: [50, 50]
			}]
		}
	},
	clavicle: {},
	shoulder: {
		pad: {
			sphereGeometry: true,
			scale: [4, 4, 4]
		},
		spike: {
			coneGeometry: true,
			position: [0, 6, 0],
			scale: [2, 6, 2]
		},
		spikes: {
			sphereGeometry: true,
			scale: [4, 4, 4],
			parts: [{
				coneGeometry: true,
				position: [0, 1, 0],
				scale: [0.1, 1.2, 0.1]
			}, {
				coneGeometry: true,
				position: [0, 0.5, 1],
				rotation: [1, 0, 0],
				scale: [0.1, 1.2, 0.1]
			}, {
				coneGeometry: true,
				position: [0, 0.5, -1],
				rotation: [-1, 0, 0],
				scale: [0.1, 1.2, 0.1]
			}]
		}
	},
	elbow: {},
	wrist: {
		bracelet: {
			torusGeometry: true,
			rotation: [-2, 0, 0],
			scale: [2, 2, 2]
		},
		strip: {
			torusGeometry: 3,
			rotation: [-2, 0, 0],
			parts: [{
				thing: "Cloth",
				name: "ribbon",
				height: 24,
				width: 8
			}]
		}
	},
	finger: {
		ring: {
			torusGeometry: true,
			rotation: [-2, 0, 0],
			scale: [0.5, 0.5, 0.5]
		}
	},
	hip: {},
	knee: {},
	ankle: {
		anklet: {
			torusGeometry: true,
			rotation: [1, 0, 0],
			scale: [3, 3, 3]
		}
	},
	toe: {},
	aura: {
		dry: {
			scale: [3, 3, 3],
			parts: [{
				name: "smoke",
				kind: "aura",
				thing: "Particles"
			}]
		},
		cold: {
			scale: [80, 80, 80],
			parts: [{
				name: "bubble",
				kind: "aura",
				thing: "Bit",
				frozen: true,
				sphereSegs: 4
			}]
		},
		wet: {
			scale: [80, 80, 80],
			parts: [{
				name: "water",
				kind: "aura",
				thing: "Bit",
				vstrip: "templates.one.vstrip.water"
			}]
		},
		hot: {
			scale: [80, 80, 80],
			parts: [{
				name: "sparks",
				kind: "aura",
				thing: "Bit",
				vstrip: "templates.one.vstrip.sparks"
			}]
		}
	}
};

zero.base.clothes.head = { // hats
	glasses: {
		parts: [{
			name: "left",
			circleGeometry: true,
			position: [-3, 5, 10],
			scale: [2, 2, 2],
			material: {
				transparent: true,
				shininess: 100,
				opacity: 0.5
			}
		}, {
			name: "right",
			circleGeometry: true,
			position: [3, 5, 10],
			scale: [2, 2, 2],
			material: {
				transparent: true,
				shininess: 100,
				opacity: 0.5
			}
		}, {
			name: "lear",
			boxGeometry: true,
			position: [-6, 6, 5],
			scale: [0.2, 0.2, 10]
		}, {
			name: "rear",
			boxGeometry: true,
			position: [6, 6, 5],
			scale: [0.2, 0.2, 10]
		}, {
			name: "front",
			boxGeometry: true,
			position: [0, 6, 10],
			scale: [12, 0.2, 0.2]
		}]
	},
	clownnose: {
		sphereGeometry: 2,
		position: [0, 3, 12],
		material: {
			color: "#ff0000",
			shininess: 100
		}
	},
	conical: {
		coneGeometry: true,
		position: [0, 30, 0],
		scale: [10, 20, 10],
		parts: [{
			thing: "Cloth",
			name: "tassel",
			height: 24,
			width: 4,
			displacement: { x: 0, y: 0, z: 0 }
		}]
	},
	veil: {
		rigids: ["ball", "fb1", "fb2"],
		onlyTex: ["cloth"],
		parts: [{
			name: "ball",
			sphereGeometry: 8,
			position: [0, 8.3, 2.3]
		}, {
			name: "wimple",
			sphereGeometry: 6,
			position: [0, -1, 3]
		}, {
			name: "fb1",
			sphereGeometry: 5,
			position: [6, 5, 11],
			material: {
				transparent: true,
				opacity: 0
			}
		}, {
			name: "fb2",
			sphereGeometry: 5,
			position: [-6, 5, 11],
			material: {
				transparent: true,
				opacity: 0
			}
		}, {
			name: "hangspot",
			boxGeometry: true,
			scale: [10, 1, 1],
			position: [0, 20, -17],
			material: {
				transparent: true,
				opacity: 0
			}
		}, {
			name: "cloth",
			thing: "Cloth",
			flatDim: "y",
			segLen: 8,
			width: 56,
			height: 40,
			margin: 1,
			frame: "hangspot",
			anchorPoints: "thirts",
			displacement: { x: 0, y: 0, z: 0 }
		}]
	},
	donut: {
		torusGeometry: true,
		rotation: [1, 0, 0],
		position: [0, 10, 0],
		scale: [10, 10, 10],
		rigids: ["sphere"],
		parts: [{
			name: "sphere",
			sphereGeometry: 8,
			position: [0, 0, 0.8],
			scale: [0.1, 0.1, 0.1],
			material: {
				transparent: true,
				opacity: 0
			}
		}, {
			thing: "Cloth",
			name: "veil",
			height: 16,
			width: 16,
			displacement: { x: 0, y: -10, z: 10 },
			material: {
				transparent: true,
				opacity: 0.5
			}
		}]
	},
	crown: {
		parts: [{
			name: "rim",
			torusGeometry: true,
			rotation: [-1.8, 0, 0],
			position: [0, 10, 0],
			scale: [8, 8, 8]
		}, {
			name: "spike1",
			kind: "spike",
			coneGeometry: true,
			position: [0, 20, 8],
			scale: [2, 10, 2]
		}, {
			name: "spike2",
			kind: "spike",
			coneGeometry: true,
			position: [0, 20, -8],
			scale: [2, 10, 2]
		}, {
			name: "spike3",
			kind: "spike",
			coneGeometry: true,
			position: [8, 20, 0],
			scale: [2, 10, 2]
		}, {
			name: "spike4",
			kind: "spike",
			coneGeometry: true,
			position: [-8, 20, 0],
			scale: [2, 10, 2]
		}]
	},
	octahedron: {
		octahedronGeometry: true,
		position: [0, 15, 0],
		scale: [15, 15, 15]
	},
	stovepipe: {
		circleGeometry: 15,
		rotation: [1, 0, 0],
		position: [0, 10, 0],
		parts: [{
			name: "pipe",
			cylinderGeometry: 7,
			rotation: [-2, 0, 0],
			position: [0, 0, -5]
		}]
	},
	tricorn: {
		circleGeometry: 20,
		circleSegs: 3,
		rotation: [1, 0, 0],
		position: [0, 10, 0],
		parts: [{
			name: "pipe",
			sphereSegs: 6,
			sphereGeometry: 10,
			position: [0, 0, -5]
		}]
	},
	beret: {
		sphereSegs: 3,
		sphereGeometry: 10,
		rotation: [0, 0, 2],
		position: [0, 15, 0]
	},
	don: {
		circleGeometry: 15,
		rotation: [1, 0, 0],
		position: [0, 10, 0],
		material: {
			side: THREE.DoubleSide
		},
		parts: [{
			name: "dome",
			sphereGeometry: 7,
			position: [0, 1, 0]
		}]
	}
};

zero.base.clothes.held = zero.base.items; // for backwards compatibility

// collider presets, for a garment's colliders[] - invisible kinematic bodies (Garment adds them
// as rigids) on bones by name, positioned bone-local, so they don't depend on where the garment
// itself sits. torso and pelvis are on every (ammoized) body by default (Body._ammoize), so
// garments only list extras, eg thighs. sized for the default body (ctone models/one/body.js) - physics sizes are world
// units, so they don't follow bone/body scaling
zero.base.clothes.colliders = { // capsules - rounded ends, so cloth can't perch on them
	torso: [{ // chest to belly: ~17 wide, 13 deep, 21 tall
		name: "torso",
		bone: "ribs",
		capsule: [7.5, 6], // 21 tall overall
		sphereGeometry: 7.5, // (invisible - the capsule is what collides)
		position: [0, 5, 0.6]
	}],
	pelvis: [{ // hips (mesh radius up to ~9.9): full width from just below the hip joints up to the belt line
		name: "pelvis",
		bone: "pelvis",
		capsule: [10.5, 8], // 29 tall overall - the domes reach up into the belly, down between the thighs
		sphereGeometry: 10.5,
		position: [0, 4, -4.5] // the hips' center is ~4.5 behind the pelvis bone
	}],
	thighs: ["left", "right"].map((side, i) => ({
		name: side[0] + "thigh",
		bone: side + "_leg_hip",
		// the thigh mesh is ~5.3 in radius below the hip (~6.7 at the joint-level ring) down to
		// ~5.1 at the knee. colliders must enclose the mesh with room to spare: cloth resting on
		// (or briefly pushed into) a tight one shows the body through - at 5.5 a walk still did
		capsule: [6.5, 19], // from just below the joint to just below the knee
		sphereGeometry: 6.5,
		position: [i ? 1 : -1, -14.5, -1.5] // bone-local: the axis is a little inside and behind the joint
	})),
	shins: ["left", "right"].map((side, i) => ({ // upper shins (mesh ~4.3 below the knee, ~3.2 lower)
		name: side[0] + "shin",
		bone: side + "_leg_knee",
		capsule: [4.5, 10], // knee to mid-shin - long garments would want more
		sphereGeometry: 4.5,
		position: [i ? -0.5 : 0.5, -6, -0.5]
	}))
};

zero.base.clothes.procedurals = function(kind, objStyle, fakeKeys) {
	var isheld = kind == "held";
	if (!isheld && !kind.startsWith("worn_"))
		return objStyle ? {} : []; // TODO: move held somewhere else?
	var zb = zero.base, bpart = kind.slice(5) || kind,
		gz = isheld ? zb.items : zb.clothes[bpart], robj = {},
		tmod = "zero.base.", thing = isheld ? "Item" : "Garment";
	if (isheld)
		tmod += "clothes." + bpart + ".";
	else
		tmod += "items.";
	Object.keys(gz).forEach(function(name) {
		robj[name] = {
			name: name,
			kind: kind,
			thing: thing,
			template: tmod + name
		};
		if (isheld)
			robj[name].variety = gz[name].variety || "knocker";
		if (fakeKeys)
			robj[name].fakeKey = "procedural." + kind + "." + name;
	});
	return objStyle ? robj : Object.values(robj);
};