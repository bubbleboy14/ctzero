zero.core.Appliance.Vcr = CT.Class({
	CLASSNAME: "zero.core.Appliance.Vcr",
	// a vcr: a slim box, front faces local +z - a tape slot, a little display, a power diode.
	// position is its center, so set y to whatever it sits on + height / 2. wired to a tv (a
	// computer - opts.screen: its name, else the nearest one: see tv()), it plays a tape's video
	// there (see zero.core.Tape). a tape goes in from a carried one (Item.insert(): thrust it at
	// the vcr) - it plays right away, sticking out of the slot - and stays in (stop and play it
	// again) till it's ejected, back into a free hand (else back on its shelf).
	// orders (do() - eg a panel button): "play", "stop", "eject"
	setPower: function(p) {
		this.power = p;
		p || this.stop();
		this.setMode();
	},
	do: function(order) {
		if (!this.power) return this.log("do(", order, ") aborted - no power!");
		["play", "stop", "eject"].includes(order) && this[order]();
	},
	use: function() { // (eg vu.clix's "use" button)
		const say = phrases => zero.core.current.person.sayone(phrases);
		if (!this.power)
			return say(["it's not on", "the vcr's off", "no power"]);
		if (!this.tape)
			return say(["there's no tape in it", "it's empty", "i need a tape"]);
		CT.modal.choice({
			prompt: "\"" + this.tape.item.name + "\" - " + (this._playing ? "playing" : "stopped"),
			data: [this._playing ? "stop" : "play", "eject"],
			cb: this.do
		});
	},
	// what it's wired to - opts.screen (a computer's name), else the nearest computer
	tv: function() {
		const r = zero.core.current.room, oz = this.opts;
		if (oz.screen && r[oz.screen])
			return r[oz.screen];
		return r.nearKind("computer", this.position(null, true), Infinity);
	},
	// tape: { item (its item opts - name, video, label), home (its shelf) }. false if full
	insert: function(tape) {
		if (this.tape) return false;
		this.tape = tape;
		this.sound("click");
		this.play();
		this.setMode();
		return true;
	},
	play: function() {
		const tv = this.tv();
		if (!this.tape || this._playing) return;
		if (!this.power)
			return this.log("play() aborted - no power!");
		if (!tv)
			return zero.core.current.person.sayone(["it's not hooked up to anything", "where's the tv?"]);
		this._playing = true;
		this._tv = tv;
		tv.video(this.tape.item.video);
		this.setMode();
	},
	stop: function() {
		if (!this._playing) return;
		this._playing = false;
		this._tv && this._tv.isReady() && !this._tv.removed && this._tv.uncur();
		delete this._tv;
		this.setMode();
	},
	// out of the slot - into a free hand (carried: see Person.carry()), else back on its shelf
	eject: function() {
		const tape = this.tape, per = zero.core.current.person, zct = zero.core.Tape;
		if (!tape) return;
		this.stop();
		delete this.tape;
		this.sound("click");
		this.setMode();
		if (!per || per.carry(zct.carriable(tape.item, tape.home)) === undefined)
			zct.home(tape.item, tape.home);
	},
	setMode: function() {
		if (!this.isReady()) return;
		const oz = this.opts, on = this.power;
		this.diode.setColor(on ? (this._playing ? 0x00ff00 : 0xff0000) : 0x000000);
		this.display.material.color.setHex(on ? (this._playing ? oz.playColor : oz.displayColor) : oz.offColor);
		this.display.material.emissive.setHex(on ? (this._playing ? oz.playColor : oz.displayColor) : 0x000000);
		this.cassette[this.tape ? "show" : "hide"]();
	},
	onremove: function() {
		this.stop();
		// (a tape still in it goes back on its shelf - eg we're leaving: see zero.core.Tape.home())
		this.tape && zero.core.Tape.home(this.tape.item, this.tape.home);
		delete this.tape;
		this.unambient();
		this.unplug();
	},
	preassemble: function() {
		const oz = this.opts, pz = oz.parts, roz = zero.core.current.room.opts,
			w = oz.width, h = oz.height, d = oz.depth, front = d / 2;
		pz.push(CT.merge(oz.cabinet, {
			name: "cabinet",
			boxGeometry: [w, h, d],
			castShadow: roz.shadows,
			receiveShadow: roz.shadows
		}));
		pz.push(CT.merge(oz.slot, { // the tape slot (its flap), left of center
			name: "slot",
			boxGeometry: [17, 2.6, 0.4],
			position: [-w / 2 + 12, h * 0.1, front + 0.2],
			material: { color: 0x050505, shininess: 60 }
		}));
		pz.push({ // a tape in the slot - lying flat (16 wide, 9 deep, 2.2 tall), sticking out
			name: "cassette",
			boxGeometry: [16, 2.2, 9],
			position: [-w / 2 + 12, h * 0.1, front + 1.5],
			material: { color: 0x141414, shininess: 40 }
		});
		pz.push({ // the display, right of center
			name: "display",
			planeGeometry: [9, 2.4],
			position: [w / 2 - 10, 2, front + 0.25],
			material: { color: oz.offColor, emissive: 0x000000, shininess: 80 }
		});
		pz.push({
			name: "diode",
			intensity: 0.1,
			color: 0xff0000,
			position: [w / 2 - 3, 2, front + 0.5],
			circuit: this.opts.circuit,
			diode: true, // (a glowing dot, not a light - see Bulb.diodeParts())
			subclass: zero.core.Appliance.Bulb
		});
		pz.push(CT.merge(oz.controls, { // play, stop, eject - under the display (a Panel's sized
			// for a wall: scaled down - 20 x 12 -> 7 x 4.2)
			thing: "Panel",
			name: "controls",
			scale: [0.35, 0.35, 0.35],
			position: [w / 2 - 10, -1.7, front + 0.7],
			button: ["play", "stop", "eject"].map(order => ({
				appliance: this.name, order: order
			}))
		}));
	},
	init: function(opts) {
		this.opts = CT.merge(opts, {
			width: 36, // (~41cm)
			height: 8,
			depth: 22,
			offColor: 0x0a0d0a,
			displayColor: 0x1d5c2c, // (dim green - the clock)
			playColor: 0x3fd06a
		}, this.opts);
		this.onReady(this.setMode);
	}
}, zero.core.Appliance);
