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
	open: function(cb) {
		// backslide() calls onboth once when open and again when closed (it auto-closes)
		let ends = 0;
		// (no simpleBound() as it swings: bounds taken with the door out included its whole
		// swing, and you got stuck in it)
		const onboth = () => {
			if (++ends == 2)
				this.lightOff();
		}, target = this.doorTarget();
		this.sound("swing");
		if (this.power) {
			this.light.setActive(true);
			this.light.setIntensity(this.opts.lightIntensity);
		}
		this.door.backslide(target, onboth, cb);
		this.freezer && this.freezer.backslide(target);
	},
	onremove: function() {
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
		const oz = this.opts, pz = oz.parts, roz = zero.core.current.room.opts;
		// (fallbacks here, not init() defaults - those would beat a variety template's, eg "mini")
		for (const k in zero.core.Appliance.Fridge.dims)
			(k in oz) || (oz[k] = zero.core.Appliance.Fridge.dims[k]);
		const w = oz.width, h = oz.height, hh = h / 2, front = oz.depth / 2 - oz.doorThickness,
			gap = 2, fh = oz.freezerHeight, mainH = h - fh - gap * (fh ? 2 : 1), // (fh 0: no freezer)
			iw = w - 4, shelves = [];
		this._doorZ = front + oz.doorThickness / 2;
		pz.push(CT.merge(oz.cabinet, {
			name: "cabinet",
			boxGeometry: [w, h, oz.depth - oz.doorThickness],
			position: [0, 0, -oz.doorThickness / 2],
			castShadow: roz.shadows,
			receiveShadow: roz.shadows
		}));
		// interior - a pale back panel plus shelf edges, just in front of the cabinet face
		// and entirely within the doors' closed footprint, so they're hidden until opened
		// (same idea as the washer/dryer drum disks)
		pz.push(CT.merge(oz.interior, {
			name: "interior",
			planeGeometry: [iw, h - 6],
			position: [0, 0, front + 0.1],
			material: { color: 0xe8eef0, shininess: 20 }
		}));
		[-hh + mainH * 0.3, -hh + mainH * 0.6].concat(fh ? [-hh + mainH + gap] : []).forEach(function(y, i) {
			shelves.push({
				name: "shelf" + i,
				boxGeometry: [iw, 1.5, 2],
				position: [0, y, front + 1],
				material: { color: 0xffffff, transparent: true, opacity: 0.7 }
			});
		});
		shelves.forEach(s => pz.push(s));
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
			position: [0, mainH * 0.4, front + 6]
		});
	},
	init: function(opts) {
		this.opts = CT.merge(opts, {
			ambon: false,
			ambients: ["fridge"],
			audroot: "zero.core.Appliance",
			hinge: "left"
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
