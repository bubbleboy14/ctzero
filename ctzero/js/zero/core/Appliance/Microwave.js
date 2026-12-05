zero.core.Appliance.Microwave = CT.Class({
	CLASSNAME: "zero.core.Appliance.Microwave",
	// countertop microwave, front faces local +z. position is the cabinet's center, so set
	// y to countertop + height / 2. door on the left (hinged on its left edge, swings out
	// 90 degrees around y - same trick as Dryer/Fridge), control strip on the right with a
	// start/stop button (toggle) + status diode. runs for opts.duration seconds, then dings.
	// opening the door stops it. interior light is on while running or open (if powered).
	setPower: function(p) {
		this.power = p;
		if (!p)
			this.stop(true);
		this.setMode();
	},
	do: function(order) {
		if (!this.power) return this.log("do(", order, ") aborted - no power!");
		if (order == "toggle")
			this.toggle();
	},
	toggle: function() {
		if (this._on)
			return this.stop(true);
		if (this._open)
			return this.log("toggle() aborted - door is open!");
		this._on = true;
		this.timer = setTimeout(() => this.stop(), this.opts.duration * 1000);
		this.setMode();
	},
	stop: function(quiet) {
		clearTimeout(this.timer);
		if (!this._on) return;
		this._on = false;
		quiet || this.sound("ding");
		this.setMode();
	},
	setMode: function() {
		if (!this.isReady()) return;
		const oz = this.opts, lit = this.power && (this._on || this._open);
		this.diode.setColor(this.power ? (this._on ? 0x00ff00 : 0xff0000) : 0x000000);
		this.light.setIntensity(lit ? oz.lightIntensity : 0);
		this.light.setActive(!!lit); // (dark isn't enough: a point light casts shadows even at 0 - see Light.setActive())
		this.door.window.setColor(zero.core.util.int2rgb(this.power && this._on ? oz.glowColor : oz.windowColor));
		this.ambience(this.power && this._on ? "microwave" : null);
	},
	open: function(cb) {
		// backslide() calls onboth once when open and again when closed (it auto-closes)
		let ends = 0;
		const oz = this.opts, hw = oz.doorWidth / 2, onboth = () => {
			this.simpleBound();
			if (++ends == 2) {
				this._open = false;
				this.setMode();
			}
		};
		this.stop(true);
		this._open = true;
		this.setMode();
		this.sound("swing");
		this.door.backslide({
			position: { x: this._doorX - hw, z: this._doorZ + hw },
			rotation: { y: -Math.PI / 2 }
		}, onboth, cb);
	},
	onremove: function() {
		clearTimeout(this.timer);
		this.unambient();
		this.unplug();
	},
	preassemble: function() {
		const oz = this.opts, pz = oz.parts, roz = zero.core.current.room.opts,
			w = oz.width, h = oz.height, dt = oz.doorThickness,
			front = oz.depth / 2 - dt, dw = oz.doorWidth, dh = h - 4,
			stripW = w - dw - 4, stripX = w / 2 - stripW / 2 - 1;
		this._doorX = -w / 2 + 2 + dw / 2;
		this._doorZ = front + dt / 2;
		pz.push(CT.merge(oz.cabinet, {
			name: "cabinet",
			boxGeometry: [w, h, oz.depth - dt],
			position: [0, 0, -dt / 2],
			castShadow: roz.shadows,
			receiveShadow: roz.shadows
		}));
		// interior - pale cavity panel just in front of the cabinet face, entirely within
		// the door's closed footprint, so it's hidden until the door opens
		pz.push(CT.merge(oz.interior, {
			name: "interior",
			planeGeometry: [dw - 4, dh - 4],
			position: [this._doorX, 0, front + 0.1],
			material: { color: 0xd8d2bc, shininess: 10 }
		}));
		pz.push({
			name: "light",
			thing: "Light",
			kind: "lighting",
			variety: "point",
			color: 0xfff2c8,
			intensity: 0,
			active: false, // (till it's lit - see setMode())
			position: [this._doorX, h * 0.2, front + 4]
		});
		pz.push(CT.merge(oz.door, {
			name: "door",
			boxGeometry: [dw, dh, dt],
			position: [this._doorX, 0, this._doorZ],
			castShadow: roz.shadows,
			receiveShadow: roz.shadows,
			parts: [{
				name: "window",
				planeGeometry: [dw - 10, dh - 8],
				position: [-2, 0, dt / 2 + 0.05],
				material: { color: oz.windowColor, shininess: 100 }
			}, CT.merge(oz.handle, {
				name: "handle",
				boxGeometry: [2, dh * 0.7, 2],
				position: [dw / 2 - 3, 0, dt / 2 + 1],
				material: { color: 0x999999, shininess: 80 }
			})]
		}));
		pz.push(CT.merge(oz.strip, {
			name: "strip",
			boxGeometry: [stripW, dh, 1],
			position: [stripX, 0, front + 0.5],
			material: { color: 0x222222, shininess: 40 }
		}));
		pz.push(CT.merge(oz.controls, {
			thing: "Panel",
			name: "controls",
			position: [stripX, -h * 0.15, front + 2],
			button: [{
				appliance: this.name, order: "toggle"
			}]
		}));
		pz.push({
			name: "diode",
			intensity: 0.1,
			color: 0xff0000,
			position: [stripX, h * 0.25, front + 2],
			circuit: this.opts.circuit,
			diode: true, // (a glowing dot, not a light - see Bulb.diodeParts())
			subclass: zero.core.Appliance.Bulb
		});
	},
	init: function(opts) {
		this.opts = CT.merge(opts, {
			ambon: false,
			ambients: ["microwave"],
			audroot: "zero.core.Appliance",
			width: 48,
			height: 28,
			depth: 36,
			doorWidth: 32,
			doorThickness: 2,
			duration: 20, // seconds per run
			lightIntensity: 0.1,
			windowColor: 0x111111,
			glowColor: 0x5a4a22
		}, this.opts);
		this.onReady(this.setMode);
	}
}, zero.core.Appliance);
