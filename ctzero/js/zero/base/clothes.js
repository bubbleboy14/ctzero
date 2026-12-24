var P2 = Math.PI / 2;

zero.base.clothes = {
	pelvis: {
		// a tube Cloth (side edges sewn together - see ammo._.tube) hung from the frame, fitted
		// to the default body: its hips are ~9.9 in radius, centered ~4.5 behind the pelvis
		// bone. the wearer's default colliders (zero.base.clothes.defaultColliders) do the rest:
		// pelvis fills the skirt above the legs (without it, cloth folds in over the thighs -
		// when sitting, say - and gets stuck perched on them), and thighs + shins ride the leg
		// joints, so the legs push the skirt around as they move
		skirt: {
			boxGeometry: [2, 2, 2], // the (invisible) anchor frame - kept small, inside the waistband
			position: [0, 6, -4.5],
			material: {
				transparent: true,
				opacity: 0
			},
			onlyTex: ["skirt"],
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
				// collision margin (x3 - see ammo.softBody()): the cloth keeps ~2 off the colliders.
				// at the default (0.05), the walk "dance" stretched the hem across the swinging
				// thighs and its own tension pulled it in - ~9 nodes inside the legs on average at
				// 30fps, vs ~0.5 at 0.7 (1 is barely better, and puffier)
				margin: 0.7,
				// stitched to the waistband (see ammo.pin()): anchored, its top row hung ~2 below the
				// band at rest, and got dragged 3-7 off it walking, 14-19 sprinting
				pinned: true,
				anchorPoints: "full" // the whole top row
			}]
		}
	},
	lumbar: {},
	ribs: {
		// a sleeveless top: a tube (see ammo._.tube) pinned to a ring around the chest at about
		// armpit height (y ~-5 - the torso's ~9 in radius there, centered ~1 behind the ribs
		// bone), down to the hips, flaring to clear the pelvis collider (10.5 + margin), plus
		// two (rigid) straps over the shoulders. the arms hang right against the torso (their
		// colliders overlap the torso's - no room for cloth between), so it ignores them: up
		// top, the arm just covers the robodress's side, as an armhole would show it
		robodress: {
			boxGeometry: [2, 2, 2], // the (invisible) anchor frame, at the ring's center
			position: [0, 11.5, 0], // ribs-local: armpit height
			material: {
				transparent: true,
				opacity: 0
			},
			onlyTex: ["robodress", "lstrap", "rstrap"],
			parts: ["left", "right"].map((side, i) => ({
				// a half torus from the chest, over the shoulder, to the back, ending at the ring.
				// rotated so its arc runs front to back (local x -> world -z) with its axis across
				// the shoulder (local z -> world x), stretched tall, and flattened into a band
				name: side[0] + "strap",
				bone: side + "_arm_clavicle",
				torusGeometry: [7, 0.8, 6, 16, Math.PI],
				rotation: [0, P2, 0],
				scale: [1, 1.5, 2.5],
				// centered over the shoulder, a little back (the upper back bulges more than the
				// chest): its centerline clears the body by ~0.6-1.7, ending inside the robodress's top
				position: [i ? -6.9 : 6.9, -8.1, -3.2]
			})).concat([{
				thing: "Cloth",
				name: "robodress",
				tube: true,
				width: 64, // radius ~10.8: clear of the torso collider (7.5) + margin
				height: 32, // to the hips
				segLen: 4,
				flare: [1, 1, 1, 1.05, 1.15, 1.25], // out over the hips (the pelvis collider)
				margin: 0.7,
				ignore: ["arms"],
				pinned: true,
				anchorPoints: "full"
			}])
		},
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
		collar: { // a pet's, with a bell
			torusGeometry: [1, 0.12, 8, 24],
			position: [0, 1, 0],
			rotation: [1.8, 0, 0],
			scale: [5, 5, 5],
			material: { color: 0xb01020 },
			parts: [{
				name: "bell",
				sphereGeometry: 0.22,
				sphereSegs: 12,
				position: [0, 1.25, 0.1],
				material: { color: 0xe0b030, shininess: 120 }
			}]
		},
		spikecollar: { // a tough one's: leather, with studs all around
			torusGeometry: [1, 0.14, 8, 24],
			position: [0, 2.6, 0], // (up off of buff shoulders)
			rotation: [1.8, 0, 0],
			scale: [5.4, 5.4, 5.4],
			material: { color: 0x1c1612 },
			parts: [...Array(12).keys()].map(i => i * Math.PI / 6).map((a, i) => ({
				name: "stud" + i,
				coneGeometry: 0.09,
				geomult: 2.6,
				position: [Math.cos(a) * 1.22, Math.sin(a) * 1.22, 0],
				rotation: [0, 0, a - Math.PI / 2], // (pointing out)
				material: { color: 0xc8ccd2, shininess: 120 }
			}))
		},
		bolts: { // a monster's: one out each side of the neck (the ring itself unseen)
			torusGeometry: [1, 0.1, 4, 12],
			position: [0, 2.7, 1.2], // (on the neck, just under the jaw - its middle, front to back)
			scale: [4.6, 4.6, 4.6],
			material: { transparent: true, opacity: 0, depthWrite: false },
			parts: [1, -1].map(sx => ({
				name: sx > 0 ? "left" : "right",
				cylinderGeometry: [0.17, 0.17, 0.75, 10],
				position: [sx * 0.8, 0, 0],
				rotation: [0, 0, Math.PI / 2], // (along x: out the side - its -y outward, on the left)
				material: { color: 0x5c5e60, shininess: 90, specular: 0x888888 },
				parts: [{
					name: "head",
					cylinderGeometry: [0.27, 0.27, 0.14, 6], // (a hex nut, on its end)
					position: [0, -sx * 0.4, 0], // (on the outer end)
					material: { color: 0x4a4c4e, shininess: 70 }
				}]
			}))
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
		// a cloak that stays on: an open wrap (see ammo._.tube) hung from a collar at the base of
		// the neck - its whole top row pinned to it (see ammo.pin()), open in front,
		// flaring out over the shoulders (the wearer's shoulders colliders) down to the knees.
		// the collar sits in the narrow gap between the head collider's lower dome and the
		// shoulders - its ring touches them a little (anchored, so it holds; the torus covers it)
		cloak: {
			boxGeometry: [2, 2, 2], // the (invisible) anchor frame, at the collar's center
			position: [0, -0.6, 0.5], // the base of the neck, resting on the shoulders colliders' inner ends
			material: {
				transparent: true,
				opacity: 0
			},
			onlyTex: ["cloak"],
			parts: [{
				name: "collar",
				torusGeometry: [8, 0.7, 8, 32], // the wrap's top radius: width / (2pi * wrap)
				rotation: [P2, 0, 0]
			}, {
				thing: "Cloth",
				name: "cloak",
				wrap: 0.8, // open in front (at 0.9, the front edges met - a bell, not a cloak)
				width: 40,
				height: 64, // to just below the knee
				segLen: 4,
				// per row (17 rows): straight out over the shoulders (row 1 clears them), then a
				// bell out past the arms - the hands hang at +-24, and a narrower cloak (2.7 at
				// the hem, ~19.6 at the hands) wrapped tight over the arms, its stretched faces
				// cutting across them
				flare: [1, 2, 2.2, 2.4, 2.6, 2.75, 2.9, 3, 3.1, 3.2, 3.25, 3.3, 3.35, 3.4, 3.4, 3.4, 3.4],
				// (see the skirt) the flare spreads its columns 8-14 apart, and faces that wide cut
				// corners across rounded shoulders/arms between nodes: at rest, faces sat >1 into
				// the colliders ~4x as much at 0.7 (shoulders, forearms, hands showing). 1.2 is a
				// little less puffy, but leaves the shoulders ~1.8 deep
				margin: 1.5,
				pinned: true, // stitched to the collar (see ammo.pin()) - anchors gave way
				anchorPoints: "full" // the whole top row
			}]
		},
		// the old cloak: a big sheet dropped over the shoulders - no anchors, it just balances
		// (on its frame, a box about the size of the shoulders)
		slipcloak: {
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
		// the slipcloak, dissolving - green, translucent, glowing a little. (a boss's acid orb drops
		// one on you - see vu.game.Boss.Orb.acidcloak(): it burns until you shake it off)
		acidcloak: {
			boxGeometry: true,
			scale: [22, 44, 22],
			position: [0, -15, 0],
			material: {
				transparent: true,
				opacity: 0,
				color: "#ff0000"
			},
			rigids: ["weight"],
			onlyTex: ["cloak"],
			parts: [{
				name: "weight",
				friction: 1000,
				sphereGeometry: 0.25,
				position: [0, 0.6, 0],
				material: {
					transparent: true,
					opacity: 0,
					color: "#ff0000"
				}
			}, {
				thing: "Cloth",
				name: "cloak",
				height: 108,
				width: 108,
				segLen: 12,
				flatDim: "y",
				// it clings: the middle 2x2 of its 10x10 nodes are pinned on top of the head (it
				// drapes over you like a sheet) - till you've shaken it loose (see ammo.unpin())
				pinned: true,
				anchorPoints: [44, 45, 54, 55],
				displacement: { x: 0, y: 42, z: 0 }, // (the pins: just over the head's collider)
				tweaks: {
					kDF: 1
				},
				material: {
					color: 0x66ff22,
					emissive: 0x153a05,
					transparent: true,
					opacity: 0.75,
					side: THREE.DoubleSide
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
		pauldron: { // spiked iron, over a big shoulder (it clears a buff one)
			halfSphere: 1,
			sphereSegs: 18,
			position: [0, 0.5, 0],
			scale: [8.6, 8.2, 8.6],
			material: { color: 0x4a4d50, shininess: 35, specular: 0x444444, side: THREE.DoubleSide },
			parts: [{
				name: "rim",
				torusGeometry: [1, 0.06, 8, 28],
				rotation: [Math.PI / 2, 0, 0],
				material: { color: 0x2c2e30, shininess: 60 }
			}].concat([[0, 0], [0.85, 0], [0.85, 1], [0.85, 2], [0.85, 3]].map(([lean, q], i) => ({
				name: "spike" + i, // (one on top, four leaning out around it)
				rotation: [lean * Math.cos(q * Math.PI / 2), 0, lean * Math.sin(q * Math.PI / 2)],
				parts: [{
					coneGeometry: 0.17,
					geomult: 4,
					position: [0, 1.3, 0],
					material: { color: 0xb8b4a8, shininess: 100 }
				}]
			})))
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
		},
		hobbitfoot: { // a big, bare, hairy foot, over the wearer's own - and a rolled-up trouser cuff
			mirror: true, // (this is the left - see zero.core.Garment)
			parts: [{
				name: "shin",
				cylinderGeometry: [3.1, 3.4, 8.5, 18],
				position: [0, 2.2, 0.5],
				material: { color: 0xa06e50, shininess: 12, specular: 0x222222 }
			}, {
				name: "cuff",
				torusGeometry: [3, 1.05, 10, 24],
				rotation: [Math.PI / 2, 0, 0],
				position: [0, 5.7, 0.6],
				material: { color: 0x17171a, shininess: 10 }
			}, {
				name: "heel",
				sphereGeometry: 3.1,
				sphereSegs: 18,
				position: [0.2, -1.2, -0.6],
				scale: [1, 0.9, 1.1],
				material: { color: 0xa06e50, shininess: 12, specular: 0x222222 }
			}, {
				name: "sole",
				sphereGeometry: 4,
				sphereSegs: 18,
				position: [0.6, -2.7, 4],
				scale: [0.95, 0.4, 1.7],
				material: { color: 0xa06e50, shininess: 12, specular: 0x222222 }
			}, {
				name: "instep", // (the hairy part)
				sphereGeometry: 4,
				sphereSegs: 22,
				position: [0.4, -1.5, 4.6],
				rotation: [0.2, 0, 0],
				scale: [0.88, 0.66, 1.7],
				material: { color: 0xa06e50, shininess: 12, specular: 0x222222 },
				parts: [{
					name: "hair",
					sphereGeometry: 3.6, // (just the top of it)
					sphereSegs: 22,
					position: [0, 1.15, -0.1],
					scale: [0.98, 0.92, 0.95],
					material: { color: 0x6b3f1d },
					fur: { length: 1.5, density: 5, root: 0.5, part: [0, 0, -100], comb: 1.2, droop: 0.35, curl: 0.6 }
				}]
			}, {
				name: "ball",
				sphereGeometry: 4.3,
				sphereSegs: 22,
				position: [0.5, -2.1, 8.8],
				scale: [1, 0.45, 0.95],
				material: { color: 0xa06e50, shininess: 12, specular: 0x222222 }
			}].concat([ // (toes, the big one first: how far over, forward, size)
				[-2.4, 13, 1.45], [-0.2, 13.2, 1.05], [1.5, 12.7, 0.95], [3, 11.9, 0.9], [4.3, 10.7, 0.85]
			].map(([x, z, r], i) => ({
				name: "toe" + i,
				sphereGeometry: r,
				sphereSegs: 14,
				position: [x, r - 3.9, z],
				rotation: [0, i * 0.07 - 0.05, 0],
				scale: [1, 0.95, 1.5],
				material: { color: 0xa06e50, shininess: 12, specular: 0x222222 },
				parts: [{
					name: "nail",
					sphereGeometry: r * 0.62,
					sphereSegs: 10,
					position: [0, r * 0.62, r * 0.55],
					rotation: [0.6, 0, 0],
					scale: [1, 0.4, 0.9],
					material: { color: 0xa88068, shininess: 30 }
				}].concat((i < 3) ? [{
					name: "tuft",
					sphereGeometry: r * 0.5,
					sphereSegs: 10,
					position: [0, r * 0.58, -r * 0.4],
					material: { color: 0x6b3f1d },
					fur: { length: 0.7, density: 5, root: 0.45, part: [0, 0, -100], comb: 1, droop: 0.2, layers: 8 }
				}] : [])
			})))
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
	sunglasses: { // aviators: gold frames, dark lenses
		parts: [-1, 1].reduce((all, side) => all.concat([{
			name: "rim" + side,
			torusGeometry: [1, 0.07, 6, 28],
			position: [side * 2.9, 5.4, 11],
			rotation: [0, side * 0.25, side * 0.2], // (wrapped around the face a bit, drooping outward)
			scale: [2.4, 1.9, 1.5],
			material: { color: 0xc9a23a, shininess: 120 }
		}, {
			name: "lens" + side,
			sphereGeometry: 1,
			sphereSegs: 20,
			position: [side * 2.9, 5.4, 11],
			rotation: [0, side * 0.25, side * 0.2],
			scale: [2.4, 1.9, 0.3],
			material: { color: 0x0b0d10, specular: 0x99aabb, shininess: 150 }
		}, {
			name: "arm" + side,
			boxGeometry: true,
			position: [side * 6, 6.1, 6],
			rotation: [0, side * -0.13, 0],
			scale: [0.2, 0.25, 9.6],
			material: { color: 0xc9a23a, shininess: 120 }
		}]), [{
			name: "bridge",
			boxGeometry: true,
			position: [0, 6.3, 11.4],
			scale: [1.8, 0.2, 0.2],
			material: { color: 0xc9a23a, shininess: 120 }
		}])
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
		rigids: ["fb1", "fb2"], // the ball's just the cap now - the wearer's head collider holds the cloth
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
			// the cloth's front edge (where it's anchored) lands 20 ahead of this: at the
			// hairline, so the veil frames the face (further forward, the edge juts out past
			// the brow, and pulls the back up enough to show the back of the head)
			position: [0, 17.5, -9],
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
			firmAnchors: true, // massless hangspot - see ammo.kinematic()
			displacement: { x: 0, y: 0, z: 0 }
		}]
	},
	donut: {
		torusGeometry: true,
		rotation: [1, 0, 0],
		position: [0, 10, 0],
		scale: [10, 10, 10],
		parts: [{ // (the wearer's head collider keeps the veil off the face)
			thing: "Cloth",
			name: "veil",
			height: 16,
			width: 16,
			firmAnchors: true, // see ammo.kinematic()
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
	dwarfhelm: { // an iron dome, bound in brass, with a nose guard
		halfSphere: 1,
		sphereSegs: 24,
		position: [0, 8.4, 1.8],
		scale: [8, 8.1, 8.9],
		material: { color: 0x5a5e62, shininess: 50, specular: 0x666666, side: THREE.DoubleSide },
		parts: [{
			name: "rim",
			torusGeometry: [1, 0.07, 8, 36],
			rotation: [Math.PI / 2, 0, 0],
			material: { color: 0xb08a35, shininess: 90 }
		}, {
			name: "ridge", // (front to back)
			torusGeometry: [1, 0.05, 8, 24, Math.PI],
			rotation: [0, Math.PI / 2, 0],
			material: { color: 0xb08a35, shininess: 90 }
		}, {
			name: "band", // (side to side)
			torusGeometry: [1, 0.05, 8, 24, Math.PI],
			material: { color: 0xb08a35, shininess: 90 }
		}, {
			name: "knob",
			sphereGeometry: 0.13,
			position: [0, 1.06, 0],
			material: { color: 0xb08a35, shininess: 90 }
		}, {
			name: "noseguard",
			boxGeometry: [0.17, 0.5, 0.07],
			position: [0, -0.22, 1.04],
			material: { color: 0x5a5e62, shininess: 50, specular: 0x666666 }
		}]
	},
	hood: { // a reaper's: deep and black - a cowl over the head, open at the face (the face in its shadow), down under the
		// jaw; and a high collar round the neck, closed all round, flaring down to the reaper cloak's (see neck)
		parts: [{
			name: "cowl",
			sphereGeometry: 1,
			sphereSegs: 28,
			geoPhiStart: Math.PI / 2 + 0.95, // (open in front: +z is phi PI / 2 - the gap's 1.9 wide)
			geoPhiLength: 2 * Math.PI - 1.9,
			geoThetaLength: 2.6, // (down under the jaw, closing in toward the neck)
			position: [0, 7.6, 0.4],
			scale: [10.2, 11.6, 11.2],
			material: { color: 0x141215, shininess: 8, specular: 0x111111, side: THREE.DoubleSide }
		}, {
			name: "collar", // (from under the chin down the neck, flaring to the shoulders)
			cylinderGeometry: [4.6, 7.4, 9, 24, 1, true],
			position: [0, -6.2, -0.6],
			material: { color: 0x141215, shininess: 8, specular: 0x111111, side: THREE.DoubleSide }
		}]
	},

	circlet: { // an elf's: a fine silver band, dipping at the brow to a green stone
		position: [0, 9.4, 2],
		rotation: [0.12, 0, 0],
		parts: [{
			name: "band",
			torusGeometry: [1, 0.028, 8, 48],
			rotation: [Math.PI / 2, 0, 0],
			position: [0, 0, -0.5],
			scale: [7.7, 8.7, 7],
			material: { color: 0xd8dde2, shininess: 120, specular: 0xffffff }
		}, {
			name: "stone",
			octahedronGeometry: true,
			position: [0, -0.5, 8],
			scale: [0.6, 1, 0.4],
			material: { color: 0x1fa866, shininess: 140, specular: 0xffffff }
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

// collider presets - invisible kinematic bodies on bones by name, positioned bone-local, owned
// (and shared, ref-counted) by the Body (see Body.collide()). every ammoized body gets the
// defaultColliders below (as does any wearer of a cloth garment); a garment's colliders[] lists
// extras. sized for the default body (ctone models/one/body.js + head.js) - physics sizes are
// world units, so they don't follow bone/body scaling
zero.base.clothes.colliders = { // capsules - rounded ends, so cloth can't perch on them
	torso: [{ // chest to belly: ~17 wide, 13 deep, 21 tall
		name: "torso",
		bone: "ribs",
		group: "torso", // (sleeves ignore it - see top())
		capsule: [7.5, 6], // 21 tall overall
		sphereGeometry: 7.5, // (invisible - the capsule is what collides)
		position: [0, 5, 0.6]
	}],
	pelvis: [{ // hips (mesh radius up to ~9.9): full width from just below the hip joints up to the belt line
		name: "pelvis",
		bone: "pelvis",
		group: "pelvis", // (pant legs ignore it - see pants())
		capsule: [10.5, 8], // 29 tall overall - the domes reach up into the belly, down between the thighs
		sphereGeometry: 10.5,
		position: [0, 4, -4.5] // the hips' center is ~4.5 behind the pelvis bone
	}],
	thighs: ["left", "right"].map((side, i) => ({
		name: side[0] + "thigh",
		bone: side + "_leg_hip",
		group: side, // (the other pant leg ignores it - see pants())
		// the thigh mesh is ~5.3 in radius below the hip (~6.7 at the joint-level ring) down to
		// ~5.1 at the knee. colliders must enclose the mesh with room to spare: cloth resting on
		// (or briefly pushed into) a tight one shows the body through - at 5.5 a walk still did
		capsule: [6.5, 19], // from just below the joint to just below the knee
		sphereGeometry: 6.5,
		firm: true, // massless (see ammo.kinematic()) - a little less poke-through on a spin-walk
		position: [i ? 1 : -1, -14.5, -1.5] // bone-local: the axis is a little inside and behind the joint
	})),
	shins: ["left", "right"].map((side, i) => ({ // upper shins (mesh ~4.3 below the knee, ~3.2 lower)
		name: side[0] + "shin",
		bone: side + "_leg_knee",
		group: side,
		capsule: [4.5, 10], // knee to mid-shin (calves takes it from there)
		sphereGeometry: 4.5,
		position: [i ? -0.5 : 0.5, -6, -0.5]
	})),
	calves: ["left", "right"].map((side, i) => ({ // lower legs: mesh ~2.4-2.7 in radius, mid-shin to ankle
		name: side[0] + "calf",
		bone: side + "_leg_knee",
		group: side,
		capsule: [3.4, 8], // 14.8 long: overlapping the shins, down to the ankle (~25.6 below the knee)
		sphereGeometry: 3.4,
		// the shin angles out ~0.074 rad and back ~0.078 (to the ankle at +-1.9, -25.5, -2)
		rotation: [0.078, 0, i ? -0.074 : 0.074],
		position: [i ? -1.8 : 1.8, -18.9, -0.9]
	})),
	head: [{ // skull (head.js): chin (~3 below the head bone) to crown (~15.4 above), ~15.6 wide, 16.6 deep (nose included)
		name: "head",
		bone: "head",
		// roomy: a snug one (9, ~1.3 clear of the back of the skull) showed the head through a
		// veil - coarse cloth (8-unit segments) cuts corners across a curve, ~2 deep at r9.
		// this clears the nose by ~1 and the crown, ears and back of the head by ~3
		group: "head", // (a top's straps can ignore it - see top())
		capsule: [11, 5], // 27 tall overall
		sphereGeometry: 11,
		// massless (see ammo.kinematic()): cloth hangs its weight on the head, and sank through one
		// with mass - a veil's middle sat ~5 deep at 30fps, showing the head, then fell through
		firm: true,
		position: [0, 5, 2] // skull center: up and forward of the head bone
	}],
	// the tops of the shoulders and the upper chest, neck to arm: the body's top surface runs
	// from y ~7.4 beside the neck down to ~4.3 at the shoulder (a ~21deg slope), and the chest
	// fills out forward of it, between there and the torso collider. without these, a cloak hung
	// on nothing but the upperarms' domes (and the cloth sank into them). stands ~0.9 above the
	// shoulder tops; a few chest verts stay just outside (< 1)
	shoulders: ["left", "right"].map((side, i) => ({
		name: side[0] + "shoulder",
		bone: side + "_arm_clavicle",
		capsule: [5, 8], // 18 long: from beside the neck out to the shoulder joint
		sphereGeometry: 5,
		rotation: [0, 0, i ? -1.2 : 1.2], // lying along the shoulder line, sloping down and out
		position: [i ? -6.9 : 6.9, -3.15, -2.2]
	})),
	upperarms: ["left", "right"].map((side, i) => ({ // mesh ~4 in radius (~5.9 at the deltoid), 17 long
		name: side[0] + "upperarm",
		bone: side + "_arm_shoulder",
		group: "arms", // (a sleeveless top ignores them - see top())
		capsule: [4.5, 11], // 20 long overall: from the shoulder joint nearly to the elbow
		sphereGeometry: 4.5,
		// the arm angles out ~0.25 rad as it goes down (to the elbow at +-4.3, -16.6), so the
		// capsule's tilted to match, centered ~8 down it
		rotation: [0, 0, i ? -0.253 : 0.253],
		position: [i ? -2 : 2, -7.8, 0.9]
	})),
	forearms: ["left", "right"].map((side, i) => ({ // mesh ~3.2 in radius at the elbow, ~2.6 lower; 13.8 long
		name: side[0] + "forearm",
		bone: side + "_arm_elbow",
		group: "arms",
		capsule: [3.9, 8], // 15.8 long overall: elbow to wrist
		sphereGeometry: 3.9,
		// the forearm angles out ~0.375 rad and forward ~0.16 (to the wrist at +-5, -12.7, 2.1)
		rotation: [-0.16, 0, i ? -0.375 : 0.375],
		position: [i ? -2.6 : 2.6, -6.4, 1.2]
	})),
	hands: ["left", "right"].map((side, i) => ({ // hand mesh ~4.7 wide, 6.6 deep, 12 long (to the fingertips)
		name: side[0] + "hand",
		bone: side + "_arm_wrist",
		group: "arms",
		capsule: [4.5, 6], // 15 long overall (it just encloses the mesh - knuckles, fingertips)
		sphereGeometry: 4.5,
		position: [i ? -1.2 : 1.2, -6.6, 0.1]
	}))
};

// every ammoized body's colliders (see Body._ammoize()) - garments needn't list these
zero.base.clothes.defaultColliders = ["torso", "pelvis", "thighs", "shins", "calves", "head", "shoulders", "upperarms", "forearms", "hands"];

// pants: a seat - a short tube pinned to the waistband, like the skirt's top - over two leg
// tubes, each pinned to a ring on its hip bone, so it swings with the thigh. bullet can't join
// soft bodies, so the legs are separate cloths, each minding only its own leg's colliders (the
// thighs' overlap, leaving no room for cloth between them) - the seat's hem covers the legs'
// tops. long legs are also pinned at the knee (see ammo.pin()), so the leg follows the thigh -
// hanging from the hip alone, a raised thigh (walking, sitting) went right through it.
// opts: legHeight (from the ring, ~4 below the hip joint: 16 is mid-thigh, 48 the ankle),
// legFlare (see ammo._.tube), calfRow (a row pinned to the shin - for a snug calf, which the
// shin pushed through when the knee bent), seatHeight, seatFlare, and skirt ({ height, flare }: an outer
// skirt over it all - a skort). (not collideCloth: cloth that starts out overlapping other
// cloth - as these do - gets flung apart on the first step)
zero.base.clothes.pants = function(opts) {
	const invisible = { transparent: true, opacity: 0 },
		legHeight = Math.round(opts.legHeight / 4) * 4, // whole rows (height / segLen must be whole)
		kneeRow = opts.kneeRow || 6, // ~24 below the ring - the knee is ~22.3 below it
		cloth = (name, o) => Object.assign({ thing: "Cloth", name: name, tube: true, segLen: 4,
			margin: 0.7, pinned: true, anchorPoints: "full" }, o),
		parts = [{
			name: "waistband",
			torusGeometry: [11.46, 0.8, 8, 32], // the seat's radius: segLen * (numSegsZ + 1) / 2pi
			rotation: [P2, 0, 0]
		// the seat: short and flared, so raised thighs (sitting) come up under its front - at 13.5
		// tall and 1.4, they pushed through it. its hem drapes in to ~15, just over the legs' tops
		}, cloth("seat", { width: 67.5, segLen: 4.5, height: opts.seatHeight || 9, flare: opts.seatFlare || 1.7 })];
	["left", "right"].forEach((side, i) => {
		parts.push({ // the leg's frame: on the thigh's axis (see colliders.thighs), just below the joint
			name: side[0] + "hip",
			bone: side + "_leg_hip",
			boxGeometry: [2, 2, 2],
			position: [i ? 1 : -1, -4, -1.5],
			material: invisible
		});
		legHeight > kneeRow * 4 && parts.push({ // the knee pin's frame: on the THIGH bone, at the knee -
			// so hip to knee is a sleeve that moves with the thigh. (on the knee bone, it turned
			// with the shin: sitting twisted the leg across the raised thigh)
			name: side[0] + "knee",
			bone: side + "_leg_hip",
			boxGeometry: [2, 2, 2],
			position: [i ? 1 : -1, -4 - kneeRow * 4, -1.5],
			material: invisible
		});
		opts.calfRow && parts.push({ // a snug calf's pin frame: on the shin bone, so it follows the shin
			name: side[0] + "calf",
			bone: side + "_leg_knee",
			boxGeometry: [2, 2, 2],
			position: [0, 22.3 - 4 * opts.calfRow, 0], // the knee's ~22.3 below the leg's ring
			material: invisible
		});
		parts.push(cloth(side[0] + "leg", { // radius ~9.5: clear of the thigh collider (6.5) + margin
			frame: side[0] + "hip",
			// the thighs' colliders overlap (no room for cloth between them), and the pelvis's
			// dips between the legs, under the seat - so each leg only minds its own leg's
			ignore: [i ? "left" : "right", "pelvis"],
			extraPins: legHeight > kneeRow * 4 ? [{ row: kneeRow, frame: side[0] + "knee" }].concat(opts.calfRow
				? [{ row: opts.calfRow, frame: side[0] + "calf" }] : []) : undefined,
			width: 56,
			height: legHeight,
			flare: opts.legFlare
		}));
	});
	opts.skirt && parts.push(cloth("skirt", Object.assign({ width: 67.5, segLen: 4.5 }, opts.skirt)));
	return {
		boxGeometry: [2, 2, 2], // the (invisible) anchor frame, inside the waistband (as the skirt's)
		position: [0, 6, -4.5],
		material: invisible,
		onlyTex: parts.filter(p => p.thing == "Cloth").map(p => p.name),
		parts: parts
	};
};

Object.assign(zero.base.clothes.pelvis, {
	shorts: zero.base.clothes.pants({ legHeight: 16 }),
	skort: zero.base.clothes.pants({ legHeight: 12, skirt: { height: 22.5, flare: 1.8 } }),
	jenkos: zero.base.clothes.pants({ legHeight: 48, legFlare: [1, 1.6, 2, 2.2, 2.4] }), // very wide legs
	// fitted (but clear of the thigh collider, which reaches ~4 below the knee) to just below the
	// knee, snug at the calf, then flared. (at 0.72 by the knee, the swinging thigh poked through)
	// (calfRow: the snug calf follows the shin - see pants())
	bellbottoms: zero.base.clothes.pants({ legHeight: 48, calfRow: 10, legFlare: [1, 1, 0.97, 0.93, 0.9, 0.78, 0.8, 1.3, 1.9] })
});

// a sleeveless top sewn from two panels (see ammo.panelMesh()), front and back, joined down the
// sides (below the armholes) and over the shoulders, the shoulder seams pinned to the clavicles
// (so it hangs from them, like on a hanger), and pinned all around at armpit height. laid out ribs-local, around the default body's
// colliders (see colliders): the body is a band around the torso, from armpit height down to the
// hips (flaring over the pelvis collider); above it, each panel rises a little in the middle (the
// neckline) and, on each side, in a strap that goes up the chest (or back) and arcs over the
// shoulder collider to the seam on top. it ignores the head collider: its roomy dome reaches down
// past the neck, leaving no room for a strap between it and the shoulders' inside x ~9 - the
// straps' tops are pinned to the clavicles anyway (and stay below the chin). the arms hang right
// against the torso (no room there either), so it ignores them, like the robodress.
// opts: cols (per panel, even), radius (the band's, at armpit height), flare (see ammo._.tube), hem
// (rows below the armpits), step (row height), hemStep (the rows' below the armpits - default
// step), strap ([outer, inner] columns, counted from the
// side seam - default [cols / 8, cols / 4]), strapX ([inner, outer] x of the strap over the
// shoulder), strapRoom (its clearance over the shoulder collider, beyond its margin), neck
// ([front, back] rows above the armpits - each a number (flat), or a profile: from the middle
// column out to the strap, eg [1, 1, 2, 4] scoops), belt (a row below the armpits pinned all
// around to the pelvis bone - eg at the waist), sleeves ({ top, rows, profile } - see sleeve()),
// margin, ignore (collider groups)
// opts.relDamping (see ammo.settle()) on all of a garment's cloths, if given - more: the cloth
// follows its frame's motion more closely (trails less on a sudden start, swings less)
zero.base.clothes.damped = function(garment, relDamping) {
	relDamping && garment.parts.forEach(p => p.thing == "Cloth" && (p.relDamping = relDamping));
	return garment;
};

zero.base.clothes.top = function(opts) {
	opts = Object.assign({ cols: 8, radius: 10.8, flare: [1, 1, 1, 1.05, 1.15, 1.25], hem: 8, step: 4,
		neck: [1, 1], strapX: [8, 10.6], strapRoom: 0.2, margin: 0.5, ignore: ["arms", "head"] }, opts);
	opts.hemStep = opts.hemStep || opts.step;
	const N = opts.cols, R = opts.radius, Y = 11.5, // armpit height
		so = opts.strap ? opts.strap[0] : N / 8, si = opts.strap ? opts.strap[1] : N / 4, // strap columns
		cm = opts.margin * 3, // the cloth's collision margin (see ammo.softBody())
		sh = { z: -0.4, r: 5 + cm + opts.strapRoom }, // the shoulders' colliders (center z, radius) - the straps' arc
		shY = x => { // the shoulder collider's axis height at x (sloping down and out, then its end)
			const s = Math.max(-4, Math.min(4, (7 - Math.abs(x)) / 0.932));
			return 17.35 + 0.362 * s;
		},
		fl = Array.isArray(opts.flare) ? opts.flare : [1, opts.flare],
		flareAt = t => {
			const x = t * (fl.length - 1), j = Math.min(Math.floor(x), fl.length - 2);
			return fl[j] + (fl[j + 1] - fl[j]) * (x - j);
		},
		poly = (pts, d) => { // the point d along polyline pts
			for (let i = 1; i < pts.length; i++) {
				const a = pts[i - 1], b = pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
				if (d <= l || i == pts.length - 1)
					return a.map((v, k) => v + (b[k] - v) * Math.min(1, d / l));
				d -= l;
			}
		},
		// a column's way up from A (at armpit height): to the chest (back) in front of (behind) the
		// shoulder collider at x, then arcing over it to the top
		path = (A, x, zf) => {
			const y = shY(x), pts = [A];
			for (let i = 0; i <= 8; i++) {
				const phi = Math.PI / 2 * i / 8;
				pts.push([x, y + sh.r * Math.sin(phi), sh.z + zf * sh.r * Math.cos(phi)]);
			}
			let L = 0;
			for (let i = 1; i < pts.length; i++)
				L += Math.hypot(...pts[i].map((v, k) => v - pts[i - 1][k]));
			return { pts: pts, L: L };
		},
		panel = (name, back) => {
			// columns: around the front (back: around the back), from one side seam to the other
			const th = c => (back ? Math.PI / 2 : -Math.PI / 2) + Math.PI * c / N,
				fromSide = c => Math.min(c, N - c), side = c => Math.sign(Math.sin(th(c))),
				isStrap = c => fromSide(c) >= so && fromSide(c) <= si,
				neck = opts.neck[back ? 1 : 0], zf = back ? -1 : 1,
				paths = [], heights = [];
			for (let c = 0; c <= N; c++) {
				const a = th(c), A = [R * Math.sin(a), Y, R * Math.cos(a)];
				if (isStrap(c)) { // up the chest (back), then over the shoulder
					const f = si == so ? 0 : (fromSide(c) - so) / (si - so),
						p = path(A, side(c) * (opts.strapX[1] + (opts.strapX[0] - opts.strapX[1]) * f), zf);
					paths.push(p);
					heights.push(Math.max(1, Math.round(p.L / opts.step)));
				} else if (fromSide(c) > si) { // the neckline: up toward the chest end of the shoulder
					const d = Math.abs(c - N / 2);
					paths.push(Object.assign(path(A, A[0], zf), { neck: true }));
					heights.push(Array.isArray(neck) ? neck[Math.min(Math.round(d), neck.length - 1)] : neck);
				} else { // the armholes (down to the side seams)
					paths.push(null);
					heights.push(0);
				}
			}
			// the straps' height (rows) - the same on all of them, so the seam meets
			const U = Math.max(...heights.filter((h, c) => isStrap(c)));
			heights.forEach((h, c) => isStrap(c) && (heights[c] = U));
			const rows = U + opts.hem, at = [], cut = [];
			for (let r = 0; r <= rows; r++)
				for (let c = 0; c <= N; c++) {
					if (r < U) { // above the armpits: j steps up this column's path (if it goes that high)
						const j = U - r, p = paths[c];
						if (!p || j > heights[c])
							at.push(0, 0, 0);
						else // (straps: evenly to the top; the neckline: a row height per row)
							at.push(...poly(p.pts, j * (p.neck ? opts.step : p.L / U)));
					} else { // the band
						const t = (r - U) / opts.hem, a = th(c), rr = R * flareAt(t);
						at.push(rr * Math.sin(a), Y - opts.hemStep * (r - U), rr * Math.cos(a));
					}
				}
			for (let r = 0; r < U; r++) // cells above the armpits, where both their columns reach
				for (let c = 0; c < N; c++)
					if (heights[c] < U - r || heights[c + 1] < U - r)
						cut.push([c, r, c + 1, r + 1]);
			return { name: name, cols: N, rows: rows, at: at, cut: cut, U: U, heights: heights }; // (each: the whole texture)
		},
		front = panel("front"), back = panel("back", true), U = front.U, rows = front.rows,
		fr = opts.frills && { // ruffles: around the neckline (see neckFrill()) and past the cuffs (see sleeve())
			neck: opts.frills.neck !== false && Object.assign({ width: 4, rows: 2, droop: 0.7, wave: 0.8, lift: 0.5 }, opts.frills.neck),
			cuff: opts.frills.cuff !== false && Object.assign({ length: 4, rows: 2, flare: 3, wave: 0.8 }, opts.frills.cuff)
		},
		pt = (p, c, r) => p.at.slice((r * (N + 1) + c) * 3, (r * (N + 1) + c) * 3 + 3),
		run = (c0, c1) => [...Array(c1 - c0 + 1).keys()].map(k => [c0 + k, 0]),
		sl = opts.sleeves && Object.assign({ top: 6, rows: 6, elbow: true, blouse: 3, ignore: ["torso", "pelvis", "head"],
			margin: 1.6, profile: [[0, 9.7, 10.7, 10.2], [17, 9.7, 11.7, 10.7], [26, 9.2, 12.7, 11.2],
				[29, 9.2, 11.7, 10.2], [31, 5, 5, 5]] }, opts.sleeves),
		// a sleeve (side: 1 left, -1 right): its own cloth, so it can mind the arm's colliders and
		// ignore the body's (sl.ignore) - the top's are the other way around (the arm hangs against
		// the body: no room for cloth between them). bullet can't sew two soft bodies together, so
		// it starts at the armhole - the loop from the side seam at armpit height along that row to
		// the strap's outer column, up it, over the shoulder seam, and back down the other panel -
		// with both edges pinned there, the same (see pins). it runs down the arm (as it hangs - the default body's: ribs-
		// local, see colliders) from there to the wrist: its columns go around it (the underarm is
		// column 0, and the last), its rows down it - the first sl.top from the armhole to the
		// elbow (the inner ones short, the outer ones over the shoulder long), then sl.rows to the
		// wrist. sl.profile: its cross section down the arm - [s (distance from the shoulder joint
		// - the elbow's ~17.2, the wrist ~31), inner, outer, front/back] - from the arm's axis: clear
		// of its colliders (+ the margin, x3 - sl.margin's 1.6: 4.8): the upper arm's 4.5, the
		// forearm's 3.9. (a wide margin, so a fast-moving arm - a spin, at a low frame rate - gets
		// through less: from the default 0.7 (and 2.7 less all around), 1.6 cut the faces inside the
		// arm (beyond the underarm's - see below) by about a third, and those at rest by a third.) pinned at
		// the cuff (on the forearm) and, if sl.elbow, all around the elbow row (on the upper arm): at
		// 30fps it hardly matters, but at 10fps (a busy frame) it halved the arms poking through on a spin-walk
		sleeve = side => {
			const p0 = side > 0 ? front : back, p1 = side > 0 ? back : front, // (so the faces face out)
				spt = (p, c, r) => src.push([p.name, c, r]) && pt(p, c, r),
				loop = [], src = [], v = (a, b, k) => a.map((x, i) => x + b[i] * k),
				dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
				unit = a => v([0, 0, 0], a, 1 / Math.sqrt(dot(a, a))),
				cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
				sh = [9.1 * side, 19.6, -1.6], el = [13.4 * side, 3, -1.7], wr = [18.4 * side, -9.7, 0.4], // joints
				d1 = unit(v(el, sh, -1)), d2 = unit(v(wr, el, -1)), sE = Math.hypot(...v(el, sh, -1)),
				sW = sE + Math.hypot(...v(wr, el, -1)),
				prof = s => { // [inner, outer, front/back] at s
					const P = sl.profile;
					let i = 1;
					while (i < P.length - 1 && P[i][0] < s) i++;
					const t = Math.max(0, Math.min(1, (s - P[i - 1][0]) / (P[i][0] - P[i - 1][0])));
					return [1, 2, 3].map(j => P[i - 1][j] + (P[i][j] - P[i - 1][j]) * t);
				},
				ring = (phi, s, ps, grow) => { // the point at angle phi (0: outward, + side: front) around the arm at s (its profile's at ps, + grow)
					const t = Math.max(0, Math.min(1, (s - sE + 3) / 6)), d = unit(v(d1, v(d2, d1, -1), t)),
						x = [side, 0, 0], o = unit(v(x, d, -dot(x, d))), f = v([0, 0, 0], cross(d, o), side),
						a = s < sE ? v(sh, d1, s) : v(el, d2, s - sE), pr = prof(ps == undefined ? s : ps).map(x => x + (grow || 0)), c = Math.cos(phi);
					return v(v(a, o, c * (c > 0 ? pr[1] : pr[0])), f, Math.sin(phi) * pr[2]);
				};
			for (let c = N; c >= N - so; c--) loop.push(spt(p0, c, U));
			for (let r = U - 1; r >= 0; r--) loop.push(spt(p0, N - so, r));
			for (let r = 1; r <= U; r++) loop.push(spt(p1, so, r));
			for (let c = so - 1; c >= 0; c--) loop.push(spt(p1, c, U));
			const M = loop.length - 1, H = M / 2, len = [0], at = [];
			for (let k = 1; k <= M; k++)
				len.push(len[k - 1] + Math.hypot(...v(loop[k], loop[k - 1], -1)));
			const phis = loop.map((q, k) => k <= H ? side * Math.PI * (1 - len[k] / len[H])
					: -side * Math.PI * (len[k] - len[H]) / (len[M] - len[H])),
				s0 = loop.map(q => dot(v(q, sh, -1), d1)),
				res = loop.map((q, k) => v(q, ring(phis[k], s0[k]), -1)); // the armhole, off the ring
			for (let r = 0; r <= sl.top + sl.rows; r++)
				for (let k = 0; k <= M; k++) {
					const t = Math.min(1, r / sl.top), u = (r - sl.top) / sl.rows, last = r == sl.top + sl.rows,
						s = r <= sl.top ? s0[k] + (sE - s0[k]) * t : sE + (sW - sE) * u;
					// (below the elbow, but for the cuff: stretched out by sl.blouse - slack, hanging over the cuff)
					at.push(...v(ring(phis[k], r > sl.top && !last ? s + sl.blouse * u * sl.rows / (sl.rows - 1) : s, s), res[k], (1 - t) * (1 - t)));
				}
			const cf = fr && fr.cuff;
			for (let j = 1; cf && j <= cf.rows; j++) // the cuff's frill: down over the hand, flaring, fluted
				for (let k = 0; k <= M; k++)
					at.push(...ring(phis[k], sW + cf.length * j / cf.rows, sW, (cf.flare + (k % 2 ? cf.wave : -cf.wave)) * j / cf.rows));
			return { name: (side > 0 ? "l" : "r") + "sleeve", cols: M, rows: sl.top + sl.rows + (cf ? cf.rows : 0), at: at, src: src };
		},
		// the armhole's pins: the strap's half nearer the shoulder seam to the clavicle, the rest
		// (armpit height) to the frame. (q: [panel, c, r], s: the side's letter)
		armPin = (q, s) => q[2] < U / 2 ? s + "pin" : undefined,
		sleeves = sl ? [sleeve(1), sleeve(-1)] : [],
		// a point on the neckline's pins' frame: the straps' upper halves to the clavicles, the rest to
		// the frame (see armPin()) - front columns run right to left, back ones left to right
		neckPin = (p, c, r) => (c == si || c == N - si) && r < U / 2
			? ((c == si) == (p == front) ? "r" : "l") + "pin" : undefined,
		// a panel's neckline: [c, r]s, from its strap's inner column at the right shoulder seam (front:
		// right, back: left), down it, along the top of the neckline's columns, up the other strap
		neckline = p => {
			const h = p.heights, out = [[si, 0]];
			let r = 0;
			for (let c = si; c < N - si; c++) {
				const R = U - Math.min(h[c], h[c + 1]); // the top of the cells between c and c + 1
				while (r != R)
					out.push([c, r += Math.sign(R - r)]);
				out.push([c + 1, r]);
			}
			while (r > 0)
				out.push([N - si, --r]);
			return out;
		},
		// the neck's frill: its own cloth (so it can ride a little farther out than the top - its
		// margin + nf.lift - and not sink into it: cloths don't collide), around the neckline - the
		// front's, then the back's - which it's pinned along, as is the top's (see neckPin())
		neckFrill = nf => {
			const pts = neckline(front).map(q => [front, ...q]).concat(neckline(back).slice(1).map(q => [back, ...q])),
				P = pts.map(q => pt(...q)), M = pts.length - 1, at = [],
				unit = a => a.map(x => x / Math.hypot(...a));
			for (let j = 0; j <= nf.rows; j++)
				for (let k = 0; k <= M; k++) {
					const q = P[k], tn = unit(P[Math.min(M, k + 1)].map((x, i) => x - P[Math.max(0, k - 1)][i])),
						out = unit([q[0], 0, q[2] + 1]), // (out from the neck)
						d = unit([out[0] * Math.cos(nf.droop), -Math.sin(nf.droop), out[2] * Math.cos(nf.droop)]),
						n = unit([tn[1] * d[2] - tn[2] * d[1], tn[2] * d[0] - tn[0] * d[2], tn[0] * d[1] - tn[1] * d[0]]),
						w = (k % 2 ? 1 : -1) * nf.wave * j / nf.rows, l = nf.width * j / nf.rows;
					at.push(...q.map((x, i) => x + d[i] * l + n[i] * w));
				}
			return { panel: { name: "frill", cols: M, rows: nf.rows, at: at }, pts: pts };
		},
		nf = fr && fr.neck && neckFrill(fr.neck),
		// the top's neckline pins (the strap tops, and the armpit row: already)
		neckPins = nf ? nf.pts.filter(q => q[2] > 0 && q[2] < U) : [],
		byFrame = (list, f) => { // [{ panel, nodes, frame }]s, grouping list's [panel name, [c, r], frame]s
			const g = {};
			list.forEach(q => {
				const key = q[0] + "|" + q[2];
				(g[key] = g[key] || { panel: q[0], nodes: [], frame: q[2] }).nodes.push(q[1]);
			});
			return Object.values(g);
		};
	delete front.U;
	delete back.U;
	delete front.heights;
	delete back.heights;
	const sleeveCloths = sleeves.map(p => {
		const src = p.src, s = p.name[0], pins = {};
		delete p.src;
		src.forEach((q, k) => {
			const f = armPin(q, s);
			(pins[f] = pins[f] || []).push([k, 0]);
		});
		return {
			thing: "Cloth",
			name: p.name,
			panels: [p],
			seams: [[[p.name, [0, 0], [0, p.rows]], [p.name, [p.cols, 0], [p.cols, p.rows]]]], // up the underarm
			pins: Object.keys(pins).map(f => ({ panel: p.name, nodes: pins[f], frame: f == "undefined" ? undefined : f }))
				.concat(sl.elbow ? [{ panel: p.name, nodes: [...Array(p.cols).keys()].map(c => [c, sl.top]), frame: s + "elbow" }] : [])
				.concat([{ panel: p.name, nodes: [...Array(p.cols).keys()].map(c => [c, sl.top + sl.rows]), frame: s + "cuff" }]),
			margin: sl.margin || opts.margin,
			ignore: sl.ignore,
			pinned: true
		};
	});
	return zero.base.clothes.damped({
		boxGeometry: [2, 2, 2], // the (invisible) frame, at the ribs bone (the panels are laid out around it)
		material: { transparent: true, opacity: 0 },
		onlyTex: ["top"].concat(sleeves.map(p => p.name), nf ? ["frill"] : []),
		parts: ["left", "right"].map(side => ({ // the shoulder seams' pins' frames
			name: side[0] + "pin",
			bone: side + "_arm_clavicle",
			boxGeometry: [1, 1, 1],
			material: { transparent: true, opacity: 0 }
		})).concat(opts.belt ? [{ // the belt's pins' frame
			name: "belt",
			bone: "pelvis",
			boxGeometry: [1, 1, 1],
			material: { transparent: true, opacity: 0 }
		}] : []).concat(sl ? [].concat(...["left", "right"].map((side, i) => [{ // the sleeves' pins' frames
			name: side[0] + "elbow", // on the upper arm, at the elbow
			bone: side + "_arm_shoulder",
			boxGeometry: [1, 1, 1],
			position: [i ? -4.3 : 4.3, -16.6, -0.1],
			material: { transparent: true, opacity: 0 }
		}, {
			name: side[0] + "cuff", // on the forearm, at the wrist
			bone: side + "_arm_elbow",
			boxGeometry: [1, 1, 1],
			position: [i ? -5 : 5, -12.7, 2.1],
			material: { transparent: true, opacity: 0 }
		}])) : []).concat([{
			thing: "Cloth",
			name: "top",
			panels: [front, back],
			seams: [ // front columns run -x (right) to +x (left); back ones +x to -x
				[["front", [N, U], [N, rows]], ["back", [0, U], [0, rows]]], // left side
				[["front", [0, U], [0, rows]], ["back", [N, U], [N, rows]]], // right side
				[["front", [N - si, 0], [N - so, 0]], ["back", [si, 0], [so, 0]]], // left shoulder
				[["front", [so, 0], [si, 0]], ["back", [N - so, 0], [N - si, 0]]] // right shoulder
			],
			pins: [
				{ panel: "front", nodes: run(N - si, N - so), frame: "lpin" },
				{ panel: "front", nodes: run(so, si), frame: "rpin" },
				// and all around at armpit height, to the frame (on the ribs): hung from the shoulders
				// alone, a sprint left the band behind, and its hem got caught on the wrong side of
				// the pelvis and torso colliders for good (pinning a few points there didn't do it)
				{ panel: "front", nodes: [...Array(N + 1).keys()].map(c => [c, U]) },
				{ panel: "back", nodes: [...Array(N - 1).keys()].map(c => [c + 1, U]) } // (sides: done)
			].concat(opts.belt ? [
				{ panel: "front", nodes: [...Array(N + 1).keys()].map(c => [c, U + opts.belt]), frame: "belt" },
				{ panel: "back", nodes: [...Array(N - 1).keys()].map(c => [c + 1, U + opts.belt]), frame: "belt" }
			] : []).concat(sl ? [].concat(...[["l", N - so, so], ["r", so, N - so]].map(([s, fc, bc]) => // with sleeves:
				// the armholes' straps, all the way up, where the sleeves are pinned (see sleeve()) - so
				// their edges stay together
				[[s + "pin", 1, Math.ceil(U / 2)], [undefined, Math.ceil(U / 2), U]].map(([f, r0, r1]) => ({
					panel: "front", nodes: [...Array(r1 - r0).keys()].map(r => [fc, r0 + r]), frame: f
				})).concat([[s + "pin", 1, Math.ceil(U / 2)], [undefined, Math.ceil(U / 2), U]].map(([f, r0, r1]) => ({
					panel: "back", nodes: [...Array(r1 - r0).keys()].map(r => [bc, r0 + r]), frame: f
				}))))) : []).concat(byFrame(neckPins.map(q => [q[0].name, [q[1], q[2]], neckPin(...q)]))),
			margin: opts.margin,
			ignore: opts.ignore,
			pinned: true
		}]).concat(sleeveCloths, nf ? [{
			thing: "Cloth",
			name: "frill",
			panels: [nf.panel],
			seams: [[["frill", [0, 0], [0, nf.panel.rows]], ["frill", [nf.panel.cols, 0], [nf.panel.cols, nf.panel.rows]]]], // (closing it)
			pins: byFrame(nf.pts.slice(0, -1).map((q, k) => ["frill", [k, 0], neckPin(...q)])), // (the last: the first)
			margin: opts.margin + fr.neck.lift,
			ignore: opts.ignore,
			pinned: true
		}] : [])
	}, opts.relDamping);
};

Object.assign(zero.base.clothes.ribs, {
	jumper: zero.base.clothes.top({}),
	// finer (16 columns, 3 tall), for wider straps (2 cells) and a scooped neckline
	jersey: zero.base.clothes.top({ cols: 16, step: 3, hem: 11, strapX: [7.5, 12], neck: [[1, 1, 2, 4], [2, 2, 3, 4]] }),
	// long (to mid-thigh) and A-line, like a skirt below the hips - room for the legs to swing (and
	// sit) under it, with margin 0.7 (as the skirt's: at 0.5, sitting pushed ~50 faces into the
	// thighs) - plus wide straps (3 cells: shoulders, more than straps) and a higher, rounder neck
	pinafore: zero.base.clothes.top({ cols: 16, step: 3, hemStep: 4, hem: 12, strap: [2, 5], strapX: [7.5, 12.5],
		neck: [[2, 3, 4], [3, 3, 4]], flare: [1, 1, 1, 1.08, 1.25, 1.38, 1.52, 1.64, 1.75], margin: 0.7 }),
	// the pinafore's top, shorter (to just below the hips: 36 below the armpits) and straighter -
	// just enough flare to clear the pelvis collider (1.35 at the hem, ~14.6)
	tunic: zero.base.clothes.top({ cols: 16, step: 3, hemStep: 4, hem: 9, strap: [2, 5], strapX: [7.5, 12.5],
		neck: [[2, 3, 4], [3, 3, 4]], flare: [1, 1, 1, 1.08, 1.22, 1.3, 1.35], margin: 0.7 }),
	// the tunic with full (bishop) sleeves, gathered at the wrist, and a deep v-neck
	pirate: zero.base.clothes.top({ cols: 16, step: 3, hemStep: 4, hem: 9, strap: [2, 5], strapX: [7.5, 12.5],
		neck: [[1, 2, 4], [3, 3, 4]], flare: [1, 1, 1, 1.08, 1.22, 1.3, 1.35], margin: 0.7, sleeves: {} }),
	// the pirate, with frills around the neckline and the wrists
	poet: zero.base.clothes.top({ cols: 16, step: 3, hemStep: 4, hem: 9, strap: [2, 5], strapX: [7.5, 12.5],
		neck: [[1, 2, 4], [3, 3, 4]], flare: [1, 1, 1, 1.08, 1.22, 1.3, 1.35], margin: 0.7, sleeves: {}, frills: {} }),
	// to mid-calf (60 below the armpits), with a high round neck and long full sleeves. very full
	// below the hips (3.6 at the hem, ~39) and margin 1, so a stride (and sitting) mostly lifts it:
	// to the ankles, or at 2.5 by the hem, or at margin 0.7, the legs got caught in it (walking:
	// 100+ faces in the thighs)
	nightgown: zero.base.clothes.top({ cols: 16, step: 3, hemStep: 5, hem: 12, strap: [2, 5], strapX: [7.5, 12.5],
		neck: [[3, 3, 4], [3, 3, 4]], flare: [1, 1, 1.1, 1.3, 1.6, 1.95, 2.3, 2.65, 3, 3.3, 3.6], margin: 1, sleeves: {} })
});

// a soft hat (see ammo.panelMesh()): a dome, from a band around the head (pinned all around) up
// over the skull, then a tail - a tube, tapering to a point (the last row, sewn into one node), and
// bending back (and to the side) as it goes. one panel, around and up: its columns go around
// (sewn up at the back), its rows up from the band. head-local (the default head: head.js - the
// skull ~12.4 wide, top ~15.4 above the head bone, back of the head ~4.5 behind it, face ~10 in
// front). the wearer's head collider is roomy (see colliders.head - a hat on it would float
// ~3 off the head), so a hat ignores it, minding its own snug one instead: the skull, a capsule
// lying front to back, ~0.5 off the head - and the torso, shoulders, arms (a tail can drape down
// the back). opts: cols, band ([front, back] heights - it slopes down between them, around the
// sides), skull ([radius, length, position]), room (beyond the margin), tip (the dome's top,
// tipped back - radians), crown (the dome's rows end this far from its top - radians - where
// the tail starts), domeRows, tail (length), tailRows, taper (the tail's radius: (1 - u)^taper),
// bend (radians, the tail's turn over its length), lean (the bend's plane, turned to the side -
// radians, + to the left), pinRows (from the band up - default the whole dome: loose, the tail's
// weight dragged it into the skull, through the head between its nodes), margin, ignore
zero.base.clothes.cap = function(opts) {
	opts = Object.assign({ cols: 16, band: [11, 4], skull: [6.6, 3, [0, 8.5, 2.8]], room: 0.3, tip: -0.3,
		crown: 0.6, domeRows: 4, tail: 26, tailRows: 7, taper: 0.8, bend: 2.4, lean: 0.5, margin: 0.5,
		ignore: ["head"] }, opts);
	opts.pinRows = opts.pinRows || opts.domeRows + 1;
	const V3 = (x, y, z) => new THREE.Vector3(x, y, z), M = opts.cols, sk = opts.skull, lean = -opts.lean,
		d = opts.margin * 3 + opts.room, C = V3(...sk[2]), rad = V3(sk[0] + d, sk[0] + d, sk[0] + sk[1] / 2 + d),
		pd = V3(0, Math.cos(opts.tip), Math.sin(opts.tip)), e1 = V3(0, -Math.sin(opts.tip), Math.cos(opts.tip)),
		e2 = pd.clone().cross(e1), // (+x: the wearer's left)
		// the dome: phi from its top, theta around it (0: the front; decreasing toward +x, so the
		// faces face out - see ammo.panelMesh() - as the rows run up)
		dir = (theta, phi) => pd.clone().multiplyScalar(Math.cos(phi)).add(e1.clone().multiplyScalar(Math.cos(theta) * Math.sin(phi)))
			.add(e2.clone().multiplyScalar(Math.sin(theta) * Math.sin(phi))),
		dome = (theta, phi) => dir(theta, phi).multiply(rad).add(C),
		bandPhi = theta => { // where the dome's column at theta meets the band's height
			const y = (opts.band[0] + opts.band[1]) / 2 + (opts.band[0] - opts.band[1]) / 2 * Math.cos(theta);
			let lo = 0, hi = Math.PI;
			for (let i = 0; i < 30; i++) {
				const mid = (lo + hi) / 2;
				dome(theta, mid).y > y ? lo = mid : hi = mid;
			}
			return lo;
		},
		axis = e2.clone().negate().applyAxisAngle(pd, lean), // (rotating pd about it: back, and to the side)
		R = opts.domeRows + opts.tailRows, at = [],
		thetas = [...Array(M + 1).keys()].map(k => -2 * Math.PI * k / M),
		// the tail's spine, from the crown ring's center, and its rings' radii (x, z: the crown's)
		spine = [C.clone().add(pd.clone().multiply(rad).multiplyScalar(Math.cos(opts.crown)))];
	for (let i = 1; i <= opts.tailRows; i++) {
		const u = (i - 0.5) / opts.tailRows; // (the midpoint's tangent)
		spine.push(spine[i - 1].clone().add(pd.clone().applyAxisAngle(axis, opts.bend * u).multiplyScalar(opts.tail / opts.tailRows)));
	}
	for (let r = 0; r <= R; r++)
		thetas.forEach(theta => {
			let q;
			if (r <= opts.domeRows) {
				const pb = bandPhi(theta);
				q = dome(theta, pb + (opts.crown - pb) * r / opts.domeRows);
			} else {
				const i = r - opts.domeRows, u = i / opts.tailRows, rot = opts.bend * u,
					k = Math.pow(1 - u, opts.taper) * Math.sin(opts.crown);
				q = spine[i].clone().add(e1.clone().applyAxisAngle(axis, rot).multiplyScalar(Math.cos(theta) * k * rad.z))
					.add(e2.clone().applyAxisAngle(axis, rot).multiplyScalar(Math.sin(theta) * k * rad.x));
			}
			at.push(q.x, q.y, q.z);
		});
	return zero.base.clothes.damped({
		rigids: ["skull"],
		onlyTex: ["cap"],
		parts: [{
			name: "skull", // (see above)
			capsule: [sk[0], sk[1]],
			sphereGeometry: sk[0],
			rotation: [Math.PI / 2, 0, 0],
			position: sk[2],
			firm: true, // massless (see ammo.kinematic()) - the hat rests its weight on it
			material: { transparent: true, opacity: 0 }
		}, {
			thing: "Cloth",
			name: "cap",
			panels: [{ name: "cap", cols: M, rows: R, at: at }],
			seams: [
				[["cap", [0, 0], [0, R]], ["cap", [M, 0], [M, R]]], // up the back
				[["cap", [0, R], [M - 1, R]], ["cap", [1, R], [M, R]]] // the point: the last row, all one node
			],
			pins: [{ panel: "cap", nodes: [].concat(...[...Array(opts.pinRows).keys()].map(r => // the band (and up)
				[...Array(M).keys()].map(c => [c, r]))) }],
			margin: opts.margin,
			ignore: opts.ignore,
			pinned: true
		}]
	}, opts.relDamping);
};

Object.assign(zero.base.clothes.head, {
	nightcap: zero.base.clothes.cap({})
});

// a count's: the cloak, in black - and a tall collar, standing up behind the head, open in front, lined in red
zero.base.clothes.neck.vampcloak = function() {
	const cloak = zero.base.clothes.neck.cloak, BLACK = { color: 0x141216, shininess: 40, specular: 0x333333 },
		stand = side => ({ // (its outside, black, and inside, the red: one face of each)
			name: "stand" + (side == THREE.BackSide ? "in" : "out"),
			cylinderGeometry: [11.5, 8.3, 7.5, 24, 1, true, 0.85, 2 * Math.PI - 1.7], // (open in front: up from the collar, flaring out)
			position: [0, 3.5, -0.6],
			material: CT.merge({ side: side }, side == THREE.BackSide ? { color: 0x8c0c14, shininess: 60 } : BLACK)
		});
	return Object.assign({}, cloak, {
		parts: [
			Object.assign({}, cloak.parts[0], { material: BLACK }),
			Object.assign({}, cloak.parts[1], { material: CT.merge({ side: THREE.DoubleSide }, BLACK) }),
			stand(THREE.FrontSide),
			stand(THREE.BackSide)
		]
	});
}();

zero.base.clothes.neck.reapercloak = function() { // a reaper's: the cloak (see cloak), all black, threadbare - under a hood
	// (see head.hood)
	const cloak = zero.base.clothes.neck.cloak, BLACK = { color: 0x141215, shininess: 8, specular: 0x111111 };
	return Object.assign({}, cloak, {
		parts: [
			Object.assign({}, cloak.parts[0], { material: BLACK }),
			Object.assign({}, cloak.parts[1], { height: 76, material: CT.merge({ side: THREE.DoubleSide }, BLACK) }) // (to the ankles)
		]
	});
}();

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