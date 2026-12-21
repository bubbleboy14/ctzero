zero.core.Appliance.AirHandler = CT.Class({
	CLASSNAME: "zero.core.Appliance.AirHandler",
	// the building's air handler: a big galvanized cabinet on the floor (front faces local +z; NOTE: position is its
	// BASE - floor level), its supply duct up out of its top into the ceiling, its return duct out its back into the
	// wall. its left side's the blower (its wheel spins, through a louvered grille, while it runs - a hum), its right
	// the filter (behind an access door: open() swings it open - see refilter()), a filter gauge (a needle: clean to
	// clogged) over it. it drives the building's air (its air network: opts.air - default "building" - see
	// Appliance.airflow()): the vents (see Vent), in any zone, blow while it runs - weaker, the dirtier its filter
	// gets (it clogs, running: its diode goes orange, clogged, and it labors). its panel's button switches it (kept
	// for the session); no power (off, tripped, shorted) - no air
	setPower: function(p) {
		this.power = p;
		this.update();
	},
	do: function(order) {
		if (!this.power) return this.log("do(", order, ") aborted - no power!");
		if (order == "toggle") {
			this._on = !this._on;
			zero.core.Appliance.airflow(this.opts.air).switched = this._on; // (for the session)
			this.sound("click");
			this.update();
		}
	},
	running: function() {
		return !!(this.power && this._on);
	},
	// the air network (see Appliance.airflow() - not while it's leaving: unplugged, it'd seem off), its hum, its diode
	update: function() {
		const run = this.running();
		this._leaving || (zero.core.Appliance.airflow(this.opts.air).on = run);
		if (!this.isReady()) return;
		if (run != this._hummed) {
			this._hummed = run;
			this.sound(run ? "whon" : "whoff");
			this.ambience(run ? "fan" : null);
		}
		this.setMode();
	},
	setMode: function() {
		if (!this.isReady()) return;
		const dirt = zero.core.Appliance.airflow(this.opts.air).dirt;
		this.diode.setColor(this.power ? (this._on ? (dirt >= this.opts.clogged ? 0xff9900 : 0x00ff00) : 0xff0000) : 0x000000);
	},
	open: function(cb) { // (its filter's access door)
		this._open = !this._open;
		this.sound("lid");
		this.access.slides({ rotation: { y: this._open ? 1.9 : 0 } }, cb, 800);
	},
	// (a fresh filter, thrust in - see Item.refilter()): "shut" (its door is), "clean" (it hardly needs it) - or true:
	// swapped in (the old one's out: the person's got no use for it)
	refilter: function() {
		const a = zero.core.Appliance.airflow(this.opts.air);
		if (!this._open) return "shut";
		if (a.dirt < this.opts.fresh) return "clean";
		a.dirt = 0;
		this.sound("slide");
		this.setDirt();
		this.setMode();
		return true;
	},
	setDirt: function() { // its filter's look (clean white to clogged gray-brown) and its gauge's needle
		const oz = this.opts, dirt = zero.core.Appliance.airflow(oz.air).dirt,
			c = new THREE.Color(oz.cleanColor).lerp(new THREE.Color(oz.dirtyColor), dirt);
		this.filter.parts.forEach(p => p.name.startsWith("pleat") && p.material.color.copy(c));
		this.gauge.needle.group.rotation.z = oz.needleSweep * (0.5 - dirt);
	},
	tick: function(dts) {
		if (!this.isReady()) return;
		const oz = this.opts, run = this.running(), a = zero.core.Appliance.airflow(oz.air),
			strain = run && a.dirt >= oz.clogged;
		// its wheel: spinning up, or down
		this._spin = (this._spin || 0) + ((run ? oz.spin : 0) - (this._spin || 0)) * Math.min(1, dts * 0.6);
		this.blower.wheel.group.rotation.z -= this._spin * dts;
		// laboring (clogged): a shudder
		this.cabinet.group.position.x = strain ? (Math.random() - 0.5) * 0.3 : 0;
		if ((this._checked = (this._checked || 0) + dts) > 0.5) {
			this._checked = 0;
			this.setDirt();
			if (strain != this._strained) {
				this._strained = strain;
				this.setMode();
			}
		}
	},
	onremove: function() {
		this._leaving = true;
		this.unregTicker();
		this.unambient();
		this.unplug();
	},
	preassemble: function() {
		const oz = this.opts, pz = oz.parts, roz = zero.core.current.room.opts, W = oz.width, H = oz.height,
			D = oz.depth, P2 = Math.PI / 2, F = D / 2, BW = oz.blowerWidth, FW = W - BW,
			bx = -W / 2 + BW / 2, fx = W / 2 - FW / 2, shad = { castShadow: roz.shadows, receiveShadow: roz.shadows };
		// the cabinet (a seam down the front, between the blower and the filter, and a lip round its top)
		pz.push(CT.merge({
			name: "cabinet",
			boxGeometry: [W, H, D],
			position: [0, H / 2, 0],
			material: oz.sheet
		}, shad));
		pz.push({
			name: "seam",
			boxGeometry: [1.2, H, 0.6],
			position: [-W / 2 + BW, H / 2, F + 0.3],
			material: oz.trim
		}, {
			name: "lip",
			boxGeometry: [W + 2, 2, D + 2],
			position: [0, H - 1, 0],
			material: oz.trim
		}, {
			name: "plinth", // (a concrete pad, under it)
			boxGeometry: [W + 10, 4, D + 10],
			position: [0, -1.5, 0],
			material: { color: 0x8c8a84, shininess: 5 }
		});
		// the blower: a dark housing (a box out front), its wheel (blades round a hub - see tick()), slats over it
		const GH = oz.grilleHeight, gy = H * 0.45, blades = [];
		for (let i = 0; i < oz.blades; i++) {
			const a = i * 2 * Math.PI / oz.blades;
			blades.push({
				name: "blade" + i,
				boxGeometry: [1.2, oz.wheel * 0.45, 1.5],
				position: [Math.sin(a) * oz.wheel * 0.7, Math.cos(a) * oz.wheel * 0.7, 0],
				rotation: [0, 0, -a + 0.35],
				material: oz.wheelLook
			});
		}
		pz.push({
			name: "blower",
			position: [bx, gy, F],
			parts: [{
				name: "housing",
				boxGeometry: [BW - 10, GH, 6],
				position: [0, 0, 3],
				material: { color: 0x141618, shininess: 10, side: THREE.BackSide } // (inside-out: you see into it)
			}, {
				name: "back",
				boxGeometry: [BW - 10, GH, 0.4],
				position: [0, 0, 0.3],
				material: { color: 0x1a1c1e }
			}, {
				name: "wheel",
				position: [0, 0, 2.5],
				parts: [{
					name: "hub",
					cylinderGeometry: [oz.wheel * 0.3, oz.wheel * 0.3, 2.5, 16],
					rotation: [P2, 0, 0],
					material: oz.wheelLook
				}, {
					name: "rim",
					torusGeometry: [oz.wheel, 0.8, 6, 24],
					material: oz.wheelLook
				}].concat(blades)
			}].concat([...Array(oz.slats).keys()].map(i => ({
				name: "slat" + i,
				boxGeometry: [BW - 8, 1.4, 2.6],
				position: [0, -GH / 2 + (i + 0.5) * GH / oz.slats, 6.4],
				rotation: [-0.6, 0, 0],
				material: oz.sheet
			})))
		});
		// the filter (in its slot, behind the access door): a cardboard frame, pleated media (see setDirt())
		const FH = oz.filterHeight, FWd = FW - 14, fy = H * 0.45, pleats = [];
		for (let i = 0; i < oz.pleats; i++)
			pleats.push({
				name: "pleat" + i,
				boxGeometry: [FWd / oz.pleats * 0.7, FH - 6, 1.6],
				position: [-FWd / 2 + (i + 0.5) * FWd / oz.pleats, 0, 1.4],
				rotation: [0, (i % 2 ? 1 : -1) * 0.5, 0],
				material: { color: oz.cleanColor, shininess: 5 }
			});
		pz.push({
			name: "slot", // (dark, round the filter - into the cabinet)
			boxGeometry: [FWd + 4, FH + 4, 0.4],
			position: [fx, fy, F + 0.2],
			material: { color: 0x101214 }
		}, {
			name: "filter",
			position: [fx, fy, F],
			parts: [{
				name: "edge",
				boxGeometry: [FWd, FH, 0.8],
				position: [0, 0, 0.6],
				material: { color: 0x0e0e0e } // (dark between the pleats)
			}, {
				name: "frametop",
				boxGeometry: [FWd, 3, 3],
				position: [0, FH / 2 - 1.5, 1.5],
				material: oz.cardboard
			}, {
				name: "framebottom",
				boxGeometry: [FWd, 3, 3],
				position: [0, -FH / 2 + 1.5, 1.5],
				material: oz.cardboard
			}].concat(pleats)
		});
		// the access door (hinged at its outer edge - it swings out of the way: see open()): a panel, two latches (by
		// the seam), a label plate
		pz.push({
			name: "access",
			position: [fx + FWd / 2 + 3, fy, F + 4.2],
			parts: [CT.merge({
				name: "panel",
				boxGeometry: [FWd + 6, FH + 8, 1.2],
				position: [-(FWd + 6) / 2, 0, 0],
				material: oz.sheet
			}, shad), {
				name: "latch0",
				boxGeometry: [1.4, 5, 1.6],
				position: [-FWd - 2, FH / 4, 1],
				material: oz.trim
			}, {
				name: "latch1",
				boxGeometry: [1.4, 5, 1.6],
				position: [-FWd - 2, -FH / 4, 1],
				material: oz.trim
			}, {
				name: "label", // (FILTER - more or less)
				boxGeometry: [16, 4, 0.3],
				position: [-(FWd + 6) / 2, FH / 2 - 6, 0.7],
				material: { color: 0x1d3f7a }
			}]
		});
		// the filter gauge (over the filter): a white dial, a green and a red band, its needle (see setDirt())
		pz.push({
			name: "gauge",
			position: [fx, H - 16, F + 1],
			parts: [{
				name: "bezel",
				cylinderGeometry: [6.4, 6.4, 1.6, 20],
				rotation: [P2, 0, 0],
				material: oz.trim
			}, {
				name: "dial",
				cylinderGeometry: [5.6, 5.6, 0.4, 20],
				position: [0, 0, 0.9],
				rotation: [P2, 0, 0],
				material: { color: 0xf2f0ea, shininess: 30 }
			}, {
				name: "green",
				boxGeometry: [4, 1, 0.2],
				position: [-2.6, 3.2, 1.2],
				rotation: [0, 0, 0.5],
				material: { color: 0x2a9a3a }
			}, {
				name: "red",
				boxGeometry: [4, 1, 0.2],
				position: [2.6, 3.2, 1.2],
				rotation: [0, 0, -0.5],
				material: { color: 0xc02020 }
			}, {
				name: "needle", // (pivots at the dial's center - see setDirt())
				position: [0, 0, 1.3],
				parts: [{
					name: "pointer",
					boxGeometry: [0.5, 4.6, 0.2],
					position: [0, 2.3, 0],
					material: { color: 0x111111 }
				}]
			}]
		});
		// the ducts: the supply, up out of its top (a canvas collar, then the duct, up into the ceiling) - the
		// return, out its back (into the wall)
		const top = oz.ceiling, DW = oz.ductWidth, DD = oz.ductDepth;
		pz.push({
			name: "collar",
			boxGeometry: [DW + 2, 8, DD + 2],
			position: [0, H + 4, 0],
			material: { color: 0x4a4a44, shininess: 5 }
		}, CT.merge({
			name: "supply",
			boxGeometry: [DW, top - H - 8, DD],
			position: [0, (top + H + 8) / 2, 0],
			material: oz.duct
		}, shad), CT.merge({
			name: "return",
			boxGeometry: [W * 0.6, DD, oz.wallGap],
			position: [0, H - DD / 2 - 10, -D / 2 - oz.wallGap / 2],
			material: oz.duct
		}, shad));
		// the controls (on the blower side, up top): the panel's button, the power diode
		pz.push(CT.merge(oz.controls, { // (top level: see Room._togglable)
			thing: "Panel",
			name: "controls",
			position: [bx - 6, H - 16, F + 1],
			baseColor: 0x222222,
			button: [{
				appliance: this.name, order: "toggle"
			}]
		}));
		pz.push({
			name: "diode",
			intensity: 0.2,
			color: 0x000000,
			position: [bx + 8, H - 12, F + 1],
			circuit: oz.circuit,
			diode: true, // (a glowing dot, not a light - see Bulb.diodeParts())
			subclass: zero.core.Appliance.Bulb
		});
	},
	init: function(opts) {
		this.opts = CT.merge(opts, {
			width: 130,
			height: 140,
			depth: 80,
			blowerWidth: 62, // (its left part - the filter's the rest)
			grilleHeight: 64,
			slats: 8,
			wheel: 22, // (the blower wheel's radius)
			blades: 16,
			spin: 14, // (radians a second - full speed)
			filterHeight: 70,
			pleats: 12,
			ceiling: 230, // (over its base - the supply duct's top)
			ductWidth: 60,
			ductDepth: 40,
			wallGap: 12, // (behind it: the return duct, into the wall)
			clogged: 0.85, // (its filter's dirt - laboring: see tick())
			fresh: 0.15, // (cleaner than this: no need to swap it - see refilter())
			needleSweep: 3, // (radians - the gauge's full scale)
			on: true,
			cleanColor: 0xf0eee4,
			dirtyColor: 0x5a5244,
			sheet: { color: 0x9ba2a6, shininess: 55, specular: 0x555555 }, // (galvanized)
			trim: { color: 0x3a3d40, shininess: 30 },
			duct: { color: 0xa8aeb0, shininess: 60, specular: 0x666666 },
			wheelLook: { color: 0x5a5e62, shininess: 40 },
			cardboard: { color: 0xa88a5c, shininess: 5 },
			ambients: ["fan"],
			ambon: false,
			audroot: "zero.core.Appliance"
		}, this.opts);
		const a = zero.core.Appliance.airflow(this.opts.air); // (switched off earlier? it still is)
		this._on = ("switched" in a) ? a.switched : !!this.opts.on;
		this.onReady(() => {
			this._hummed = undefined;
			this.update();
			this.setDirt();
			this.regTicker();
		});
	}
}, zero.core.Appliance);
