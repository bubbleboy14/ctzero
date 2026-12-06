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
	// (held open while you're at it - see Appliance.swing())
	open: function(cb) {
		const oz = this.opts, hw = oz.doorWidth / 2;
		if (!this.door._swinging) {
			this.stop(true);
			this._open = true;
			this.setMode();
			this.sound("swing");
		}
		this.swing(this.door, {
			position: { x: this._doorX - hw, z: this._doorZ + hw },
			rotation: { y: -Math.PI / 2 }
		}, () => {
			this.simpleBound();
			cb && cb();
		}, () => {
			this.simpleBound();
			this._open = false;
			this.setMode();
		});
	},
	onremove: function() {
		this.unstow();
		clearTimeout(this.timer);
		this.unambient();
		this.unplug();
	},
	preassemble: function() {
		const oz = this.opts, pz = oz.parts, roz = zero.core.current.room.opts,
			shad = { castShadow: roz.shadows, receiveShadow: roz.shadows },
			w = oz.width, h = oz.height, d = oz.depth, dt = oz.doorThickness, t = oz.wall,
			front = d / 2 - dt, dw = oz.doorWidth, dh = h - 4,
			stripW = w - dw - 4, stripX = w / 2 - stripW / 2 - 1;
		this._doorX = -w / 2 + 2 + dw / 2;
		this._doorZ = front + dt / 2;
		// the cavity, behind the door: x +-cw/2 around the door's middle, y +-ch/2, z zb to front
		const cw = dw - 4, ch = h - 2 * t, zb = -d / 2 + t, cd = front - zb, cz = (zb + front) / 2,
			cl = this._doorX - cw / 2, cr = this._doorX + cw / 2,
			cab = (name, geo, pos) => pz.push(CT.merge(oz.cabinet, { name: name, kind: "cabinet",
				boxGeometry: geo, position: pos }, shad));
		// the cabinet: a shell around it - a left wall, a solid right section (behind the controls),
		// a back, a floor and a ceiling - open in front (behind the door)
		cab("left", [cl + w / 2, h, d - dt], [(cl - w / 2) / 2, 0, -dt / 2]);
		cab("right", [w / 2 - cr, h, d - dt], [(cr + w / 2) / 2, 0, -dt / 2]);
		cab("back", [cw, h, t], [this._doorX, 0, -(d - t) / 2]);
		cab("under", [cw, t, cd], [this._doorX, (t - h) / 2, cz]);
		cab("over", [cw, t, cd], [this._doorX, (h - t) / 2, cz]);
		pz.push(CT.merge(oz.interior, { // (inside-out, like the oven's lining)
			name: "lining",
			boxGeometry: [cw - 0.2, ch - 0.2, cd - 0.2], // (just inside the shell: no z-fighting its walls)
			position: [this._doorX, 0, cz],
			material: { color: oz.liningColor, shininess: 10, side: THREE.BackSide }
		}));
		pz.push({ // the turntable - a glass plate on the floor
			name: "turntable",
			cylinderGeometry: [Math.min(cw, cd) * 0.42, Math.min(cw, cd) * 0.42, 0.6, 24],
			position: [this._doorX, -ch / 2 + 0.5, cz],
			material: { color: 0xdde6e8, transparent: true, opacity: 0.5, shininess: 100, depthWrite: false }
		});
		// where contents go (see Appliance.stow()): side by side on the turntable
		this._spots = [[this._doorX - 6, -ch / 2 + 4.8, cz], [this._doorX + 6, -ch / 2 + 4.8, cz]];
		pz.push({
			name: "light",
			thing: "Light",
			kind: "lighting",
			variety: "point",
			color: 0xfff2c8,
			intensity: 0,
			active: false, // (till it's lit - see setMode())
			position: [this._doorX, ch / 2 - 3, cz]
		});
		// the door: a frame (its look: oz.door) around a see-through window - its food, and its glow
		// while it runs - set left of center, a handle on the right
		const ww = dw - 10, wh = dh - 8, wx = -2, lw = (dw - ww) / 2 + wx, rw = (dw - ww) / 2 - wx,
			bar = (name, geo, pos) => CT.merge(oz.door, { name: name, kind: "frame",
				boxGeometry: geo, position: pos }, shad);
		pz.push({
			name: "door",
			position: [this._doorX, 0, this._doorZ],
			parts: [
				bar("frameleft", [lw, dh, dt], [(lw - dw) / 2, 0, 0]),
				bar("frameright", [rw, dh, dt], [(dw - rw) / 2, 0, 0]),
				bar("frametop", [ww, (dh - wh) / 2, dt], [wx, (dh + wh) / 4, 0]),
				bar("framebottom", [ww, (dh - wh) / 2, dt], [wx, -(dh + wh) / 4, 0]),
				{
					name: "window",
					planeGeometry: [ww, wh],
					position: [wx, 0, 0],
					material: { color: oz.windowColor, shininess: 100, transparent: true,
						opacity: oz.windowOpacity, depthWrite: false, side: THREE.DoubleSide }
				}, CT.merge(oz.handle, {
					name: "handle",
					boxGeometry: [2, dh * 0.7, 2],
					position: [dw / 2 - 3, 0, dt / 2 + 1],
					material: { color: 0x999999, shininess: 80 }
				})
			]
		});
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
			windowOpacity: 0.6,
			glowColor: 0x5a4a22,
			wall: 2, // the cabinet shell's thickness
			liningColor: 0xd8d2bc
		}, this.opts);
		this.onReady(this.setMode);
	}
}, zero.core.Appliance);
