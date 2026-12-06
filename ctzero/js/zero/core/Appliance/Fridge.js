zero.core.Appliance.Fridge = CT.Class({
	CLASSNAME: "zero.core.Appliance.Fridge",
	// top-freezer fridge, front faces local +z. position is the cabinet's center, so set
	// y to floor + height / 2. both doors hinge on the same side (opts.hinge: "left" or
	// "right", from the front) and swing out 90 degrees around y - same translate+rotate
	// trick as zero.core.Appliance.Dryer's door (and Gate's "swing" slider): rotate the
	// box-centered door, then shift its center so the hinge edge stays put
	setPower: function(p) {
		this.power = p;
		this.ambience(p ? "fridge" : null);
		p || !this.light || this.lightOff();
	},
	lightOff: function() { // (inactive, not just dark: a point light casts shadows even at 0 - see Light.setActive())
		this.light.setIntensity(0);
		this.light.setActive(false);
	},
	doorTarget: function() {
		const oz = this.opts, side = oz.hinge == "right" ? 1 : -1, hw = oz.width / 2;
		return {
			position: { x: side * hw, z: this._doorZ + hw },
			rotation: { y: side * Math.PI / 2 }
		};
	},
	// (held open while you're at it - see Appliance.swing())
	open: function(cb) {
		const target = this.doorTarget();
		if (!this.door._swinging) {
			this.sound("swing");
			if (this.power) {
				this.light.setActive(true);
				this.light.setIntensity(this.opts.lightIntensity);
			}
		}
		// (no simpleBound() as it swings: bounds taken with the door out included its whole
		// swing, and you got stuck in it)
		this.swing(this.door, target, cb, this.lightOff);
		this.freezer && this.swing(this.freezer, target);
	},
	onremove: function() {
		this.unstow();
		this.unambient();
		this.unplug();
	},
	doorPart: function(name, height, y) {
		const oz = this.opts, roz = zero.core.current.room.opts,
			hside = oz.hinge == "right" ? -1 : 1; // handle goes on the side away from the hinge
		return CT.merge(oz[name], {
			name: name,
			boxGeometry: [oz.width, height, oz.doorThickness],
			position: [0, y, this._doorZ],
			castShadow: roz.shadows,
			receiveShadow: roz.shadows,
			parts: [CT.merge(oz.handle, {
				name: name + "handle",
				boxGeometry: [2, height * 0.5, 2],
				position: [hside * (oz.width / 2 - 5), 0, oz.doorThickness / 2 + 2],
				material: { color: 0x999999, shininess: 80 }
			})]
		});
	},
	preassemble: function() {
		const oz = this.opts, pz = oz.parts, roz = zero.core.current.room.opts,
			shad = { castShadow: roz.shadows, receiveShadow: roz.shadows };
		// (fallbacks here, not init() defaults - those would beat a variety template's, eg "mini")
		for (const k in zero.core.Appliance.Fridge.dims)
			(k in oz) || (oz[k] = zero.core.Appliance.Fridge.dims[k]);
		const w = oz.width, h = oz.height, hh = h / 2, d = oz.depth, dt = oz.doorThickness,
			front = d / 2 - dt, t = oz.wall, gap = 2, fh = oz.freezerHeight,
			mainH = h - fh - gap * (fh ? 2 : 1), // (fh 0: no freezer)
			iw = w - 2 * t, zb = -d / 2 + t, cd = front - zb, cz = (zb + front) / 2,
			split = -hh + gap + mainH, // (between the doors - fh 0: the top)
			main = [-hh + t, fh ? split - t / 2 : hh - t], // (the compartments' floors and ceilings)
			freezer = fh && [split + t / 2, hh - t],
			cab = (name, geo, pos) => pz.push(CT.merge(oz.cabinet, { name: name, kind: "cabinet",
				boxGeometry: geo, position: pos }, shad));
		this._doorZ = front + dt / 2;
		// the cabinet: a shell around the compartments - walls, back, bottom, top, and (with a
		// freezer) a divider - its front open (behind the doors)
		cab("left", [t, h, d - dt], [-(w - t) / 2, 0, -dt / 2]);
		cab("right", [t, h, d - dt], [(w - t) / 2, 0, -dt / 2]);
		cab("back", [iw, h, t], [0, 0, -(d - t) / 2]);
		cab("under", [iw, t, cd], [0, -hh + t / 2, cz]);
		cab("over", [iw, t, cd], [0, hh - t / 2, cz]);
		fh && cab("divider", [iw, t, cd], [0, split, cz]);
		// (spots by area - "main", "freezer": see Appliance.stowAreas())
		this._spots = this.compartment("main", iw, main[0], main[1], zb, front, [0.33, 0.62]);
		this._areas = { main: this._spots.map((s, i) => i) };
		if (fh) {
			const fspots = this.compartment("freezer", iw, freezer[0], freezer[1], zb, front, []);
			this._areas.freezer = fspots.map((s, i) => this._spots.length + i);
			this._spots = this._spots.concat(fspots);
		}
		pz.push(this.doorPart("door", mainH, -hh + gap + mainH / 2));
		fh && pz.push(this.doorPart("freezer", fh, hh - gap - fh / 2));
		pz.push({
			name: "light",
			thing: "Light",
			kind: "lighting",
			variety: "point",
			color: 0xeef6ff,
			intensity: 0,
			active: false, // (till the door opens - see open())
			position: [0, main[1] - 4, cz]
		});
	},
	// a compartment: x +-iw/2, y y0 to y1, z zb to zf - a pale lining (inside-out, like the
	// oven's), and glass shelves at shelves (fractions of its height). returns where its
	// contents go (see Appliance.stow()): left and right, on its floor and each shelf
	compartment: function(name, iw, y0, y1, zb, zf, shelves) {
		const pz = this.opts.parts, ch = y1 - y0, cd = zf - zb, cz = (zb + zf) / 2, spots = [],
			spot = y => spots.push([-iw / 4, y + 4, cz], [iw / 4, y + 4, cz]);
		pz.push(CT.merge(this.opts.interior, {
			name: name + "lining",
			boxGeometry: [iw - 0.2, ch - 0.2, cd - 0.2], // (just inside the shell: no z-fighting its walls)
			position: [0, (y0 + y1) / 2, cz],
			material: { color: this.opts.liningColor, shininess: 20, side: THREE.BackSide }
		}));
		spot(y0);
		shelves.forEach(function(k, i) {
			const y = y0 + ch * k;
			pz.push({ // frosted glass (a pale blue-gray, mostly opaque - clear glass vanished against
				// the lining), with a solid trim along its front edge
				name: name + "shelf" + i,
				kind: "shelf",
				boxGeometry: [iw - 1, 1, cd - 2],
				position: [0, y, cz],
				material: { color: 0xc9dbe2, transparent: true, opacity: 0.75, shininess: 90, specular: 0x666666, depthWrite: false },
				parts: [{
					name: name + "shelf" + i + "trim",
					boxGeometry: [iw - 1, 1.6, 1],
					position: [0, 0, (cd - 2) / 2 - 0.5],
					material: { color: 0x9fb0b6, shininess: 60 }
				}]
			});
			spot(y + 0.5);
		});
		return spots;
	},
	init: function(opts) {
		this.opts = CT.merge(opts, {
			ambon: false,
			ambients: ["fridge"],
			audroot: "zero.core.Appliance",
			hinge: "left",
			wall: 3, // the cabinet shell's thickness
			liningColor: 0xe8eef0
		}, this.opts);
	}
}, zero.core.Appliance);

// (see preassemble()) - freezerHeight 0: one door, no freezer (eg the "mini" variety)
zero.core.Appliance.Fridge.dims = {
	width: 66,
	height: 170,
	depth: 65,
	doorThickness: 5,
	freezerHeight: 48,
	lightIntensity: 0.15
};
