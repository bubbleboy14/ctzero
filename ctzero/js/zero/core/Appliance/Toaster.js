zero.core.Appliance.Toaster = CT.Class({
	CLASSNAME: "zero.core.Appliance.Toaster",
	// a toaster oven: a little countertop Oven (no cooktop, no burners) - front faces local +z;
	// position is its center, so set y to the surface it's on + height / 2 (its feet included).
	// the cavity (one wire rack, heating elements top and bottom - see Oven.cavity()) is on the
	// left, behind a glass door that drops open (see Oven.open()); a control strip on the right:
	// a dial (just for looks), a lamp (it glows while it's on), and a button (toggle) - it toasts
	// for opts.duration seconds (the elements glowing - see Oven.setMode()), then dings. press it
	// again to stop early. things go in it, on the rack (opts.contents - eg a pizza slice: see
	// Appliance.stow())
	setPower: function(p) {
		this.power = p;
		p || this.stop(true);
		this.setMode();
	},
	do: function(order) {
		if (!this.power) return this.log("do(", order, ") aborted - no power!");
		if (order == "toggle" || order == "bake")
			this._baking ? this.stop() : this.start();
	},
	start: function() {
		this._baking = true;
		this.sound("click");
		this.setMode();
		clearTimeout(this._timer);
		this._timer = setTimeout(() => this.stop(false, true), this.opts.duration * 1000);
	},
	// (quiet: a power cut - no sound; done: its time's up - a ding, not a click)
	stop: function(quiet, done) {
		clearTimeout(this._timer);
		if (!this._baking) return;
		this._baking = false;
		quiet || this.sound(done ? "ding" : "click");
		this.setMode();
	},
	burners: function() { // (none - see Oven.setMode())
		return [];
	},
	onremove: function() {
		clearTimeout(this._timer);
		this.unstow();
		this.unplug();
	},
	preassemble: function() {
		const oz = this.opts, pz = oz.parts, roz = zero.core.current.room.opts, zca = zero.core.Appliance;
		// (fallbacks here, not init() defaults - those would beat a variety template's)
		[zca.Toaster.dims, zca.Oven.dims].forEach(function(dz) {
			for (const k in dz)
				(k in oz) || (oz[k] = dz[k]);
		});
		const w = oz.width, h = oz.height, d = oz.depth, dt = oz.doorThickness, hh = h / 2, f = oz.feet,
			shad = { castShadow: roz.shadows, receiveShadow: roz.shadows },
			front = d / 2 - dt, yb = -hh + f, bh = h - f, by = (yb + hh) / 2,
			dw = w - oz.stripWidth - 2, dx = -w / 2 + 1 + dw / 2, dh = bh - 3,
			cw = dw - 2, cl = dx - cw / 2, cr = dx + cw / 2, zb = -d / 2 + oz.wall, zc = (zb + front) / 2,
			sx = (cr + w / 2) / 2, cab = (name, geo, pos) => pz.push(CT.merge(oz.cabinet, { name: name,
				kind: "cabinet", boxGeometry: geo, position: pos }, shad));
		this._doorZ = front + dt / 2;
		this._doorH = dh;
		this._hingeY = yb + 1.5;
		const cy0 = this._hingeY, cy1 = cy0 + dh;
		// the cabinet: a shell around the cavity - a left wall, a solid right section (behind the
		// controls), a back, a floor and a top - open in front (behind the door)
		cab("left", [cl + w / 2, bh, d - dt], [(cl - w / 2) / 2, by, -dt / 2]);
		cab("right", [w / 2 - cr, bh, d - dt], [sx, by, -dt / 2]);
		cab("back", [cw, bh, oz.wall], [dx, by, -(d - oz.wall) / 2]);
		cab("under", [cw, cy0 - yb, front - zb], [dx, (yb + cy0) / 2, zc]);
		cab("over", [cw, hh - cy1, front - zb], [dx, (cy1 + hh) / 2, zc]);
		// its cavity (Oven.cavity() centers it on x 0 - so it's shifted over, behind the door)
		const n = pz.length;
		this.cavity(cw / 2, cy0, cy1, zb, front, shad);
		pz.slice(n).forEach(p => p.position[0] += dx);
		this._spots.forEach(function(s) { // (and lower - Oven's sit 4 over its rack: for a big
			// oven's things. these are low - eg a slice of pizza, flat on the rack)
			s[0] += dx;
			s[1] -= 2.8;
		});
		pz.push({
			name: "light",
			thing: "Light",
			kind: "lighting",
			variety: "point",
			color: oz.lightColor,
			intensity: 0,
			distance: oz.bakeLightDistance,
			decay: 2,
			shadows: false,
			active: false, // (till it's lit - see Oven.setMode())
			position: [dx, (cy0 + cy1) / 2, zc]
		});
		pz.push({
			name: "door",
			position: [dx, this._hingeY + dh / 2, this._doorZ],
			parts: this.doorParts(dw, dh)
		});
		[-1, 1].forEach(i => [-1, 1].forEach(j => pz.push({ // little rubber feet
			name: "foot" + (i + 1) + (j + 1),
			kind: "foot",
			boxGeometry: [2.5, f, 2.5],
			position: [i * (w / 2 - 3), -hh + f / 2, j * (d / 2 - 3)],
			material: { color: 0x111111, shininess: 10 }
		})));
		// the control strip: a dial (up top), the lamp (under it), the button (low down)
		pz.push(CT.merge(oz.strip, {
			name: "strip",
			boxGeometry: [w / 2 - cr - 1, dh, 1],
			position: [sx, cy0 + dh / 2, front + 0.5],
			material: { color: 0x1a1a1a, shininess: 40 }
		}));
		pz.push({
			name: "dial",
			cylinderGeometry: [2.6, 2.8, 1.6, 16],
			rotation: [Math.PI / 2, 0, 0],
			position: [sx, cy1 - 4, front + 1.8],
			material: { color: 0x222222, shininess: 60 },
			parts: [{
				name: "pointer",
				boxGeometry: [0.5, 0.3, 2.2],
				position: [0, 0.85, -1.1],
				material: { color: 0xdddddd }
			}]
		});
		pz.push({ // (an "element" - so it glows with them: see Oven.elements(), setMode())
			name: "lamp",
			kind: "element",
			sphereGeometry: 0.7,
			sphereSegs: 8,
			position: [sx, cy1 - 8.2, front + 1],
			material: { color: oz.coilColor, shininess: 80 }
		});
		pz.push(CT.merge(oz.controls, {
			thing: "Panel",
			name: "controls",
			position: [sx, cy0 + 4, front + 2],
			baseColor: 0x1a1a1a, // (part of the strip)
			button: [{
				appliance: this.name, order: "toggle"
			}]
		}));
	}
}, zero.core.Appliance.Oven);

// (see preassemble() - the rest: Oven.dims)
zero.core.Appliance.Toaster.dims = {
	width: 40,
	height: 22, // (its feet included)
	depth: 28,
	feet: 1.5,
	wall: 1.5, // the cabinet shell's
	doorThickness: 1.5,
	stripWidth: 10,
	racks: 1,
	rackSpacing: 3,
	duration: 30, // seconds a run
	window: [0.8, 0.62, -0.04],
	handleSize: 1.2,
	contentScale: 0.7, // (things in it - see Appliance.placeItem())
	lightIntensity: 0.08,
	bakeLightIntensity: 0.5,
	bakeLightDistance: 40
};
