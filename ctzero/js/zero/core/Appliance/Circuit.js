zero.core.Appliance.Circuit = CT.Class({
	CLASSNAME: "zero.core.Appliance.Circuit",
	turnOn: function() {
		this.flip(true, this.circuit ? this.circuit.power : this.opts.power);
	},
	flip: function(isOn, power) {
		this.isOn = isOn;
		this.setPower(power);
	},
	setPower: function(p) {
		this.power = p;
		if (!this.isOn)
			p = 0;
		for (let aname in this.appliances)
			zero.core.Appliance.Circuit.feed(this.appliances[aname], p);
	},
	plug: function(appliance) {
		zero.core.Appliance.Circuit.feed(appliance, this.isOn ? this.power : 0); // (switched off: see flip())
		this.appliances[appliance.name] = appliance;
	},
	// what it's feeding: its powered appliances (here, and down its switched-on sub-circuits) -
	// a count (eg a meter's spin - see zero.core.Appliance.Meter)
	load: function() {
		let n = 0, a, app;
		if (!this.isOn || !this.power) return 0;
		for (a in this.appliances) {
			app = this.appliances[a];
			if (app.CLASSNAME == this.CLASSNAME)
				n += app.load();
			else if (app.power)
				n += 1;
		}
		return n;
	},
	unplug: function(appliance) {
		appliance.setPower(0);
		delete this.appliances[appliance.name];
	},
	init: function(opts) {
		this.opts = opts = CT.merge(opts, {
			power: 1,
			isOn: true
		});
		this.power = opts.power;
		this.isOn = opts.isOn;
		this.name = opts.name;
		this.appliances = {};
	}
});

// power to what's plugged in: an appliance's feed() (it may not let it through - see
// Appliance.short()), a sub-circuit's setPower()
zero.core.Appliance.Circuit.feed = function(app, p) {
	app.feed ? app.feed(p) : app.setPower(p);
};

const circs = zero.core.Appliance.circuitry = {};

zero.core.Appliance.circuit = function(name) {
	if (!circs[name])
		circs[name] = new zero.core.Appliance.Circuit({ name: name });
	return circs[name];
};

// a circuit tree ({ name: { subname: { ... } } }): each circuit plugged into its parent, all the
// way down. (it used to recurse into each sub's children as if they were roots - so a grandchild,
// eg default > building > subscape, was never plugged into its parent)
zero.core.Appliance.initCircuits = function(circs) {
	const appy = zero.core.Appliance;
	let c, pcirc, sub, subs;
	for (c in circs) {
		subs = circs[c];
		pcirc = appy.circuit(c);
		for (sub in subs)
			pcirc.plug(appy.circuit(sub));
		appy.initCircuits(subs);
	}
};