zero.core.Appliance.Shower = CT.Class({
	CLASSNAME: "zero.core.Appliance.Shower",
	// a walk-in shower stall - a Sink with a shower style: its lever (on the wall - a valve) runs the rain head, the
	// water films the pan and goes down its drain (slow, clogged, backed up: see Sink, Leaker), hot or cold with its
	// water heater (see Appliance.hotwater() - steams, running hot; "feel the water"). front faces local +z (the open
	// side), back against the wall (-z); the left (+x) end against the other wall (a corner) - glass along the front
	// (but for the way in, at its right end) and the right end. like Sink, position is the BASE (floor level)
	defaultStyle: "shower",
	styles: {
		shower: {
			defaults: {
				length: 130, // (left to right)
				width: 100, // (front to back)
				rimHeight: 6, // (the pan's curb)
				basinDepth: 4,
				wallThickness: 3,
				poolRise: 1.2, // (a film of water)
				fillTime: 3,
				drainTime: 4,
				poolColor: 0x9cc8e0,
				spoutLength: 34, // (the rain head's arm, out of the back wall)
				spoutHeight: 215, // (the arm, off the floor)
				headRadius: 13,
				streamRadius: [10, 13],
				glassHeight: 200,
				entry: 58, // (the way in: the front's gap, at its right end)
				valveHeight: 110,
				basin: { material: { color: 0xe9e6df, shininess: 90, specular: 0x555555 } },
				glass: { material: { color: 0xcfe8ee, emissive: 0x0c1416, transparent: true, opacity: 0.26, shininess: 160, specular: 0xffffff, side: THREE.DoubleSide, alphaTest: 0.01 } }, // (alphaTest: transparent parts default to 0.5 - see Thing - which would drop it)
				chrome: { material: { color: 0xd8d8d8, shininess: 140, specular: 0xffffff } }
			},
			build: function(d, pz, shad, P2) {
				const L = d.length, hl = L / 2, hw = d.width / 2, t = d.wallThickness, top = d.rimHeight,
					bot = top - d.basinDepth, wy = bot + d.basinDepth / 2, back = -hw + 0.6, gh = d.glassHeight,
					box = (name, base, dims, pos, extra) => pz.push(CT.merge(extra, d[base], { name: name, boxGeometry: dims, position: pos }, shad)),
					cyl = (name, base, geo, pos, rot) => pz.push(CT.merge(d[base], { name: name, cylinderGeometry: geo, position: pos, rotation: rot || [0, 0, 0] })),
					fx = hl - 30, gx = -hl + d.entry; // (the front glass: from the left wall to the way in)
				box("basinbottom", "basin", [L, bot, d.width], [0, bot / 2, 0]); // (solid up to the pan's floor)
				box("basinfront", "basin", [L, d.basinDepth, t], [0, wy, hw - t / 2]);
				box("basinback", "basin", [L, d.basinDepth, t], [0, wy, -hw + t / 2]);
				box("basinleft", "basin", [t, d.basinDepth, d.width], [hl - t / 2, wy, 0]);
				box("basinright", "basin", [t, d.basinDepth, d.width], [-hl + t / 2, wy, 0]);
				// the glass: the front (but the way in) and the right end, on the curb - chrome along their tops and edges
				box("glassfront", "glass", [hl - gx, gh, 0.8], [(hl + gx) / 2, top + gh / 2, hw - t / 2]);
				box("glassright", "glass", [0.8, gh, d.width - t], [-hl + t / 2, top + gh / 2, -t / 2]);
				box("railfront", "chrome", [hl - gx, 1, 1.4], [(hl + gx) / 2, top + gh, hw - t / 2]);
				box("railright", "chrome", [1.4, 1, d.width - t], [-hl + t / 2, top + gh, -t / 2]);
				box("edgefront", "chrome", [1.2, gh, 1.4], [gx, top + gh / 2, hw - t / 2]);
				box("edgecorner", "chrome", [1.4, gh, 1.4], [-hl + t / 2, top + gh / 2, hw - t / 2]);
				box("brace", "chrome", [1, 1, d.width / 2], [hl - 1, top + gh, hw / 2], { rotation: [0, 0, 0] }); // (the front glass's stay, to the wall)
				// the rain head: a broad flat disc at the arm's end (the arm itself: Sink's spout - see spoutY), a flange at the wall
				cyl("flange", "chrome", [3.5, 3.5, 1, 16], [0, d.spoutHeight, back + 0.5], [P2, 0, 0]);
				cyl("rainhead", "chrome", [d.headRadius, d.headRadius, 1.4, 32], [0, d.spoutHeight - 2.5, back + d.spoutLength - 0.5]);
				cyl("rainface", "basin", [d.headRadius - 1, d.headRadius - 1, 0.3, 32], [0, d.spoutHeight - 3.3, back + d.spoutLength - 0.5]);
				// the valve's plate (its lever: Sink's - see leverAt), a handheld on a slide bar, a niche shelf with bottles
				cyl("valveplate", "chrome", [6, 6, 0.8, 24], [fx, d.valveHeight, back + 0.4], [P2, 0, 0]);
				cyl("slidebar", "chrome", [0.6, 0.6, 70, 10], [-hl + 18, top + 120, back + 3]);
				box("slidemount", "chrome", [1.2, 1.2, 3], [-hl + 18, top + 155, back + 1.5]);
				box("slidemount2", "chrome", [1.2, 1.2, 3], [-hl + 18, top + 85, back + 1.5]);
				cyl("handheld", "chrome", [2, 1.4, 18, 12], [-hl + 18, top + 140, back + 5], [-0.35, 0, 0]);
				box("niche", "basin", [34, 1.5, 9], [hl - 30, 135, back + 4.5]);
				cyl("bottle0", "basin", [2.2, 2.2, 13, 12], [hl - 40, 142.25, back + 4], null);
				pz[pz.length - 1].material = { color: 0x2d6a6a, shininess: 80 };
				cyl("bottle1", "basin", [1.8, 2, 10, 12], [hl - 33, 140.75, back + 4], null);
				pz[pz.length - 1].material = { color: 0xe8d8b8, shininess: 60 };
				cyl("bottle2", "basin", [1.5, 1.5, 7, 12], [hl - 26, 139.25, back + 4], null);
				pz[pz.length - 1].material = { color: 0x8a4a6a, shininess: 80 };
				return {
					bot: bot, bx: 0, bz: 0, noFaucet: true,
					deckTop: top, deckX: 0, deckZ: back, faucetYaw: 0, spoutY: d.spoutHeight,
					leverAt: [fx, d.valveHeight, back + 0.8], leverRotation: [P2, 0, 0],
					pool: { planeGeometry: [(L - t * 2) * 0.98, (d.width - t * 2) * 0.98] }
				};
			}
		}
	},
	init: function(opts) {
		this.opts = CT.merge(opts, {
			streamOpacity: 0.32, // (rain - not a solid column)
			steaminess: 3 // (a lot more steam than a sink)
		}, this.opts);
		this.onReady(() => { // (the rain: a faint glow of its own, so it reads in a dim bathroom)
			const m = this.stream && this.stream.material;
			if (!m) return;
			m.emissive && m.emissive.setHex(0x2a3a44);
			m.alphaTest = 0.01; // (else 0.5, transparent's default - see Thing: under that, it's not drawn at all)
			m.needsUpdate = true;
		});
	}
}, zero.core.Appliance.Sink);
