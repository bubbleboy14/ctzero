zero.core.Appliance.Sink = CT.Class({
	CLASSNAME: "zero.core.Appliance.Sink",
	// front faces local +z, back against the wall (-z). like Toilet, position is the
	// BASE (floor level), not the center. plumbing, not powered (see Appliance.powered).
	// opts.style picks the basin + whatever holds it up - set by the variety's template,
	// eg templates.one.appliance.sink.kitchen = { style: "counter", ... }. styles so far:
	// pedestal (bathroom), counter (kitchen), tub (laundry). each style has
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
				spoutLength: 10,
				poolRise: 2
			},
			build: function(d, pz, shad, P2) {
				const r = d.basinRadius, ez = d.elongation, bz = d.basinZ, top = d.basinTop,
					bot = top - d.basinDepth, br = r * 0.6, back = bz - r * ez, deckZ = back - 2;
				pz.push(CT.merge(d.pedestal, {
					name: "pedestal",
					cylinderGeometry: [r * 0.3, r * 0.45, bot, 24],
					position: [0, bot / 2, bz - 6]
				}, shad));
				// (open-ended: seen from inside too - DoubleSide, over its look's material (eg a stained
				// one): CT.merge() is shallow, and earlier args win - so this goes first, or d.basin's
				// material would replace it outright)
				pz.push(CT.merge({
					material: CT.merge({ side: THREE.DoubleSide }, d.basin && d.basin.material)
				}, d.basin, {
					name: "basin",
					cylinderGeometry: [r, br, d.basinDepth, 32, 1, true],
					position: [0, bot + d.basinDepth / 2, bz],
					scale: [1, 1, ez]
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
				spoutLength: 14,
				poolRise: 3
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
		},
		tub: { // laundry - deep freestanding basin on four legs, faucet on a thick back ledge
			defaults: {
				width: 56, // ~64cm
				depth: 50, // front to back
				counterHeight: 78, // rim, ~90cm
				basinDepth: 30,
				wallThickness: 3,
				ledgeDepth: 8, // back wall, thick enough to mount the faucet on
				faucetHeight: 14,
				spoutLength: 12,
				poolRise: 12, // deep tub - fill it noticeably, a thin film reads as the bare bottom
				poolColor: 0x4f8fbf // deeper blue - pale water vanishes against a shadowed white tub
			},
			build: function(d, pz, shad, P2) {
				const w = d.width, hw = w / 2, hd = d.depth / 2, t = d.wallThickness,
					top = d.counterHeight, bot = top - d.basinDepth, wy = bot + d.basinDepth / 2,
					ledgeZ = -hd + d.ledgeDepth / 2, z0 = -hd + d.ledgeDepth, z1 = hd - t,
					box = (name, base, dims, pos) => pz.push(CT.merge(d[base], {
						name: name,
						boxGeometry: dims,
						position: pos
					}, shad));
				box("basinbottom", "basin", [w, t, d.depth], [0, bot - t / 2, 0]);
				box("basinfront", "basin", [w, d.basinDepth, t], [0, wy, hd - t / 2]);
				box("basinback", "basin", [w, d.basinDepth, d.ledgeDepth], [0, wy, ledgeZ]);
				box("basinleft", "basin", [t, d.basinDepth, d.depth], [-hw + t / 2, wy, 0]);
				box("basinright", "basin", [t, d.basinDepth, d.depth], [hw - t / 2, wy, 0]);
				[[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function(xz, i) {
					pz.push(CT.merge(d.legs, {
						name: "leg" + i,
						boxGeometry: [3, bot - t, 3],
						position: [xz[0] * (hw - 3), (bot - t) / 2, xz[1] * (hd - 3)],
						material: { color: 0x888888, shininess: 40 }
					}, shad));
				});
				return {
					bot: bot, bz: (z0 + z1) / 2, deckTop: top, deckZ: ledgeZ,
					pool: { planeGeometry: [(w - t * 2) * 0.98, (z1 - z0) * 0.98] }
				};
			}
		}
	},
	toggle: function() {
		this._on = !this._on;
		this.setFlow();
		this._on && !this._flow && this.sound("click"); // (the main's shut: a dry clunk - nothing comes out)
		return this._on;
	},
	setFlow: function() { // (on - and its water main's open: see Appliance.watered())
		this._flow = this._on && this.watered();
		this.stream.material.opacity = this._flow ? (this.opts.streamOpacity || 0.6) : 0;
		this.ambience(this._flow ? "faucet" : null);
	},
	onWater: function() {
		this.setFlow();
	},
	// how hot its hot tap runs (0 to 1): its water heater's tank (see Appliance.hotwater() - opts.hot: its name, false:
	// no hot water at all) - none, its main's shut
	hotness: function() {
		const hot = this.opts.hot;
		return (hot === false || !this.watered()) ? 0 : zero.core.Appliance.hotwater(hot).temp;
	},
	feel: function() { // (its button: a hand under the tap)
		const per = zero.core.current.person;
		if (!this.watered())
			return per && per.sayone(["nothing comes out - is the water off?", "dry. the water's off somewhere"]);
		this._flow || this.toggle(); // (on, to feel it)
		this.controls && this.controls.pivot && this.controls.pivot.adjust("rotation", "x", 0.5);
		zero.core.Appliance.feels(this.hotness(), [
			["brr - ice cold. no hot water at all", "freezing! the hot water's out", "cold - it's just not warming up"],
			["lukewarm, at best", "barely warm - is the water heater off?", "tepid. not much hot water left"],
			["warm - not very hot", "warm enough, i guess", "it's warm"],
			["ow - hot!", "nice and hot", "steaming hot"]]);
	},
	buttons: function() { // (see vu.clix.register())
		const per = zero.core.current.person;
		return [CT.dom.button("feel the water", () => per.touch(this, this.feel))];
	},
	steam: function(dts) { // (running hot: steam off the water - the hotter, the more; see the steam part)
		const st = this.steamer;
		if (!st || !st.isReady()) return;
		st.tick(dts);
		if (!this._flow || (this._steamed = (this._steamed || 0) + dts) < 0.5) return;
		this._steamed = 0;
		const h = this.hotness();
		h > 0.45 && st.release(Math.round((1 + 5 * (h - 0.45) / 0.55) * (this.opts.steaminess || 1)), this._here);
	},
	// water level eases toward full (running) or empty (off) at fillTime / drainTime
	// (seconds for a full rise), per tick rather than via slides() - so toggling mid-fill or
	// mid-drain just reverses from wherever it is. stays visible while draining, only
	// fading out over the last fifth of its depth. and how it drains (see Leaker.drainage(),
	// checked now and then): slow (drainTime, times slowness); clogged, it doesn't - running, it
	// fills to the brim (see _brim), and over (see Leaker.spill()); backed up
	// (its sewer's full - see Appliance.Ejector), likewise - and murky water comes up the drain
	// (backflow: of its rise), even with the faucet off. what goes down goes to its sewer
	tick: function(dts) {
		if (!this.pool || !this.isReady()) return;
		this.steam(dts);
		const oz = this.opts, rise = this._poolRise;
		if ((this._checked = (this._checked || 0) + dts) > 1) {
			this._checked = 0;
			this._drainage = this.drainage();
			this.setMurk(this._drainage == "backed");
		}
		const dr = this._drainage, stuck = dr == "clogged" || dr == "backed",
			top = stuck ? this._brim : rise,
			target = this._flow ? top : (dr == "backed") ? rise * oz.backflow : stuck ? this._level : 0;
		if (this._flow) {
			stuck || this.drained(oz.flowVolume * dts);
			if (stuck && this._level >= top) { // (over the brim)
				this.spill(oz.spillRate * dts);
				if (Date.now() > (this._splashed || 0)) {
					this.sound("drip");
					this._splashed = Date.now() + 2000 + Math.random() * 2000;
				}
			}
		}
		if (this._level == target) return;
		if (this._level < target)
			this._level = Math.min(target, this._level + dts * rise / (this._flow ? this._fillTime : oz.backflowTime));
		else
			this._level = Math.max(target, this._level - dts * rise / (this._drainTime * (dr == "slow" ? oz.slowness : 1)));
		this.pool.adjust("position", "y", this._poolY + this._level);
		this.pool.material.opacity = 0.7 * ((this._flow || stuck) ? 1 : Math.min(1, this._level / (rise * 0.2)));
	},
	setMurk: function(murky) { // (backed up: what's coming up isn't clean)
		if (this._murky == murky) return;
		this._murky = murky;
		this.pool.material.color.setHex(murky ? 0x7a6a40 : (this._poolColor || 0x7fb6d6));
	},
	onremove: function() { // overrides Leaker's - so also do its cleanup (drip timer, ambience)
		this.unregTicker();
		this.unambient();
		clearTimeout(this.dripper);
		this.unplug();
	},
	defaultStyle: "pedestal",
	// the shared bits, placed per the style's layout: bot (basin floor y), bx/bz (basin
	// center), deckTop/deckX/deckZ (where the faucet stands), faucetYaw (which way the spout
	// points - 0 is +z, toward the front; eg a bathtub's points along its length), pool{}
	preassemble: function() {
		const oz = this.opts, pz = oz.parts, roz = zero.core.current.room.opts,
			shad = { castShadow: roz.shadows, receiveShadow: roz.shadows },
			P2 = Math.PI / 2, style = this.styles[oz.style || this.defaultStyle],
			d = CT.merge(oz, style.defaults), // style defaults only fill in what's unset
			lay = style.build(d, pz, shad, P2), bx = lay.bx || 0,
			fx = lay.deckX || 0, fz = lay.deckZ, yaw = lay.faucetYaw || 0,
			fy = lay.spoutY || (lay.deckTop + d.faucetHeight), tip = d.spoutLength - 0.5, // (spoutY: a style's own - eg a shower's arm, off the wall)
			sr = d.streamRadius || [0.6, 0.8],
			chrome = { color: 0xcccccc, shininess: 120 };
		this._poolY = lay.bot + 0.3;
		this._poolColor = d.poolColor;
		this._brim = d.basinDepth ? d.basinDepth * 0.85 : d.poolRise * oz.brim; // (how full it gets, not draining)
		this._poolRise = d.poolRise;
		this._fillTime = d.fillTime || 3;
		this._drainTime = d.drainTime || Math.max(3, d.poolRise / 2);
		this._level = 0;
		pz.push({
			name: "drain",
			circleGeometry: 2,
			position: [bx, lay.bot + 0.2, lay.bz],
			rotation: [-P2, 0, 0],
			material: { color: 0x333333, shininess: 100 }
		});
		pz.push(CT.merge(lay.pool, { // water pooling in the basin while running (rises, then drains)
			name: "pool",
			position: [bx, this._poolY, lay.bz],
			rotation: [-P2, 0, 0],
			material: { color: d.poolColor || 0x7fb6d6, transparent: true, opacity: 0, shininess: 100 }
		}));
		lay.noFaucet || pz.push({ // (noFaucet: a style without one - eg a shower: its arm's off the wall)
			name: "faucet",
			cylinderGeometry: [1.8, 2.4, d.faucetHeight, 16],
			position: [fx, lay.deckTop + d.faucetHeight / 2, fz],
			material: chrome
		});
		pz.push({ // yawed arm, so the spout's own tilt (x) stays around its own axis
			name: "spoutarm",
			position: [fx, fy - 1.5, fz],
			rotation: [0, yaw, 0],
			parts: [{
				name: "spout",
				cylinderGeometry: [1.1, 1.1, d.spoutLength, 12],
				position: [0, 0, d.spoutLength / 2],
				rotation: [P2, 0, 0],
				material: chrome
			}]
		});
		pz.push({ // steam, rising off the water (running hot - see steam())
			name: "steamer",
			kind: "particles",
			thing: "Particles",
			position: [bx, lay.bot + 3, lay.bz],
			drip: false,
			count: 30,
			size: 1.5,
			sizeVariance: 1.5,
			velocity: [0, 10, 0],
			velVariance: [3, 3, 3],
			opacity: 0.22, // (a wisp)
			dissolve: 0.12,
			grow: 1.2, // (spreading as it rises)
			pmat: { opacity: 0, alphaTest: 0.02, color: 0xf4f6f8, transparent: true, side: THREE.DoubleSide, depthWrite: false }
		});
		pz.push({ // falls from the spout tip to the basin bottom
			name: "stream",
			cylinderGeometry: [sr[0], sr[1], fy - 2.5 - lay.bot, 12],
			position: [fx + Math.sin(yaw) * tip, (fy - 2.5 + lay.bot) / 2, fz + Math.cos(yaw) * tip],
			material: { color: 0xbfe0f2, transparent: true, opacity: 0, shininess: 100 }
		});
		pz.push(CT.merge(oz.lever, {
			name: "controls",
			subclass: zero.core.Appliance.Sink.Lever,
			sink: this,
			position: lay.leverAt || [fx, fy, fz], // (leverAt, leverRotation: a style's own - eg a shower's valve, on the wall)
			rotation: lay.leverRotation || [0, yaw, 0]
		}));
		lay.after && lay.after(pz, d); // (a style's own touches to the shared bits - eg a hot tub's steam, all over it)
	},
	init: function(opts) {
		this.opts = CT.merge(opts, {
			ambon: false,
			ambients: ["faucet"],
			slowness: 6, // (a slow drain's, over its drainTime)
			brim: 1.8, // (a clogged one fills to most of its basinDepth - or, without one, this much of its pool's rise - then spills over)
			backflow: 0.35, // (backed up, what comes up the drain - of its rise)
			backflowTime: 20, // (seconds - to come up a whole rise)
			flowVolume: 0.0015, // (of its sewer's basin, a second, running - see Appliance.drain())
			spillRate: 0.15, // (its spill's spread, a second, overflowing - see Leaker.spill())
			spillAt: [0, 0, 30],
			audroot: "zero.core.Appliance"
		}, this.opts); // NB: no style-dependent defaults here (see note up top) - poolRise etc live in styles
		this._here = new THREE.Vector3(); // (steam: released at its own spot - see the steamer part)
		this.onReady(this.regTicker);
	}
}, zero.core.Appliance.Leaker);

// single-handle faucet lever on top of the faucet body - toggle() lifts it (water on)
// or drops it (water off)
zero.core.Appliance.Sink.Lever = CT.Class({
	CLASSNAME: "zero.core.Appliance.Sink.Lever",
	toggle: function() { // tilts the pivot, not the lever itself - which may be yawed (see Sink)
		const on = this.opts.sink.toggle();
		this.pivot.adjust("rotation", "x", on ? 0.5 : 0); // arm points back (-z), so +x lifts it
	},
	preassemble: function() {
		this.opts.parts.push({
			name: "cap",
			cylinderGeometry: [2, 2, 1.5, 16],
			position: [0, 0.75, 0],
			material: { color: 0xcccccc, shininess: 120 }
		}, {
			name: "pivot",
			position: [0, 1.5, 0],
			parts: [{
				name: "arm",
				boxGeometry: [1.5, 1.2, 7],
				position: [0, 0, -3.5],
				material: { color: 0xcccccc, shininess: 120 }
			}]
		});
	}
}, zero.core.Thing);
