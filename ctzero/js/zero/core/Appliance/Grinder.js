zero.core.Appliance.Grinder = CT.Class({
	CLASSNAME: "zero.core.Appliance.Grinder",
	// a bench grinder: front faces local +z; NOTE: position is the BASE (the bench's top), not the
	// center - so set y to the surface it's on. a cast-iron base, the motor (along x), a grinding
	// wheel on each end of its shaft (coarse on the left, fine on the right - from the front), each
	// in a guard (open at the front), with a tool rest under it and an eye shield over it. its
	// button (on the base) switches it on and off (powered): the wheels spin up (ramp), and hum -
	// and a metal tool's head (a wrench, a screwdriver, a hammer, a key - see Item.grinds()), put to
	// a spinning wheel, throws a spray of sparks (see grind()) - and a dull one (see Item.isDull() -
	// eg a worn screwdriver) comes away sharp. off (or no power), they spin down
	setPower: function(p) {
		this.power = p;
		this.setMode();
	},
	do: function(order) {
		if (!this.power) return this.log("do(", order, ") aborted - no power!");
		if (order == "toggle") {
			this._on = !this._on;
			this.sound("switch");
			this.setMode();
		}
	},
	running: function() { // (up to speed - near enough)
		return this._speed > this.opts.spin * 0.5;
	},
	// a tool (item - an Item: see Item.grinds()), its head at a wheel: sparks (from that wheel - its
	// front, by the rest) for a moment - if it's spinning. returns true (it's handled, either way)
	grind: function(item) {
		const per = item.person;
		if (!this.running()) {
			per && per.sayone(["it's not running", "i should switch it on", "it's not spinning"]);
			return true;
		}
		const hp = this.group.worldToLocal((item.head || item).position(null, true));
		this._wheel = hp.x < 0 ? 0 : 1;
		this._grinding = this.opts.grindTime;
		this.sound("zap");
		item.isDull && item.isDull() && setTimeout(() => { // (a dull tool: sharp again - see Item.sharpen())
			item.sharpen() && per && per.sayone(["that's better - nice and sharp", "sharp again",
				"that should bite now", "good as new"]);
		}, this.opts.grindTime * 1000);
		return true;
	},
	setMode: function() {
		if (!this.isReady()) return;
		const on = this.power && this._on;
		this.diode.setColor(this.power ? (on ? 0x00ff00 : 0xff0000) : 0x000000);
		this.ambience(on ? "fan" : null);
	},
	tick: function(dts) {
		if (!this.isReady()) return;
		const oz = this.opts, target = (this.power && this._on) ? oz.spin : 0;
		this._speed += (target - this._speed) * Math.min(1, dts * (target ? oz.ramp : oz.ramp / 3)); // (it coasts down)
		this.spindle.group.rotation.x += this._speed * dts; // (the wheels' tops come toward you - down the front)
		this._grinding = this.running() ? Math.max(0, this._grinding - dts) : 0;
		if (this._grinding && Date.now() > (this._sprayed || 0)) {
			const spray = this["spray" + this._wheel];
			spray.isReady() && spray.release(3 + CT.data.random(6), this._origin);
			this._sprayed = Date.now() + 50;
		}
		[0, 1].forEach(i => this["spray" + i].isReady() && this["spray" + i].tick(dts));
	},
	onremove: function() {
		this.unregTicker();
		this.unambient();
		this.unplug();
	},
	preassemble: function() {
		const oz = this.opts, pz = oz.parts, roz = zero.core.current.room.opts,
			M = oz.axle, R = oz.wheelRadius, X = oz.wheelX, W = oz.wheelWidth, G = R + 1.1, P2 = Math.PI / 2,
			shad = { castShadow: roz.shadows, receiveShadow: roz.shadows },
			// a guard's sector (round the x axis - see below): all but its front opening
			ts = oz.opening[0] + oz.opening[1] / 2, tl = 2 * Math.PI - oz.opening[1],
			along = (name, geo, x, mat, extra) => CT.merge(extra, { // a cylinder along x
				name: name,
				cylinderGeometry: geo,
				rotation: [0, 0, P2], // (its angle round the axis: 0 out front, PI/2 up)
				position: [x, 0, 0],
				material: mat
			}, shad);
		pz.push(CT.merge({ // the base: cast iron, bolted to the bench
			name: "base",
			boxGeometry: [24, 3, 13],
			position: [0, 1.5, 0],
			material: oz.paint
		}, shad));
		pz.push(CT.merge({
			name: "neck",
			boxGeometry: [9, 4, 8],
			position: [0, 5, 0],
			material: oz.paint
		}, shad));
		pz.push({ // the motor: its housing, along x, and the bells on its ends
			name: "motor",
			position: [0, M, 0],
			parts: [
				along("housing", [6, 6, 15, 20], 0, oz.paint),
				along("bell0", [6.4, 6.4, 2, 20], -8, oz.paint),
				along("bell1", [6.4, 6.4, 2, 20], 8, oz.paint),
				CT.merge({
					name: "plate", // (its maker's plate)
					boxGeometry: [6, 2.5, 0.3],
					position: [0, 0, 6.05],
					material: { color: 0xb8b2a0, shininess: 80 }
				})
			]
		});
		pz.push({ // the shaft and its wheels (they spin - see tick())
			name: "spindle",
			position: [0, M, 0],
			parts: [
				along("shaft", [0.8, 0.8, 2 * X + W + 2, 8], 0, oz.steel),
				along("wheel0", [R, R, W, 24], -X, oz.coarse, { texture: oz.grit }),
				along("wheel1", [R, R, W, 24], X, oz.fine, { texture: oz.grit }),
				along("flange0", [2.4, 2.4, W + 0.8, 10], -X, oz.steel),
				along("flange1", [2.4, 2.4, W + 0.8, 10], X, oz.steel)
			]
		});
		[-1, 1].forEach((side, i) => {
			pz.push({ // its guard: a shell round the wheel, and a plate over its outer face - open in front
				name: "guard" + i,
				position: [side * X, M, 0],
				parts: [
					along("shell", [G, G, W + 1.6, 20, 1, true, ts, tl], 0,
						CT.merge({ side: THREE.DoubleSide }, oz.paint)),
					along("plate", [G, G, 0.5, 20, 1, false, ts, tl], side * (W / 2 + 1.05), oz.paint)
				]
			});
			pz.push({ // ... its tool rest, under the front (on a bracket)
				name: "rest" + i,
				position: [side * X, M - 3, R + 2.2],
				parts: [{
					name: "ledge",
					boxGeometry: [W + 3, 0.8, 3.5],
					material: oz.steel
				}, {
					name: "bracket",
					boxGeometry: [0.8, 6, 0.8],
					position: [side * (W / 2 + 1.5), -3, -1.5],
					material: oz.steel
				}]
			});
			pz.push({ // ... and its eye shield, over the front
				name: "shield" + i,
				boxGeometry: [W + 4, 3.5, 0.3],
				position: [side * X, M + R + 0.5, R - 1],
				rotation: [-0.6, 0, 0],
				material: { color: 0xc8d8d0, transparent: true, opacity: 0.35, shininess: 100, depthWrite: false }
			});
			pz.push({ // ... and its sparks (see grind()): from the wheel's front, by the rest - out and down
				name: "spray" + i,
				kind: "particles",
				thing: "Particles",
				drip: false, // (bursts - see tick())
				count: 40,
				size: 0.6,
				velocity: [0, -25, 70],
				acceleration: [0, -180, 0],
				velVariance: [25, 25, 30],
				dissolve: 0.45,
				pmat: {
					opacity: 0,
					alphaTest: 0.1,
					shininess: 150,
					color: 0xffc060, // (hot steel: orange-yellow)
					emissive: 0xff7a18,
					transparent: true
				},
				position: [side * X, M - 2, R + 0.5]
			});
		});
		pz.push(CT.merge(oz.controls, { // its button, on the base's front
			thing: "Panel",
			name: "controls",
			position: [3, 4, 8.5],
			baseColor: 0x222222,
			button: [{
				appliance: this.name, order: "toggle"
			}]
		}));
		pz.push({
			name: "diode",
			intensity: 0.15,
			color: 0x000000,
			position: [-6, 1.5, 6.7],
			circuit: oz.circuit,
			diode: true, // (a glowing dot, not a light - see Bulb.diodeParts())
			subclass: zero.core.Appliance.Bulb
		});
	},
	init: function(opts) {
		this.opts = CT.merge(opts, {
			axle: 12, // (the shaft's height, over the base's bottom)
			wheelRadius: 7.5,
			wheelWidth: 2.5,
			wheelX: 13, // (each wheel's, out from the middle)
			opening: [0.15, Math.PI * 0.6], // (each guard's: [its middle's angle - 0, out front - its width])
			spin: 30, // (radians a second, at speed - it'd be a blur: this just reads as fast)
			ramp: 2.5,
			grindTime: 1.2, // (seconds of sparks, a touch)
			paint: { color: 0x56685e, shininess: 30, specular: 0x222222 }, // (hammertone gray-green)
			steel: { color: 0x9a9da0, shininess: 80, specular: 0x555555 },
			coarse: { color: 0x6e6a64, shininess: 5 },
			fine: { color: 0xcfc6b2, shininess: 5 },
			grit: "/maps/one/cement.jpg",
			ambients: ["fan"],
			ambon: false,
			audroot: "zero.core.Appliance"
		}, this.opts);
		this._on = !!this.opts.on;
		this._speed = 0;
		this._grinding = 0;
		this._origin = new THREE.Vector3();
		this.onReady(() => {
			this.setMode();
			this.regTicker();
		});
	}
}, zero.core.Appliance);
