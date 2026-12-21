zero.core.Appliance.Toilet = CT.Class({
	CLASSNAME: "zero.core.Appliance.Toilet",
	powered: false,
	// front faces local +z, tank at the back (-z). NOTE: position is the BASE (floor
	// level), not the center - so set y to the floor's y.
	// - open() flips the lid up/down. the lid hangs off a "lidhinge" pivot part sitting
	//   right on the hinge line, so it's a true rotation (just rotation.x on the pivot)
	//   rather than the translate+rotate trick, which wanders mid-swing (see Washer.js)
	//   and would clip the tank this close to it
	// - the flush handle is this.controls (a Toilet.Handle), so vu.clix's togglable flow
	//   (touch controls -> controls.toggle()) works like the washer/dryer panel buttons
	// - flush(): water level dips and refills while a swirl spins - unless it's not draining (see
	//   Leaker.drainage()): slow, it rises, and takes its time going back down; clogged, or backed up (the
	//   building's ejector - see Appliance.Ejector), it rises to the rim and over - a spill, a stink (see
	//   Leaker.spill()) - and stays up (murky, backed up), till it's plunged (see Item.plunge()) or the sewer's
	//   draining again (see tick())
	open: function(cb) {
		this._lidUp = !this._lidUp;
		this.sound("lid");
		this.lidhinge.slides({
			rotation: { x: this._lidUp ? -Math.PI / 2 : 0 }
		}, cb, 800);
	},
	flush: function() {
		if (this._flushing) return;
		const oz = this.opts, water = this.water, dip = 1500, hold = 1500;
		if (!this.watered()) { // (its water main's shut: one last flush - the tank's - and no refill)
			if (this._dry) return this.sound("click");
			this._dry = this._flushing = true;
			this.sound("flush");
			this.setSwirl(0.6);
			water.slides({ position: { y: oz.waterLevel - 9 } }, () => {
				this._flushing = false;
				this.setSwirl(0);
			}, dip * 2);
			return;
		}
		const dr = this.drainage();
		if (dr) return this.blockedFlush(dr);
		this.drained(oz.flushVolume);
		this._flushing = true;
		this.sound("flush");
		this.setSwirl(0.6);
		water.backslide({
			position: { y: oz.waterLevel - 4 }
		}, null, null, dip, hold);
		setTimeout(() => {
			this._flushing = false;
			this.setSwirl(0);
		}, dip * 2 + hold);
	},
	// (a flush that won't go down - see flush())
	blockedFlush: function(dr) {
		const oz = this.opts, water = this.water;
		this._flushing = true;
		this.sound("flush");
		this.setSwirl(0.3);
		if (dr == "slow") { // (up - and slowly, back down)
			this.drained(oz.flushVolume);
			water.slides({ position: { y: oz.waterLevel + 4 } }, () => {
				this.sound("drip"); // (a gurgle)
				water.slides({ position: { y: oz.waterLevel } }, () => {
					this._flushing = false;
					this.setSwirl(0);
				}, oz.slowDrain * 1000);
			}, 1500);
			return;
		}
		this._high = true;
		dr == "backed" && this.setMurk(true);
		water.slides({ position: { y: oz.seatHeight - 1 } }, () => { // (to the rim - and over)
			this.sound("drip");
			this.spill(oz.spillAmount);
			this._flushing = false;
			this.setSwirl(0);
		}, 2000);
	},
	setMurk: function(murky) { // (backed up: what's coming up isn't clean)
		this.water.material.color.setHex(murky ? 0x7a6a40 : 0x7fb6d6);
	},
	// down at last (plunged, or the sewer's draining again: see tick())
	recede: function() {
		this._high = false;
		this._flushing = true;
		this.sound("flush");
		this.setSwirl(0.6);
		this.drained(this.opts.flushVolume);
		this.water.slides({ position: { y: this.opts.waterLevel } }, () => {
			this._flushing = false;
			this.setSwirl(0);
			this.setMurk(false);
		}, 2500);
	},
	onUnclog: function() {
		this._high && !this._flushing && this.drainage() != "backed" && this.recede();
	},
	onWater: function(open) { // (its main back on: the tank (and the bowl) fill back up)
		if (!open || !this._dry) return;
		this._dry = false;
		this.sound("faucet");
		this.water.slides({ position: { y: this.opts.waterLevel } }, null, 4000);
	},
	setSwirl: function(opacity) {
		const w = this.water;
		w.swirl0.material.opacity = w.swirl1.material.opacity = opacity;
	},
	tick: function(dts) {
		this._flushing && this.water && this.water.adjust("rotation", "z", this.opts.swirlSpeed * dts, true);
		if (this._high && !this._flushing && (this._checked = (this._checked || 0) + dts) > 1) { // (now and then: draining yet?)
			this._checked = 0;
			const dr = this.drainage();
			dr ? (dr == "backed" && this.setMurk(true)) : this.recede();
		}
	},
	onremove: function() { // overrides Leaker's - so also do its cleanup (drip timer, ambience)
		this.unregTicker();
		this.unambient();
		clearTimeout(this.dripper);
		this.unplug();
	},
	preassemble: function() {
		const oz = this.opts, pz = oz.parts, roz = zero.core.current.room.opts,
			shad = { castShadow: roz.shadows, receiveShadow: roz.shadows },
			P2 = Math.PI / 2, ez = oz.elongation, bz = oz.bowlZ,
			br = oz.bowlRadius, bh = oz.bowlHeight, bbot = oz.seatHeight - bh,
			back = bz - br * ez; // back edge of the bowl/seat/lid
		pz.push(CT.merge(oz.pedestal, {
			name: "pedestal",
			cylinderGeometry: [br * 0.55, br * 0.7, bbot, 24],
			position: [0, bbot / 2, bz],
			scale: [1, 1, ez]
		}, shad));
		// (open-ended: seen from inside too - DoubleSide, over its look's material (eg a stained one):
		// CT.merge() is shallow, and earlier args win - so this goes first, or oz.bowl's material would
		// replace it outright)
		pz.push(CT.merge({
			material: CT.merge({ side: THREE.DoubleSide }, oz.bowl && oz.bowl.material)
		}, oz.bowl, {
			name: "bowl",
			cylinderGeometry: [br, br * 0.62, bh, 24, 1, true],
			position: [0, bbot + bh / 2, bz],
			scale: [1, 1, ez]
		}, shad));
		pz.push(CT.merge(oz.bowl, { // inside bottom of the bowl, under the water
			name: "bowlbottom",
			circleGeometry: br * 0.62,
			position: [0, bbot + 0.2, bz],
			rotation: [-P2, 0, 0],
			scale: [1, ez, 1]
		}));
		// water is a plain (unscaled) disk so spinning it during a flush doesn't wobble
		// its outline - the swirl spots ride along on it, invisible until flush()
		pz.push({
			name: "water",
			circleGeometry: br * 0.75,
			circleSegs: 24,
			position: [0, oz.waterLevel, bz],
			rotation: [-P2, 0, 0],
			material: { color: 0x7fb6d6, transparent: true, opacity: 0.75, shininess: 100 },
			parts: [-1, 1].map((side, i) => ({
				name: "swirl" + i,
				circleGeometry: br * 0.18,
				position: [side * br * 0.38, 0, 0.05],
				material: { color: 0x2f6f9c, transparent: true, opacity: 0 }
			}))
		});
		pz.push(CT.merge(oz.seat, {
			name: "seat",
			torusGeometry: [br - 2, 2, 8, 32],
			position: [0, oz.seatHeight + 1, bz],
			rotation: [P2, 0, 0],
			scale: [1, ez, 1]
		}, shad));
		pz.push({
			name: "lidhinge",
			position: [0, oz.seatHeight + 3.5, back],
			parts: [CT.merge(oz.lid, {
				name: "lid",
				cylinderGeometry: [br, br, 1.5, 32],
				position: [0, 0, br * ez],
				scale: [1, 1, ez]
			}, shad)]
		});
		pz.push(CT.merge(oz.tank, {
			name: "tank",
			boxGeometry: [oz.tankWidth, oz.tankHeight, oz.tankDepth],
			position: [0, oz.seatHeight + 2 + oz.tankHeight / 2, back - 1.5 - oz.tankDepth / 2]
		}, shad));
		pz.push(CT.merge(oz.tanklid, {
			name: "tanklid",
			boxGeometry: [oz.tankWidth + 2, 2.5, oz.tankDepth + 2],
			position: [0, oz.seatHeight + 2 + oz.tankHeight + 1.25, back - 1.5 - oz.tankDepth / 2]
		}, shad));
		pz.push(CT.merge(oz.handle, {
			name: "controls",
			subclass: zero.core.Appliance.Toilet.Handle,
			toilet: this,
			position: [-oz.tankWidth / 2 + 5, oz.seatHeight + 2 + oz.tankHeight * 0.8, back - 1.5]
		}));
	},
	init: function(opts) {
		this.opts = CT.merge(opts, {
			bowlZ: 4,
			bowlRadius: 16,
			bowlHeight: 14,
			elongation: 1.3, // bowl/seat/lid z stretch
			seatHeight: 35, // ~40cm
			waterLevel: 27,
			tankWidth: 34,
			tankHeight: 30,
			tankDepth: 14,
			swirlSpeed: 6, // radians/sec while flushing
			flushVolume: 0.03, // (of its sewer's basin - see Appliance.drain())
			slowDrain: 8, // (seconds - a slow one's, back down after a flush)
			spillAmount: 0.7, // (its spill's spread, each time it overflows - see Leaker.spill())
			spillAt: [0, 0, 30] // (out in front of the bowl)
		}, this.opts);
		this.onReady(this.regTicker);
	}
}, zero.core.Appliance.Leaker);

// flush handle - pivots at the tank face, lever sticks out to the left; toggle() presses
// it down, flushes, and lets it spring back
zero.core.Appliance.Toilet.Handle = CT.Class({
	CLASSNAME: "zero.core.Appliance.Toilet.Handle",
	toggle: function() {
		this.adjust("rotation", "z", 0.5);
		this.opts.toilet.flush();
		setTimeout(() => this.adjust("rotation", "z", 0), 600);
	},
	preassemble: function() {
		this.opts.parts.push({
			name: "base",
			cylinderGeometry: [1.5, 1.5, 1, 12],
			rotation: [Math.PI / 2, 0, 0],
			position: [0, 0, 0.5],
			material: { color: 0x999999, shininess: 80 }
		}, {
			name: "lever",
			boxGeometry: [7, 1.5, 1.5],
			position: [-3.5, 0, 1.5],
			material: { color: 0x999999, shininess: 80 }
		});
	}
}, zero.core.Thing);
