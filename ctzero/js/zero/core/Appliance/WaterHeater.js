zero.core.Appliance.WaterHeater = CT.Class({
	CLASSNAME: "zero.core.Appliance.WaterHeater",
	setPower: function(p) { // (stays switched on through a power cut, or a short - it heats again once power's back)
		this.power = p;
		this.setMode();
	},
	do: function(order) {
		if (!this.power) return this.log("do(", order, ") aborted - no power!");
		if (order == "toggle")
			this.toggle();
	},
	toggle: function() {
		this._on = !this._on;
		zero.core.Appliance.hotwater(this.opts.hot).switched = this._on; // (for the session)
		this.setMode();
	},
	// the building's hot water's with it (see Appliance.hotwater(): the hot taps, in any zone) - on: powered, switched
	// on (and so, not shorting: no power gets through - see Appliance.feed())
	setMode: function() {
		let col = 0x000000, amb = null;
		this._leaving || (zero.core.Appliance.hotwater(this.opts.hot).on = !!(this.power && this._on)); // (unplugged,
		// leaving the zone - see onremove(): it carries on as it was)
		if (this.power) {
			col = this._on ? 0x00ff00 : 0xff0000;
			amb = this._on ? "whon" : "whoff";
		}
		this.diode.setColor(col);
		this.ambience(amb);
	},
	feel: function() { // (its button: a hand on the tank - is it hot?)
		zero.core.Appliance.feels(zero.core.Appliance.hotwater(this.opts.hot).temp, [
			["the tank's stone cold", "cold as anything - it hasn't been heating", "cold. no hot water in there"],
			["barely lukewarm", "it's cooling off", "only just warm"],
			["warm - warming up, maybe", "warm, not hot", "getting there"],
			["warm all over - it's working", "nice and warm - it's heating", "it's hot - plenty of hot water"]]);
	},
	buttons: function() { // (see vu.clix.register())
		const per = zero.core.current.person;
		return [CT.dom.button("feel the tank", () => per.touch(this, this.feel))];
	},
	onremove: function() {
		this._leaving = true;
		clearTimeout(this.dripper); // (see Leaker)
		this.unambient();
		this.unplug();
	},
	preassemble: function() {
		const oz = this.opts, pz = oz.parts, roz = zero.core.current.room.opts;
		pz.push(CT.merge(oz.tank, {
			name: "tank",
			geomult: 3,
			cylinderGeometry: 40,
			castShadow: roz.shadows,
			receiveShadow: roz.shadows,
			rotation: [0, Math.PI / 2, 0]
		}));
		pz.push(CT.merge(oz.controls, {
			thing: "Panel",
			name: "controls",
			position: [0, 40, 40],
			button: [{
				appliance: this.name, order: "toggle"
			}]
		}));
		pz.push({
			name: "diode",
			intensity: 0.2,
			color: 0xff0000,
			position: [0, 48, 41],
			circuit: this.opts.circuit,
			diode: true, // (a glowing dot, not a light - see Bulb.diodeParts())
			subclass: zero.core.Appliance.Bulb
		});
	},
	init: function(opts) {
		this.opts = CT.merge(opts, {
			ambients: ["whoff", "whon"],
			on: true, // (it starts out heating - once it's got power)
			audroot: "zero.core.Appliance"
		}, this.opts);
		const h = zero.core.Appliance.hotwater(this.opts.hot); // (switched off earlier? it still is)
		this._on = ("switched" in h) ? h.switched : !!this.opts.on;
	}
}, zero.core.Appliance.Leaker);