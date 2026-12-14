zero.core.Panel = CT.Class({
	CLASSNAME: "zero.core.Panel",
	kinds: ["button", "switch", "lever"],
	// a breaker panel: opts.breakers - true (every circuit in the room's tree - see
	// zero.core.Appliance.initCircuits()) or a list of circuit names - a breaker (a switch: see
	// Breaker) for each, after any other switches. the tree's root (default) is labeled "main"
	breakerSwitches: function() {
		const oz = this.opts, r = zero.core.current.room, names = [], walk = function(tree) {
			for (const c in tree) {
				names.push(c);
				walk(tree[c]);
			}
		};
		if (Array.isArray(oz.breakers))
			names.push(...oz.breakers);
		else
			walk(r && r.opts.electrical && r.opts.electrical.circuits || {});
		return names.map(name => ({
			circuit: name,
			label: name == "default" ? "main" : name,
			subclass: PAN.Breaker
		}));
	},
	preassemble: function() {
		const oz = this.opts, pz = oz.parts, pad = oz.pad, zsurface = oz.depth / 2;
		let i, kind, items, xstep, x, y, p, kwidth, width, height, rows = 0;
		if (oz.breakers)
			oz.switch = oz.switch.concat(this.breakerSwitches());
		for (kind of this.kinds)
			if (oz[kind].length)
				rows += 1;
		height = rows * oz.row;
		y = (height - oz.row) / 2;
		for (kind of this.kinds) {
			items = oz[kind];
			if (!items.length) continue;
			xstep = PW[kind];
			kwidth = xstep * items.length;
			if (!width || kwidth > width)
				width = kwidth;
			x = (xstep - kwidth) / 2;
			for (i = 0; i < items.length; i++) {
				p = CT.merge(items[i], {
					subclass: PC[kind],
					name: kind + i,
					kind: kind,
					panel: this,
					position: [x, y, zsurface]
				});
				if (kind == "button")
					p.color = oz.buttonColor;
				else if (kind == "lever")
					p.color = oz.leverHandleColor;
				pz.push(p);
				x += xstep;
			}
			y -= oz.row;
		}
		pz.push({
			name: "base",
			material: {
				color: oz.baseColor
			},
			boxGeometry: [width + pad, height + pad, oz.depth]
		});
	},
	toggle: function() {
		const ops = this.options();
		if (ops.length == 1)
			return this[ops[0]].toggle();
		CT.modal.choice({
			prompt: "what do you toggle?",
			data: ops.map(op => ({ name: this[op].opts.label || op, op: op })), // (eg a breaker's circuit)
			cb: sel => this[sel.op].toggle()
		});
	},
	options: function() {
		let ops = [], k;
		for (k of this.kinds)
			if (this[k])
				ops = ops.concat(Object.keys(this[k]));
		return ops;
	},
	init: function(opts) {
		this.opts = CT.merge(opts, {
			button: [],
			switch: [],
			lever: [],
			depth: 4,
			row: 4,
			pad: 4,
			baseColor: 0x808080,
			buttonColor: 0xff0000,
			leverHandleColor: 0xff0000
		}, this.opts);
	}
}, zero.core.Appliance);

var PAN = zero.core.Panel, PC = {}, PW = {
	button: 4, switch: 4, lever: 8
}, P = Math.PI, P2 = P / 2, P4 = P / 4;

var testApp = function(variety, template, opts) {
	const zc = zero.core, r = zc.current.room, appy = zc.Appliance;
	return r.attach(CT.merge(opts, {
		subclass: appy[variety],
		template: template
	}));
};

window.testPan = function() {
	const zc = zero.core, r = zc.current.room, appy = zc.Appliance;
	appy.circuit("default").plug(appy.circuit("room"));
	r.attach({
		name: "bulb0",
		circuit: "room",
		subclass: appy.Bulb,
		position: [-20, 0, 0]
	});
	r.attach({
		name: "bulb1",
		circuit: "room",
		subclass: appy.Bulb,
		position: [20, 0, 0]
	});
	r.attach({
		name: "gate0",
		circuit: "room",
		subclass: appy.Gate,
		position: [0, 0, -100]
	});
	return r.attach({
		thing: "Panel",
		button: [{
			appliance: "bulb0", order: 0xff0000
		}, {
			appliance: "bulb0", order: 0x00ff00
		}, {
			appliance: "bulb0", order: 0x0000ff
		}, {
			appliance: "gate0", order: "swing"
		}, {
			appliance: "gate0", order: "slide"
		}, {
			appliance: "gate0", order: "squish"
		}],
		switch: [{circuit: "bulb0"}, {circuit: "bulb1"}],
		lever: [{circuit: "room"}]
	});
};

window.testEl = function() {
	return testApp("Elevator", "templates.one.appliance.elevator.spooky");
};

window.testWaHe = function() {
	return testApp("WaterHeater", "templates.one.appliance.waterheater.rusty");
};

var compy = function(name, screenSaver, program, data, x) {
	const tbase = "templates.one.appliance.computer.";
	return testApp("Computer", tbase + name, {
		name: name,
		data: data,
		program: program,
		screenSaver: screenSaver,
		position: [x || 0, 0, 0]
	});
};

window.testComp = function() {
	compy("tablet", "portal", null, null, -50);
	compy("lcd", "vr");
	compy("crt", "chickens", null, null, 50);
//	compy("lcd", "video", "fzn:up:yohoho"); // werx
//	compy("lcd", "text", "alongword isagreat goodword");
//	compy("crt", "text", "how's it going there?", 50);
};

PAN.Button = PC.button = CT.Class({
	CLASSNAME: "zero.core.Panel.Button",
	toggle: function() {
		const oz = this.opts, zc = zero.core;
		this.sfx(zc.Appliance.audio.button);
		this.adjust("position", "z", -1, true);
		oz.panel.power && zc.current.room[oz.appliance].do(oz.order);
		setTimeout(() => this.adjust("position", "z", 1, true), 1000);
	},
	init: function(opts) {
		this.opts = CT.merge(opts, {
			cylinderGeometry: true,
			rotation: [P2, 0, 0],
			material: {
				color: opts.color
			}
		}, this.opts);
	}
}, zero.core.Thing);

PAN.Flipper = CT.Class({
	CLASSNAME: "zero.core.Panel.Flipper",
	toggle: function() {
		const oz = this.opts, appy = zero.core.Appliance;
		this._off = !this._off;
		this.sfx(appy.audio[this.vlower]);
		this.adjust("rotation", "x", this._off ? P4 : -P4);
		appy.circuit(oz.circuit).flip(!this._off, oz.panel.power);
	},
	// starting off (opts.off)? switch its circuit off to match. sticky: only the first time (this
	// session) - after that, it's as it was left (eg a switch for a circuit in another zone - an
	// elevator's: switched on here, it stays on, over there - see Flipper.stuck)
	onready: function() {
		const oz = this.opts, c = zero.core.Appliance.circuit(oz.circuit), stuck = PAN.Flipper.stuck;
		if (oz.sticky && stuck[oz.circuit]) {
			if (this._off != !c.isOn) {
				this._off = !c.isOn;
				this.adjust("rotation", "x", this._off ? P4 : -P4);
			}
			return;
		}
		if (oz.sticky)
			stuck[oz.circuit] = true;
		this._off && c.flip(false, oz.panel.power);
	},
	init: function(opts) {
		this._off = !!(opts.off || this.opts.off);
		this.opts = CT.merge(opts, {
			circuit: "default",
			rotation: [this._off ? P4 : -P4, 0, 0]
		}, this.opts);
	}
}, zero.core.Thing);

PAN.Flipper.stuck = {}; // sticky switches' circuits, set this session (see Flipper.onready())

PAN.Switch = PC.switch = CT.Class({
	CLASSNAME: "zero.core.Panel.Switch",
	preassemble: function() {
		this.opts.parts.push({
			boxGeometry: [1, 1, 4]
		});
	}
}, PAN.Flipper);

// a breaker (see Panel.breakerSwitches()): a switch for a circuit that may already be off (the
// circuits outlast a zone - a breaker tripped here leaves its circuit off everywhere, till it's
// reset) - so it starts out as its circuit is (not opts.off), and switches it back on with the
// power it's getting (its own - not the panel's)
PAN.Breaker = CT.Class({
	CLASSNAME: "zero.core.Panel.Breaker",
	toggle: function() {
		const c = zero.core.Appliance.circuit(this.opts.circuit);
		this._off = !this._off;
		this.sfx(zero.core.Appliance.audio.switch);
		this.adjust("rotation", "x", this._off ? P4 : -P4);
		c.flip(!this._off, c.power);
	},
	onready: function() {
		const c = zero.core.Appliance.circuit(this.opts.circuit);
		if (this._off != !c.isOn) {
			this._off = !c.isOn;
			this.adjust("rotation", "x", this._off ? P4 : -P4);
		}
	}
}, PAN.Switch);

PAN.Lever = PC.lever = CT.Class({
	CLASSNAME: "zero.core.Panel.Lever",
	preassemble: function() {
		const oz = this.opts;
		oz.parts = oz.parts.concat([{
			boxGeometry: [1, 2, 16],
			position: [-2, 0, 0]
		}, {
			boxGeometry: [1, 2, 16],
			position: [2, 0, 0]
		}, {
			boxGeometry: [6, 2, 1],
			position: [0, 0, 8],
			material: {
				color: oz.color
			}
		}]);
	}
}, PAN.Flipper);