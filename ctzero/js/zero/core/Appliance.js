zero.core.Appliance = CT.Class({
	CLASSNAME: "zero.core.Appliance",
	powered: true, // false -> never plugged into a circuit (eg Toilet). plumbing is a separate trait (Leaker)
	setPower: function(p) { // override?
		this.power = p;
	},
	plug: function(circuit) {
		this.circuit = zero.core.Appliance.circuit(circuit);
		this.circuit.plug(this);
	},
	unplug: function() {
		if (!this.circuit) return;
		this.circuit.unplug(this);
		delete this.circuit;
	},
	do: function(order) {
		this.log("do:", order);
	},
	sound: function(name) { // skips sounds that aren't mapped (optional ones like ding, lid)
		const aud = zero.core.Appliance.audio[name];
		aud && this.sfx(aud);
	},
	onremove: function() {
		this.unambient();
		this.unplug();
	},
	initCircuit: function() {
		const oz = this.opts, appy = zero.core.Appliance;
		if (!this.powered) return;
		if (oz.ownCircuit) {
			appy.circuit(oz.circuit).plug(appy.circuit(this.name));
			return this.plug(this.name);
		}
		this.plug(oz.circuit);
	},
	rebuild: function() {
		this.opts = CT.merge(zero.core.Appliance.tmpopts(this), this.opts);
		this.refresh();
		this.start && setTimeout(this.start, 200);
	},
	init: function(opts) {
		this.opts = CT.merge(opts, zero.core.Appliance.tmpopts(this), {
			circuit: "default"
		}, this.opts);
		if ("powered" in this.opts) // per-instance override, eg Room sets powered: false on fixtures
			this.powered = this.opts.powered;
		this.onReady(this.initCircuit);
	}
}, zero.core.Thing);

zero.core.Appliance.varieties = ["panel", "bulb", "gate", "elevator", "computer", "waterheater", "washer", "dryer", "fan", "fridge", "microwave", "oven", "vcr"]; // electrical
zero.core.Appliance.fixtures = ["gate", "sink", "toilet", "bathtub"]; // unpowered built-ins (see Room._fixtures)
zero.core.Appliance.kinds = function() { // everything built as an Appliance, either way
	const zca = zero.core.Appliance;
	return zca.varieties.concat(zca.fixtures.filter(f => !zca.varieties.includes(f)));
};
zero.core.Appliance.templates = {}; // filled in by one

zero.core.Appliance.tmpopts = function(app) {
	const tz = zero.core.Appliance.templates[app.vlower];
	return tz && tz[app.opts.variety];
};