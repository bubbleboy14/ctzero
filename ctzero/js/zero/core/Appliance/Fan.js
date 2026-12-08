zero.core.Appliance.Fan = CT.Class({
	CLASSNAME: "zero.core.Appliance.Fan",
	// ceiling-mounted: position is the ceiling attachment point; everything hangs down (-y)
	// from there. ownCircuit (like Bulb) means a panel switch on circuit "fanN" runs it.
	// rotor eases toward its target speed (opts.speed when powered, 0 otherwise) rather
	// than snapping, so it spins up and coasts down like a real fan. globe (a light kit - true,
	// or { radius, color, intensity, distance, decay }): a frosted globe under the blades (Bulb's
	// globe lamp - see zero.core.Appliance.Bulb.lamps), with a light in it, on the same circuit
	// (the same switch) as the fan - see lightUp()
	setPower: function(p) {
		if (this.power != p)
			this.sound("click");
		this.power = p;
		this.ambience(p ? "fan" : null);
		this.lightUp();
	},
	globeOpts: function() {
		const g = this.opts.globe;
		return g && CT.merge((typeof g == "object") ? g : {}, {
			radius: 7,
			color: 0xfff2d8, // (warm white)
			intensity: 0.5,
			distance: 500,
			decay: 2
		});
	},
	// the globe glowing and its light on (or neither), per power
	lightUp: function() {
		const g = this.globeOpts(), kit = this.kit, light = this.light;
		if (!g || !kit || !kit.globe || !light) return;
		if (!kit.globe.isReady()) // (eg plugged in before it's built)
			return kit.globe.onReady(this.lightUp);
		if (!light.isReady())
			return light.onReady(this.lightUp);
		const on = !!this.power;
		light.setIntensity(on ? g.intensity : 0);
		light.setActive(on);
		this.glowz.forEach(gl => { // (see Bulb.setIntensity())
			const mat = kit[gl.name] && kit[gl.name].material;
			mat && mat.emissive && mat.emissive.setHex(on ? gl.on : gl.off || 0);
		});
	},
	tick: function(dts) {
		if (!this.rotor || !this.isReady()) return;
		const oz = this.opts, target = this.power ? oz.speed : 0;
		this.spin += (target - this.spin) * Math.min(1, dts * oz.spinup);
		if (Math.abs(this.spin) < 0.001)
			this.spin = 0;
		this.spin && this.adjust("rotation", "y", this.spin * dts, true, this.rotor.group);
	},
	onremove: function() {
		this.unregTicker();
		this.unambient();
		this.unplug();
	},
	preassemble: function() {
		const oz = this.opts, roz = zero.core.current.room.opts,
			rod = oz.rodLength, motorY = -rod - oz.motorHeight / 2,
			bladeY = -rod - oz.motorHeight, blades = [];
		// each blade hangs off its own "arm" (rotated around y into place) so that the
		// blade's pitch can be applied around its own long axis (local x) - a single
		// Euler [pitch, angle, 0] would tilt around the world x axis instead
		for (let i = 0; i < oz.blades; i++) {
			blades.push({
				name: "arm" + i,
				rotation: [0, i * 2 * Math.PI / oz.blades, 0],
				parts: [CT.merge(oz.blade, {
					name: "blade" + i,
					boxGeometry: [oz.bladeLength, 1, oz.bladeWidth],
					position: [oz.bladeLength / 2 + oz.hubRadius, 0, 0],
					rotation: [oz.pitch, 0, 0],
					castShadow: roz.shadows,
					receiveShadow: roz.shadows
				})]
			});
		}
		oz.parts.push(CT.merge(oz.canopy, {
			name: "canopy",
			cylinderGeometry: [oz.hubRadius * 0.8, oz.hubRadius * 0.5, 4],
			position: [0, -2, 0]
		}));
		oz.parts.push(CT.merge(oz.rod, {
			name: "rod",
			cylinderGeometry: [1, 1, rod],
			position: [0, -rod / 2, 0]
		}));
		oz.parts.push(CT.merge(oz.motor, {
			name: "motor",
			cylinderGeometry: [oz.hubRadius, oz.hubRadius * 0.9, oz.motorHeight, 16],
			position: [0, motorY, 0],
			castShadow: roz.shadows
		}));
		oz.parts.push({
			name: "rotor",
			position: [0, bladeY, 0],
			parts: blades
		});
		const g = this.globeOpts();
		if (!g) return;
		const gy = bladeY - g.radius * 0.6; // (its top tucked up under the blades' hub)
		const lamp = zero.core.Appliance.Bulb.lamps.globe({ radius: g.radius, glow: g.color, hang: false });
		this.glowz = lamp.glows;
		oz.parts.push({
			name: "kit",
			position: [0, gy, 0],
			parts: lamp.parts
		});
		oz.parts.push({
			name: "light",
			thing: "Light",
			kind: "lighting",
			variety: "point",
			color: g.color,
			intensity: 0,
			distance: g.distance,
			decay: g.decay,
			shadows: false,
			active: false, // (till it's on - see lightUp())
			position: [0, gy - g.radius, 0]
		});
	},
	init: function(opts) {
		this.opts = CT.merge(opts, {
			ownCircuit: true,
			ambon: false,
			ambients: ["fan"],
			audroot: "zero.core.Appliance",
			blades: 5,
			bladeLength: 50,
			bladeWidth: 12,
			hubRadius: 7,
			motorHeight: 8,
			rodLength: 20,
			pitch: 0.15,
			speed: 8, // radians/sec at full power
			spinup: 0.6 // easing rate toward target speed
		}, this.opts); // defaults before this.opts - Thing's (ambients[], audroot, ambon) are already in there
		this.spin = 0;
		this.onReady(this.regTicker);
		this.onReady(this.lightUp);
	}
}, zero.core.Appliance);
