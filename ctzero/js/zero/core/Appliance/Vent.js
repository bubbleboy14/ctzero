zero.core.Appliance.Vent = CT.Class({
	CLASSNAME: "zero.core.Appliance.Vent",
	powered: false,
	// a supply vent (a fixture): a louvered register on a wall, high up - front faces local +z (out of the wall: its
	// position is on the wall's face). the building's air handler feeds it (its air network: opts.air - default
	// "building" - see Appliance.airflow(), AirHandler): while it runs, it blows - weaker, the dirtier the handler's
	// filter (see Appliance.breeze()). someone's tied tissue strips to its bottom edge: they hang limp - or flutter out,
	// as hard as it's blowing. its own button (see buttons()): a hand up to it - how's the air?
	feel: function() {
		const per = zero.core.current.person, b = this._breeze || 0;
		if (!per) return;
		if (b < 0.05)
			per.sayone(["nothing - dead air", "not a breath", "it's not blowing at all"]);
		else if (b < 0.35)
			per.sayone(["barely a trickle", "hardly anything - something's choking it", "a feeble little puff"]);
		else if (b < 0.75)
			per.sayone(["a weak breeze", "it's blowing - sort of", "not much of a draft"]);
		else
			per.sayone(["a nice breeze", "good and strong", "that's fresh air"]);
	},
	buttons: function() { // (see vu.clix.register())
		const per = zero.core.current.person;
		return [CT.dom.button("feel it", () => per.touch(this, this.feel))];
	},
	tick: function(dts) {
		if (!this.isReady()) return;
		const oz = this.opts;
		if ((this._checked = (this._checked || 0) + dts) > 0.5 || this._breeze == undefined) {
			this._checked = 0;
			this._target = zero.core.Appliance.breeze(oz.air);
		}
		this._breeze = (this._breeze || 0) + ((this._target || 0) - (this._breeze || 0)) * Math.min(1, dts * 0.8);
		// the strips: out (as hard as it's blowing), fluttering (each its own way)
		this._t = (this._t || 0) + dts;
		const b = this._breeze;
		this.strips.forEach((s, i) => {
			s.group.rotation.x = -(b * oz.lift + Math.sin(this._t * (9 + i * 2.3) + i * 1.7) * b * oz.flutter);
			s.group.rotation.z = Math.sin(this._t * (5 + i * 1.1) + i) * b * oz.flutter * 0.5;
		});
	},
	onremove: function() {
		this.unregTicker();
		this.unambient();
	},
	preassemble: function() {
		const oz = this.opts, pz = oz.parts, W = oz.width, H = oz.height;
		pz.push({
			name: "duct", // (dark, behind it - into the wall)
			boxGeometry: [W - 4, H - 4, 0.4],
			position: [0, 0, 0.2],
			material: { color: 0x0c0c0c }
		});
		["top", "bottom"].forEach((w, i) => pz.push({
			name: "rim" + w,
			boxGeometry: [W, 2, 1.4],
			position: [0, (i ? -1 : 1) * (H / 2 - 1), 0.7],
			material: oz.metal
		}));
		["left", "right"].forEach((w, i) => pz.push({
			name: "rim" + w,
			boxGeometry: [2, H, 1.4],
			position: [(i ? 1 : -1) * (W / 2 - 1), 0, 0.7],
			material: oz.metal
		}));
		for (let i = 0; i < oz.louvers; i++)
			pz.push({
				name: "louver" + i,
				boxGeometry: [W - 4, 0.5, 2],
				position: [0, -H / 2 + 2 + (i + 0.5) * (H - 4) / oz.louvers, 0.9],
				rotation: [0.6, 0, 0], // (angled down, into the room)
				material: oz.metal
			});
		// the tissue strips: each hung (by its top) from the bottom edge
		const strips = [];
		for (let i = 0; i < oz.strips; i++)
			strips.push({
				name: "strip" + i,
				position: [-W / 2 + (i + 0.5) * W / oz.strips, -H / 2, 1.6],
				parts: [{
					name: "tissue",
					boxGeometry: [W / oz.strips * 0.55, oz.stripLength, 0.1],
					position: [0, -oz.stripLength / 2, 0],
					material: oz.tissue
				}]
			});
		pz.push({ name: "tassel", parts: strips });
	},
	init: function(opts) {
		this.opts = CT.merge(opts, {
			width: 30,
			height: 14,
			louvers: 5,
			strips: 4,
			stripLength: 12,
			lift: 1.25, // (radians - how far out a full breeze blows them)
			flutter: 0.22,
			metal: { color: 0xe8e6e0, shininess: 40 }, // (painted, like the walls' trim)
			tissue: { color: 0xf6f2ea, shininess: 0, side: THREE.DoubleSide },
			audroot: "zero.core.Appliance"
		}, this.opts);
		this.onReady(() => {
			this.strips = this.tassel.parts;
			this.regTicker();
		});
	}
}, zero.core.Appliance);
