zero.core.Appliance.Sink = CT.Class({
	CLASSNAME: "zero.core.Appliance.Sink",
	// front faces local +z, back against the wall (-z). like Toilet, position is the
	// BASE (floor level), not the center. plumbing, not powered (see Appliance.powered).
	// opts.style picks the basin + whatever holds it up - set by the variety's template,
	// eg templates.one.appliance.sink.kitchen = { style: "counter", ... }. each style has
	// its own dimension defaults and a build() that pushes its parts and returns where
	// the shared bits go: the faucet, spout, stream, pool, and lever.
	// NOTE: style + style dimensions are resolved in preassemble(), NOT init() defaults -
	// parent init()s run first, so this.opts already has the template's values by the time
	// our init() merges defaults, and CT.merge(opts, defaults, this.opts) would let class
	// defaults beat the template (eg kitchen's style: "counter" losing to "pedestal")
	// the faucet lever is this.controls (a Sink.Lever), so vu.clix's togglable flow
	// (touch controls -> controls.toggle()) turns the water on and off
	powered: false,
	styles: {
		pedestal: { // bathroom - round basin on a column
			defaults: {
				basinRadius: 22, // half the width
				elongation: 0.8, // basin z squash (front-to-back vs width)
				basinZ: 2,
				basinTop: 74, // ~85cm
				basinDepth: 14,
				faucetHeight: 8,
				spoutLength: 10
			},
			build: function(d, pz, shad, P2) {
				const r = d.basinRadius, ez = d.elongation, bz = d.basinZ, top = d.basinTop,
					bot = top - d.basinDepth, br = r * 0.6, back = bz - r * ez, deckZ = back - 2;
				pz.push(CT.merge(d.pedestal, {
					name: "pedestal",
					cylinderGeometry: [r * 0.3, r * 0.45, bot, 24],
					position: [0, bot / 2, bz - 6]
				}, shad));
				pz.push(CT.merge(d.basin, {
					name: "basin",
					cylinderGeometry: [r, br, d.basinDepth, 32, 1, true],
					position: [0, bot + d.basinDepth / 2, bz],
					scale: [1, 1, ez],
					material: { side: THREE.DoubleSide }
				}, shad));
				pz.push(CT.merge(d.basin, {
					name: "basinbottom",
					circleGeometry: br,
					circleSegs: 32,
					position: [0, bot + 0.1, bz],
					rotation: [-P2, 0, 0],
					scale: [1, ez, 1]
				}));
				pz.push(CT.merge(d.rim, {
					name: "rim",
					torusGeometry: [r, 1.5, 8, 48],
					position: [0, top, bz],
					rotation: [P2, 0, 0],
					scale: [1, ez, 1]
				}, shad));
				pz.push(CT.merge(d.deck, { // back ledge the faucet sits on
					name: "deck",
					boxGeometry: [r * 2, 4, 10],
					position: [0, top - 1.5, deckZ - 3]
				}, shad));
				return {
					bot: bot, bz: bz, deckTop: top + 0.5, deckZ: deckZ,
					pool: { circleGeometry: br * 0.8, circleSegs: 24 }
				};
			}
		},
		counter: { // kitchen - rectangular basin set into a sink base cabinet + countertop.
			// it's its own counter section, so drop it into a gap between counter obstacles
			defaults: {
				width: 70,
				depth: 60, // countertop, front to back
				cabinetDepth: 55,
				counterHeight: 85, // countertop surface, ~98cm - matches studio's counters
				topThickness: 5,
				basinWidth: 50,
				basinLength: 36, // front to back
				basinDepth: 20,
				basinZ: 2,
				faucetHeight: 22,
				spoutLength: 14
			},
			build: function(d, pz, shad, P2) {
				const w = d.width, hw = w / 2, back = -d.depth / 2, front = d.depth / 2,
					top = d.counterHeight, th = d.topThickness, bot = top - d.basinDepth,
					bw = d.basinWidth, bl = d.basinLength, bz = d.basinZ,
					z0 = bz - bl / 2, z1 = bz + bl / 2, ty = top - th / 2,
					cz = back + d.cabinetDepth / 2, cfront = back + d.cabinetDepth,
					uh = top - th - bot, uy = bot + uh / 2, // under-top band around the basin
					steel = { color: 0xb8bcc0, shininess: 100, side: THREE.DoubleSide },
					box = (name, base, dims, pos) => pz.push(CT.merge(d[base], {
						name: name,
						boxGeometry: dims,
						position: pos
					}, shad)),
					wall = (name, dims, pos, rot) => pz.push(CT.merge(d.basin, {
						name: name,
						planeGeometry: dims,
						position: pos,
						rotation: rot || [0, 0, 0],
						material: steel
					}));
				// sink base cabinet, below the basin, plus panels boxing in the band between
				// the cabinet top and the countertop (front one is the apron)
				box("cabinet", "cabinet", [w, bot, d.cabinetDepth], [0, bot / 2, cz]);
				box("apron", "cabinet", [w, uh, 2], [0, uy, cfront - 1]);
				box("backpanel", "cabinet", [w, uh, 2], [0, uy, back + 1]);
				box("leftpanel", "cabinet", [2, uh, d.cabinetDepth], [-hw + 1, uy, cz]);
				box("rightpanel", "cabinet", [2, uh, d.cabinetDepth], [hw - 1, uy, cz]);
				// countertop - a frame around the basin opening
				box("topfront", "top", [w, th, front - z1], [0, ty, (front + z1) / 2]);
				box("topback", "top", [w, th, z0 - back], [0, ty, (back + z0) / 2]);
				box("topleft", "top", [hw - bw / 2, th, bl], [-(hw + bw / 2) / 2, ty, bz]);
				box("topright", "top", [hw - bw / 2, th, bl], [(hw + bw / 2) / 2, ty, bz]);
				// basin - open-topped steel box, walls up to the countertop surface
				wall("basinfront", [bw, d.basinDepth], [0, bot + d.basinDepth / 2, z1]);
				wall("basinback", [bw, d.basinDepth], [0, bot + d.basinDepth / 2, z0]);
				wall("basinleft", [bl, d.basinDepth], [-bw / 2, bot + d.basinDepth / 2, bz], [0, P2, 0]);
				wall("basinright", [bl, d.basinDepth], [bw / 2, bot + d.basinDepth / 2, bz], [0, P2, 0]);
				wall("basinbottom", [bw, bl], [0, bot, bz], [-P2, 0, 0]);
				return {
					bot: bot, bz: bz, deckTop: top, deckZ: (back + z0) / 2,
					pool: { planeGeometry: [bw * 0.92, bl * 0.92] }
				};
			}
		}
	},
	toggle: function() {
		const oz = this.opts;
		this._on = !this._on;
		this.stream.material.opacity = this._on ? 0.6 : 0;
		this.pool.material.opacity = this._on ? 0.7 : 0;
		this.pool.slides({
			position: { y: this._poolY + (this._on ? oz.poolRise : 0) }
		}, null, this._on ? 3000 : 1500);
		this.ambience(this._on ? "faucet" : null);
		return this._on;
	},
	preassemble: function() {
		const oz = this.opts, pz = oz.parts, roz = zero.core.current.room.opts,
			shad = { castShadow: roz.shadows, receiveShadow: roz.shadows },
			P2 = Math.PI / 2, style = this.styles[oz.style || "pedestal"],
			d = CT.merge(oz, style.defaults), // style defaults only fill in what's unset
			lay = style.build(d, pz, shad, P2),
			fy = lay.deckTop + d.faucetHeight, tip = lay.deckZ + d.spoutLength,
			chrome = { color: 0xcccccc, shininess: 120 };
		this._poolY = lay.bot + 0.3;
		pz.push({
			name: "drain",
			circleGeometry: 2,
			position: [0, lay.bot + 0.2, lay.bz],
			rotation: [-P2, 0, 0],
			material: { color: 0x333333, shininess: 100 }
		});
		pz.push(CT.merge(lay.pool, { // water pooling in the basin while running (rises, then drains)
			name: "pool",
			position: [0, this._poolY, lay.bz],
			rotation: [-P2, 0, 0],
			material: { color: 0x7fb6d6, transparent: true, opacity: 0, shininess: 100 }
		}));
		pz.push({
			name: "faucet",
			cylinderGeometry: [1.8, 2.4, d.faucetHeight, 16],
			position: [0, lay.deckTop + d.faucetHeight / 2, lay.deckZ],
			material: chrome
		});
		pz.push({
			name: "spout",
			cylinderGeometry: [1.1, 1.1, d.spoutLength, 12],
			position: [0, fy - 1.5, lay.deckZ + d.spoutLength / 2],
			rotation: [P2, 0, 0],
			material: chrome
		});
		pz.push({ // falls from the spout tip to the basin bottom
			name: "stream",
			cylinderGeometry: [0.6, 0.8, fy - 2.5 - lay.bot, 8],
			position: [0, (fy - 2.5 + lay.bot) / 2, tip - 0.5],
			material: { color: 0xbfe0f2, transparent: true, opacity: 0, shininess: 100 }
		});
		pz.push(CT.merge(oz.lever, {
			name: "controls",
			subclass: zero.core.Appliance.Sink.Lever,
			sink: this,
			position: [0, fy, lay.deckZ]
		}));
	},
	init: function(opts) {
		this.opts = CT.merge(opts, {
			ambon: false,
			ambients: ["faucet"],
			audroot: "zero.core.Appliance",
			poolRise: 2
		}, this.opts);
	}
}, zero.core.Appliance.Leaker);

// single-handle faucet lever on top of the faucet body - toggle() lifts it (water on)
// or drops it (water off)
zero.core.Appliance.Sink.Lever = CT.Class({
	CLASSNAME: "zero.core.Appliance.Sink.Lever",
	toggle: function() {
		const on = this.opts.sink.toggle();
		this.adjust("rotation", "x", on ? 0.5 : 0); // arm points back (-z), so +x lifts it
	},
	preassemble: function() {
		this.opts.parts.push({
			name: "cap",
			cylinderGeometry: [2, 2, 1.5, 16],
			position: [0, 0.75, 0],
			material: { color: 0xcccccc, shininess: 120 }
		}, {
			name: "arm",
			boxGeometry: [1.5, 1.2, 7],
			position: [0, 1.5, -3.5],
			material: { color: 0xcccccc, shininess: 120 }
		});
	}
}, zero.core.Thing);
