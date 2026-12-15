zero.core.Appliance.Dehumidifier = CT.Class({
	CLASSNAME: "zero.core.Appliance.Dehumidifier",
	// a dehumidifier - a cheap old one: front faces local +z; NOTE: position is the BASE (floor
	// level), not the center - so set y to the floor's y. a boxy cabinet on casters, an intake
	// grille on its front, an exhaust grille on its top, a button and two lights (power: green -
	// running - and full: amber) up front, and its bucket, in the slot along the bottom (a window on
	// its front shows how full it is). switched on (and powered), it hums (and rattles, now and then
	// - the whole cabinet shudders), and the bucket fills (fillRate - a fraction of it a second).
	// full: it shuts itself off - a ding - and its full light blinks, till it's emptied: open() pulls
	// the bucket out (held out while you're at it - see Appliance.swing()) and dumps it, and once it's
	// back in, it picks up where it left off (if it's on). its bucket (and whether it's on) is kept
	// for the session (see Dehumidifier.state) - come back later and it's caught up
	setPower: function(p) {
		this.power = p;
		this.setMode();
	},
	do: function(order) {
		if (!this.power) return this.log("do(", order, ") aborted - no power!");
		if (order == "toggle") {
			this._on = !this._on;
			this.sound("button");
			this.setMode();
		}
	},
	brimming: function() {
		return this.level >= 1;
	},
	running: function() { // (on, powered, its bucket in - and not full)
		return !!(this.power && this._on && !this._out && !this.brimming());
	},
	// the bucket: out (held out while you're at it - see Appliance.swing()) - and dumped
	open: function(cb) {
		const oz = this.opts;
		if (!this.bucket._swinging) {
			this._out = true;
			this.sound("slide");
			this.setMode();
		}
		this.swing(this.bucket, {
			position: { z: this._bucketZ + oz.pullOut }
		}, () => {
			if (this.level > 0.02) {
				this.level = 0;
				this.sound("faucet"); // (poured out)
				this.save();
			}
			cb && cb();
		}, () => {
			this._out = false;
			this.sound("slide");
			this.setMode();
		});
	},
	setMode: function() {
		if (!this.isReady()) return;
		const run = this._running = this.running();
		this.diode.setColor(this.power && this._on ? 0x00ff00 : 0x000000);
		this.ambience(run ? "fridge" : null);
		clearInterval(this._blinker);
		if (this.power && this.brimming()) { // (full: blinking)
			this._blinker = setInterval(() => {
				if (this.removed) return clearInterval(this._blinker);
				this.fulldiode.setColor((this._blink = !this._blink) ? 0xffaa00 : 0x000000);
			}, 400);
		} else
			this.fulldiode.setColor(0x000000);
		this.showLevel();
	},
	showLevel: function() { // (the bucket's window - its water, up to its level)
		const g = this.bucket.gauge.water.group, h = this._gaugeH, l = Math.max(0.01, this.level);
		g.scale.y = l;
		g.position.y = -h / 2 + h * l / 2;
	},
	// a moment's worth (dts seconds) of running. (quiet: catching up - see catchUp())
	step: function(dts, quiet) {
		if (!this.running()) return;
		this.level = Math.min(1, this.level + this.opts.fillRate * dts);
		if (this.brimming()) { // (full - it shuts itself off)
			quiet || this.sound("ding");
			this.setMode();
		}
	},
	catchUp: function() {
		const st = zero.core.Appliance.Dehumidifier.state[this.stateKey()],
			secs = st ? Math.min(this.opts.catchUp, (Date.now() - st.at) / 1000) : 0;
		secs && this.step(secs, true);
		this.setMode();
	},
	save: function() {
		zero.core.Appliance.Dehumidifier.state[this.stateKey()] = {
			level: this.level,
			on: this._on,
			at: Date.now()
		};
	},
	tick: function(dts) {
		if (!this.isReady()) return;
		if (!this._caughtUp) { // (the first tick: its power's in by now)
			this._caughtUp = true;
			this.catchUp();
		}
		this._running != this.running() && this.setMode();
		this.step(dts);
		this.save();
		this._running && this.showLevel();
		// a rattle, now and then (the cabinet shudders)
		const cab = this.cabinet.group;
		if (this._running && Date.now() > (this._rattle || 0)) {
			this._rattle = Date.now() + 3000 + Math.random() * 7000;
			this._shudder = 0.5;
			this.sound("click");
		}
		if (this._shudder > 0) {
			this._shudder -= dts;
			cab.rotation.z = this._shudder > 0 ? (Math.random() - 0.5) * 0.012 : 0;
		}
	},
	onremove: function() {
		this.save();
		clearInterval(this._blinker);
		this.unregTicker();
		this.unambient();
		this.unplug();
	},
	preassemble: function() {
		const oz = this.opts, pz = oz.parts, roz = zero.core.current.room.opts,
			W = oz.width, H = oz.height, D = oz.depth, C = oz.casters * 2, S = oz.slot, t = 1.5,
			BW = W - 2 * t - 1, BD = D - t - 2, bz = D / 2 - BD / 2 - 0.5,
			shad = { castShadow: roz.shadows, receiveShadow: roz.shadows },
			box = (name, geo, pos, mat) => CT.merge({ name: name, boxGeometry: geo, position: pos,
				material: mat || oz.shell }, shad),
			slats = (name, n, w, h, pos, rot) => ({ // a grille: dark, with slats across it
				name: name,
				position: pos,
				rotation: rot || [0, 0, 0],
				parts: [box("back", [w, h, 0.4], [0, 0, 0], { color: 0x151515 })].concat(
					[...Array(n).keys()].map(i => box("slat" + i, [w, 0.7, 0.9],
						[0, -h / 2 + (i + 0.5) * h / n, 0.5], oz.trim)))
			});
		this._bucketZ = bz;
		this._gaugeH = S - 8;
		[[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach((c, i) => pz.push({ // casters
			name: "caster" + i,
			sphereGeometry: oz.casters,
			sphereSegs: 8,
			position: [c[0] * (W / 2 - 4), oz.casters, c[1] * (D / 2 - 4)],
			material: { color: 0x111111, shininess: 20 }
		}));
		pz.push({ // the cabinet (it shudders - see tick()). (not "body": that'd make it a person - eg to vu.clix)
			name: "cabinet",
			position: [0, C, 0],
			parts: [
				box("floor", [W, t, D], [0, t / 2, 0]),
				box("left", [t, S, D], [(t - W) / 2, S / 2, 0]),
				box("right", [t, S, D], [(W - t) / 2, S / 2, 0]),
				box("rear", [W - 2 * t, S, t], [0, S / 2, (t - D) / 2]),
				box("upper", [W, H - C - S, D], [0, S + (H - C - S) / 2, 0]),
				slats("intake", 8, W - 8, 14, [0, S + 6 + 7, D / 2 + 0.2]),
				slats("exhaust", 6, W - 10, D - 12, [0, H - C + 0.2, 2.5], [-Math.PI / 2, 0, 0]),
				box("fascia", [W - 6, 6, 0.6], [0, H - C - 6, D / 2 + 0.3], { color: 0x2a2a2a, shininess: 60 }),
				box("handle", [W - 14, 2, 4], [0, H - C + 0.5, -D / 2 + 3.5], oz.trim) // (a carry handle, recessed - on top, at the back)
			]
		});
		pz.push(CT.merge(oz.controls, { // its button, on the fascia (right)
			thing: "Panel",
			name: "controls",
			position: [W / 2 - 9, H - 6, D / 2 + 2],
			baseColor: 0x2a2a2a,
			button: [{
				appliance: this.name, order: "toggle"
			}]
		}));
		[["diode", -10], ["fulldiode", -5]].forEach(d => pz.push({ // power (green), full (amber - blinking)
			name: d[0],
			intensity: 0.15,
			color: 0x000000,
			position: [d[1], H - 6, D / 2 + 0.9],
			circuit: oz.circuit,
			diode: true, // (a glowing dot, not a light - see Bulb.diodeParts())
			subclass: zero.core.Appliance.Bulb
		}));
		pz.push({ // the bucket, in its slot (it slides out - see open()): a tub, its front a little
			// recessed handle and a window - the water behind it (see showLevel())
			name: "bucket",
			position: [0, C + t + (S - t - 0.5) / 2, bz],
			parts: [
				box("tub", [BW, S - t - 0.5, BD - 1.2], [0, 0, -0.6], oz.tub),
				box("face", [BW, S - t - 0.5, 1.2], [0, 0, BD / 2 - 0.6], oz.shell),
				box("grip", [BW * 0.5, 1.6, 1], [0, (S - t) / 2 - 3, BD / 2 + 0.3], { color: 0x151515 }),
				{
					name: "gauge",
					position: [BW / 2 - 6, -1, BD / 2 + 0.1],
					parts: [box("window", [3.4, this._gaugeH + 0.6, 0.3], [0, 0, 0.1], { color: 0xd8e4e8,
						transparent: true, opacity: 0.35, shininess: 100, depthWrite: false }),
					box("water", [2.8, this._gaugeH, 0.2], [0, 0, 0], { color: 0x3c6a8a, shininess: 80 })]
				}
			]
		});
	},
	init: function(opts) {
		this.opts = CT.merge(opts, {
			width: 32,
			height: 52, // (its casters included)
			depth: 24,
			casters: 1.5, // (their radius)
			slot: 20, // (the bucket's slot - along the bottom)
			pullOut: 16, // (how far the bucket comes out)
			level: 0, // (its bucket, to start: 0 - empty - to 1 - full)
			fillRate: 1 / 240, // (a fraction of the bucket a second, running)
			catchUp: 1800, // (seconds - at most - see catchUp())
			on: true,
			shell: { color: 0xe6e1d4, shininess: 25, specular: 0x222222 }, // (off-white plastic, yellowed)
			trim: { color: 0x8a8780, shininess: 30 },
			tub: { color: 0xcfd3d0, shininess: 40 },
			ambients: ["fridge"],
			ambon: false,
			audroot: "zero.core.Appliance"
		}, this.opts);
		this.level = this.opts.level;
		this._on = !!this.opts.on;
		this.onReady(() => { // (as it was left, this session - see save(), catchUp())
			const st = zero.core.Appliance.Dehumidifier.state[this.stateKey()];
			if (st) {
				this.level = st.level;
				this._on = st.on;
			}
			this.setMode();
			this.regTicker();
		});
	}
}, zero.core.Appliance);

zero.core.Appliance.Dehumidifier.state = {}; // (this session - stateKey() -> { level, on, at })
