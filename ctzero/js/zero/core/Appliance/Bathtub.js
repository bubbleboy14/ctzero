zero.core.Appliance.Bathtub = CT.Class({
	CLASSNAME: "zero.core.Appliance.Bathtub",
	// a Sink with a bathtub style - same faucet, lever, stream, filling/draining pool,
	// Leaker, faucet sound. front faces local +z (the open long side), back against the
	// wall (-z), long along x. like Sink, position is the BASE (floor level).
	// the faucet stands on a wider ledge at the left (-x) end, spout pointing along the tub
	defaultStyle: "bathtub",
	styles: {
		bathtub: {
			defaults: {
				length: 150, // ~1.7m
				width: 70, // front to back, ~80cm
				rimHeight: 50, // ~58cm
				basinDepth: 38,
				wallThickness: 5,
				ledgeLength: 12, // faucet end
				faucetHeight: 10,
				spoutLength: 12,
				poolRise: 22, // a proper bath
				fillTime: 10,
				drainTime: 12,
				poolColor: 0x5d9cc6
			},
			build: function(d, pz, shad, P2) {
				const L = d.length, hl = L / 2, hw = d.width / 2, t = d.wallThickness,
					top = d.rimHeight, bot = top - d.basinDepth, wy = bot + d.basinDepth / 2,
					x0 = -hl + d.ledgeLength, x1 = hl - t, z0 = -hw + t, z1 = hw - t,
					box = (name, dims, pos) => pz.push(CT.merge(d.basin, {
						name: name,
						boxGeometry: dims,
						position: pos
					}, shad));
				box("basinbottom", [L, bot, d.width], [0, bot / 2, 0]); // solid up to the basin floor
				box("basinfront", [L, d.basinDepth, t], [0, wy, hw - t / 2]);
				box("basinback", [L, d.basinDepth, t], [0, wy, -hw + t / 2]);
				box("basinledge", [d.ledgeLength, d.basinDepth, d.width], [-hl + d.ledgeLength / 2, wy, 0]);
				box("basinfoot", [t, d.basinDepth, d.width], [hl - t / 2, wy, 0]);
				return {
					bot: bot, bx: (x0 + x1) / 2, bz: 0,
					deckTop: top, deckX: -hl + d.ledgeLength / 2, deckZ: 0, faucetYaw: P2,
					pool: { planeGeometry: [(x1 - x0) * 0.98, (z1 - z0) * 0.98] }
				};
			}
		}
	}
}, zero.core.Appliance.Sink);
