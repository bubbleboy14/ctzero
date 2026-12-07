// fidgets: little idle motions (see zero.core.Person.fidget()) - every interval (ms, [min, max])
// an idle person (not moving, dancing, gesturing - standing, or sitting: see where) does one,
// once: a few steps, each a pose (body.move() - spring targets, radians, within the joints'
// limits: see zero.base.aspects, joints) held for ms, maybe repeated (repeat: n, or [min, max])
// - with some randomness throughout (jitter: amplitudes +-that fraction; ms: [min, max]).
// - a pose, written for the RIGHT side: side (the doing side's { arm, leg, hand }), other (the
//   opposite side's), spine, body. done on the left, it's mirrored: sides swapped, and the
//   mirror dimensions negated (by part - see mirror): y and z, for limbs and the spine alike
// - a value: a number, or [a, b] - on a repeated step, alternating (the scratching); otherwise
//   picked at random from the range
// - side: "either" (a free hand's - not holding anything - or a leg; or for a spine-only one,
//   just which way), "both" (both arms, mirrored), or "none"
// - where: ["stand", "sit"] - the postures it's done in (leg ones: just standing)
// - weight: how likely it's picked (default 1)
// fidgety: false on a person opts out. person.fidget(name) does one now (eg from the console)
// - how the rig works (ctone's models/one/body.js): every bone's rest rotation is the identity - its
// axes are the body's (x: left-right - its left is +x; y: up; z: forward), not along the limb - and
// three's Euler order (XYZ) applies z, then y, then x, each about the parent's axes. so for a
// hanging right arm: shoulder x swings it forward (negative) or back; z swings it out to the side
// (negative); y spins it about the vertical (a twist only while it hangs straight down - swung
// out, it swings it forward or back instead). a bent elbow (x negative) points the forearm
// forward; elbow y swings it in, across the body (positive). the left's y and z mirror (see mirror)
// - poses are best solved, not guessed: forward kinematics on the stripset's bones (their pos and
// parent - rest rotations identity) put a joint where you want it (eg handOnHip's wrist on the hip).
// the arm poses here were (see ~/stuff/virt/vr/harness/pose/solve.js - its FIDGETS: the targets)
zero.base.fidgets = {
	interval: [10000, 30000],
	// what's negated, done on the left (see the top), by part: limbs - y and z (the rig flips the left
	// side's z limits - see Skeleton.shouldReverse(): a left hip goes out with positive z - and y
	// flips too: see the walk); the spine and body - y and z (a twist, or a lean, the other way)
	mirror: { arm: ["y", "z"], leg: ["y", "z"], hand: ["y", "z"], spine: ["y", "z"] },
	jitter: 0.08, // (the default - small: the arm poses are solved to put a hand on a spot)
	fidgets: {
		scratchHead: {
			side: "either",
			where: ["stand", "sit"],
			steps: [{
				ms: [450, 650],
				pose: {
					// (fingertips on top of the head, the elbow up and out)
					side: { arm: { clavicle: { y: -0.27, z: -0.48 }, shoulder: { x: -1.8, y: 0.13, z: -0.65 }, elbow: { x: -1.89, y: -0.14 }, wrist: { x: 0.27, z: 0.97 } } },
					spine: { head: { z: 0.15, x: 0.1 } }
				}
			}, {
				repeat: [4, 7],
				ms: [110, 170],
				pose: { side: { arm: { elbow: { x: [-1.95, -1.7] }, wrist: { z: [0.97, 0.7] } } } }
			}, { ms: 300, pose: {} }]
		},
		scratchFace: { // (cheek, chin)
			side: "either",
			where: ["stand", "sit"],
			steps: [{
				ms: [400, 600],
				pose: {
					// (fingertips on the cheek, the elbow out, below)
					side: { arm: { clavicle: { y: -0.15 }, shoulder: { x: -0.39, y: 0.5, z: -0.67 }, elbow: { x: -1.96, y: 0.48 }, wrist: { x: -0.99, z: -0.11 } } },
					spine: { head: { z: 0.1 } }
				}
			}, {
				repeat: [3, 6],
				ms: [120, 170],
				pose: { side: { arm: { wrist: { x: [-1, -0.7] } } } }
			}]
		},
		scratchChest: {
			side: "either",
			where: ["stand", "sit"],
			steps: [{
				ms: [400, 550],
				// (fingertips on the chest, the elbow at the side)
				pose: { side: { arm: { clavicle: { y: 0.05, z: 0.2 }, shoulder: { x: 0.43, y: 0.28, z: -0.56 }, elbow: { x: -2, y: 0.33 }, wrist: { x: -1, z: 1 } } } }
			}, {
				repeat: [4, 7],
				ms: [110, 160],
				pose: { side: { arm: { elbow: { x: [-2, -1.75] }, wrist: { z: [1, 0.75] } } } }
			}]
		},
		scratchStomach: {
			side: "either",
			where: ["stand", "sit"],
			steps: [{
				ms: [400, 550],
				// (fingertips on the belly, the elbow at the side)
				pose: { side: { arm: { clavicle: { y: 0.44, z: 0.13 }, shoulder: { x: 0.52, y: 0.45, z: -0.2 }, elbow: { x: -1.91, y: 0.39 }, wrist: { x: 1, z: 0.99 } } } }
			}, {
				repeat: [4, 8],
				ms: [120, 180],
				pose: { side: { arm: { elbow: { x: [-1.91, -1.7] }, wrist: { z: [0.99, 0.6] } } } }
			}]
		},
		scratchButt: {
			side: "either",
			where: ["stand"],
			weight: 0.6,
			steps: [{
				ms: [450, 650],
				pose: {
					// (fingertips on the butt - the arm back, nearly straight)
					side: { arm: { clavicle: { y: -0.35, z: 0.05 }, shoulder: { x: 0.16, y: -0.2 }, elbow: { x: -0.13, y: 0.17 }, wrist: { x: 0.13, z: 0.99 } } },
					spine: { lumbar: { y: 0.15 }, head: { y: 0.2 } }
				}
			}, {
				repeat: [3, 6],
				ms: [120, 180],
				pose: { side: { arm: { wrist: { z: [0.99, 0.6], x: [0.13, -0.2] } } } }
			}]
		},
		holdChin: { // (thinking: a hand on the chin, the other arm across the stomach, under that elbow)
			side: "either",
			where: ["stand", "sit"],
			steps: [{
				ms: [500, 700],
				pose: {
					// (the hand under the chin, its elbow in front of the stomach; the other arm folded under it)
					side: { arm: { clavicle: { y: 0.42, z: -0.04 }, shoulder: { x: -0.23, y: 0.48, z: 0.06 }, elbow: { x: -1.97, y: 0.99 }, wrist: { x: -0.92, z: -0.08 } } },
					other: { arm: { clavicle: { y: -0.5, z: -0.15 }, shoulder: { x: 0.22, y: -0.5, z: 0.14 }, elbow: { x: -1.36, y: -1 }, wrist: { x: 0.21, z: 0.19 } } },
					spine: { head: { x: -0.1, y: 0.1 } }
				}
			}, { ms: [2500, 4500], pose: {} }]
		},
		handOnHip: { // (solved against the skeleton - see the note at the top: the wrist on the hip, just
			// above the hip joint, the elbow out and back, about waist high)
			side: "either",
			where: ["stand"],
			steps: [{
				ms: [500, 700],
				pose: {
					side: { arm: { clavicle: { y: 0.27, z: 0.1 }, shoulder: { x: 0.95, y: 0.48, z: -0.34 }, elbow: { x: -1.12, y: 0.66 }, wrist: { z: 0.56 } } },
					spine: { lumbar: { z: 0.06 } }
				}
			}, { ms: [2000, 4000], pose: {} }]
		},
		handsOnHips: { // (as handOnHip, both sides)
			side: "both",
			where: ["stand"],
			steps: [{
				ms: [500, 700],
				pose: { side: { arm: { clavicle: { y: 0.27, z: 0.1 }, shoulder: { x: 0.95, y: 0.48, z: -0.34 }, elbow: { x: -1.12, y: 0.66 }, wrist: { z: 0.56 } } } }
			}, { ms: [2500, 4500], pose: {} }]
		},
		crossArms: {
			side: "both",
			where: ["stand", "sit"],
			steps: [{
				ms: [600, 800],
				// (the forearms across the chest, the elbows at the sides - as far across as the joints go:
				// the wrists meet in the middle)
				pose: { side: { arm: { clavicle: { y: 0.5, z: -0.26 }, shoulder: { x: -0.21, y: 0.5, z: 0.44 }, elbow: { x: -1.11, y: 1 }, wrist: { x: -0.06, z: -0.22 } } } }
			}, { ms: [3000, 5000], pose: {} }]
		},
		weightShift: { // (a knee bent, leaning the other way)
			side: "either",
			where: ["stand"],
			weight: 1.5,
			steps: [{
				ms: [700, 900],
				pose: {
					side: { leg: { hip: { x: -0.15 }, knee: { x: 0.4 }, ankle: { x: 0.2 } } },
					spine: { pelvis: { z: 0.12 }, lumbar: { z: -0.1 }, head: { z: 0.05 } }
				}
			}, { ms: [2500, 5000], pose: {} }]
		},
		stretch: { // (arms up, back arched - a sway)
			side: "both",
			where: ["stand"],
			steps: [{
				ms: [800, 1000],
				pose: {
					side: { arm: { clavicle: { z: -0.5 }, shoulder: { x: -3, z: -0.11 } } }, // (the wrists ~10 over the head)
					spine: { lumbar: { x: -0.35 }, head: { x: -0.3 } }
				}
			}, {
				repeat: 2,
				ms: [500, 700],
				pose: { spine: { lumbar: { z: [0.15, -0.15] } } }
			}, { ms: 400, pose: { spine: { lumbar: { z: 0 } } } }]
		},
		neckRoll: {
			side: "either", // (which way it goes)
			where: ["stand", "sit"],
			steps: [
				{ ms: [500, 700], pose: { spine: { head: { z: 0.35 }, neck: { z: 0.25 } } } },
				{ ms: [500, 700], pose: { spine: { head: { z: 0, x: 0.3 }, neck: { z: 0, x: 0.2 } } } },
				{ ms: [500, 700], pose: { spine: { head: { z: -0.35, x: 0 }, neck: { z: -0.25, x: 0 } } } },
				{ ms: [400, 600], pose: { spine: { head: { z: 0, x: -0.2 }, neck: { z: 0 } } } }
			]
		},
		lookAround: {
			side: "either", // (which way first)
			where: ["stand", "sit"],
			weight: 1.5,
			steps: [
				{ ms: [900, 1400], pose: { spine: { head: { y: 0.45 }, neck: { y: 0.3 } } } },
				{ ms: [1000, 1500], pose: { spine: { head: { y: -0.45 }, neck: { y: -0.3 } } } }
			]
		},
		footTap: {
			side: "either",
			where: ["stand"],
			steps: [{
				ms: 300,
				pose: { side: { leg: { hip: { x: -0.05 }, ankle: { x: 0.1 } } } }
			}, {
				repeat: [4, 8],
				ms: [150, 220],
				pose: { side: { leg: { ankle: { x: [-0.4, 0.1] }, toe: { x: [0.3, 0] } } } }
			}]
		},
		yawn: { // (a hand to the mouth, head back)
			side: "either",
			where: ["stand", "sit"],
			steps: [{
				ms: [700, 900],
				pose: {
					side: { arm: { clavicle: { y: 0.05, z: -0.23 }, shoulder: { x: -0.62, y: 0.5, z: -0.09 }, elbow: { x: -1.96, y: 0.95 }, wrist: { x: -0.5, z: 0.27 } } },
					spine: { head: { x: -0.35 }, neck: { x: -0.2 } }
				}
			}, { ms: [1500, 2200], pose: {} }]
		}
	}
};
