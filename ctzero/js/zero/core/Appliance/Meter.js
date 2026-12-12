zero.core.Appliance.Meter = CT.Class({
	CLASSNAME: "zero.core.Appliance.Meter",
	// a meter wall: a row of old electric meters (along local x, facing +z; position is the row's
	// center - mount it on a wall, at about eye level), one per circuit (meters: circuit names). each
	// is a glass globe on a backplate, its dials (for show) over a disc - turning as fast as its
	// circuit's load (see Circuit.load(): how many powered things it's feeding) - and a stripe on
	// the disc's rim, so you can see it go round. it just reads (it's not plugged in)
	powered: false,
	measure: function() { // (every second - see init()) each meter's circuit's load
		const cz = zero.core.Appliance.circuitry;
		this.loads = this.opts.meters.map(name => cz[name] ? cz[name].load() : 0);
	},
	tick: function(dts) {
		if (!this.isReady() || !this.loads) return;
		const oz = this.opts;
		this.loads.forEach((load, i) => {
			const disc = this["meter" + i] && this["meter" + i].disc;
			load && disc && this.adjust("rotation", "y", load * oz.rate * dts, true, disc.group);
		});
	},
	onremove: function() {
		clearInterval(this._measurer);
		this.unregTicker();
	},
	meter: function(i, x) {
		const oz = this.opts, dials = [];
		for (let d = 0; d < 4; d++)
			dials.push({
				name: "dial" + d,
				cylinderGeometry: [1.6, 1.6, 0.4, 12],
				rotation: [Math.PI / 2, 0, 0],
				position: [-5.4 + d * 3.6, 4, 2.6],
				material: { color: 0xf4f0e4 }
			});
		return {
			name: "meter" + i,
			position: [x, 0, 0],
			parts: [{
				name: "plate",
				boxGeometry: [20, 30, 3],
				material: oz.plate
			}, {
				name: "base", // (the globe's ring)
				cylinderGeometry: [9.5, 9.5, 2, 20],
				rotation: [Math.PI / 2, 0, 0],
				position: [0, 1, 2],
				material: { color: 0x222222, shininess: 50 }
			}, {
				name: "dials",
				parts: dials
			}, {
				name: "disc",
				position: [0, -3, 4],
				parts: [{
					name: "plate",
					cylinderGeometry: [6, 6, 0.5, 24],
					material: { color: 0xc8ccd0, shininess: 90, specular: 0x888888 }
				}, {
					name: "stripe",
					boxGeometry: [1.4, 0.8, 1],
					position: [0, 0, 5.6],
					material: { color: 0x101010 }
				}]
			}, {
				name: "globe",
				halfSphere: 9,
				sphereSegs: 16,
				rotation: [Math.PI / 2, 0, 0],
				position: [0, 1, 3],
				material: { color: 0xddeeff, transparent: true, opacity: 0.25, shininess: 100, specular: 0xffffff }
			}]
		};
	},
	preassemble: function() {
		const oz = this.opts, pz = oz.parts, n = oz.meters.length;
		oz.meters.forEach((name, i) => pz.push(this.meter(i, (i - (n - 1) / 2) * oz.spacing)));
		pz.push({ // the board they're all on
			name: "board",
			boxGeometry: [n * oz.spacing + 10, 44, 2],
			position: [0, 0, -2.5],
			material: oz.board
		});
	},
	init: function(opts) {
		this.opts = CT.merge(opts, {
			meters: ["building"],
			spacing: 28,
			rate: 1.2, // (radians a second, per powered thing)
			plate: { color: 0x6c7074, shininess: 30 },
			board: { color: 0x5a4632 } // (an old plywood backboard)
		}, this.opts);
		this.onReady(() => {
			this.measure();
			this._measurer = setInterval(this.measure, 1000);
			this.regTicker();
		});
	}
}, zero.core.Appliance);
