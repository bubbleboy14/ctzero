zero.core.Appliance.HotTub = CT.Class({
	CLASSNAME: "zero.core.Appliance.HotTub",
	// a hot tub - a Sink with a hottub style, but always full (to its waterline, while its main's open): its control
	// (a lit button on the rim's control panel - see HotTub.Button) runs the jets - bubbles all over, a bubbling
	// sound, more steam. hot or cold with its water heater (see Appliance.hotwater() - steams whenever it's hot, jets
	// or not; "feel the water"). a cedar skirt, an acrylic shell with benches round the inside, a lip all round, a
	// step up at the front, underwater lights. front faces local +z (the step). like Sink, position is the BASE
	defaultStyle: "hottub",
	styles: {
		hottub: {
			defaults: {
				length: 190, // (left to right - ~2.2m)
				width: 190,
				rimHeight: 88, // (~1m)
				basinDepth: 78,
				wallThickness: 8,
				benchHeight: 40, // (off the shell's floor)
				benchDepth: 36,
				poolRise: 64, // (the waterline: a hand below the lip)
				fillTime: 60,
				drainTime: 60,
				poolColor: 0x3fa8c8,
				spoutLength: 2, // (a jet's nozzle - Sink's spout, in the shell's back wall)
				faucetHeight: 0,
				skirt: { material: { color: 0x9a6a44, shininess: 18, specular: 0x221a12 } }, // (cedar)
				slat: { material: { color: 0x7d5232, shininess: 10 } },
				shell: { material: { color: 0xdfe9ee, shininess: 110, specular: 0x777777, emissive: 0x0b2a36 } }, // (lit from under the water)
				lip: { material: { color: 0x4a4e52, shininess: 60, specular: 0x333333 } },
				panel: { material: { color: 0x1c1e22, shininess: 90, specular: 0x444444 } },
				light: { material: { color: 0x9fe6ff, emissive: 0x3fb8e8 } }
			},
			build: function(d, pz, shad, P2) {
				const L = d.length, hl = L / 2, W = d.width, hw = W / 2, t = d.wallThickness, top = d.rimHeight,
					bot = top - d.basinDepth, wy = bot + d.basinDepth / 2, il = hl - t, iw = hw - t,
					bh = d.benchHeight, bd = d.benchDepth,
					box = (name, base, dims, pos, extra) => pz.push(CT.merge(extra, d[base], { name: name, boxGeometry: dims, position: pos }, shad));
				// the skirt (solid up to the shell's floor - and its walls, outside), slats down its sides
				box("skirtbase", "skirt", [L, bot, W], [0, bot / 2, 0]);
				box("wallfront", "skirt", [L, d.basinDepth, t], [0, wy, hw - t / 2]);
				box("wallback", "skirt", [L, d.basinDepth, t], [0, wy, -hw + t / 2]);
				box("wallleft", "skirt", [t, d.basinDepth, W - t * 2], [hl - t / 2, wy, 0]);
				box("wallright", "skirt", [t, d.basinDepth, W - t * 2], [-hl + t / 2, wy, 0]);
				for (let i = 1; i < 12; i++) { // (the boards' seams: front and back, then the ends)
					const x = -hl + i * L / 12, z = -hw + i * W / 12;
					box("slatf" + i, "slat", [0.8, top - 6, 0.6], [x, (top - 6) / 2 + 2, hw + 0.2]);
					box("slatb" + i, "slat", [0.8, top - 6, 0.6], [x, (top - 6) / 2 + 2, -hw - 0.2]);
					box("slatl" + i, "slat", [0.6, top - 6, 0.8], [hl + 0.2, (top - 6) / 2 + 2, z]);
					box("slatr" + i, "slat", [0.6, top - 6, 0.8], [-hl - 0.2, (top - 6) / 2 + 2, z]);
				}
				box("kick", "slat", [L + 1, 4, W + 1], [0, 2, 0]); // (a dark band at the floor)
				// the shell: its floor, its walls' insides, benches round three sides (a lounger's, deeper, along the back)
				box("shellfloor", "shell", [il * 2, 1, iw * 2], [0, bot + 0.5, 0]);
				box("shellfront", "shell", [il * 2, d.basinDepth, 1], [0, wy, iw - 0.5]);
				box("shellback", "shell", [il * 2, d.basinDepth, 1], [0, wy, -iw + 0.5]);
				box("shellleft", "shell", [1, d.basinDepth, iw * 2], [il - 0.5, wy, 0]);
				box("shellright", "shell", [1, d.basinDepth, iw * 2], [-il + 0.5, wy, 0]);
				box("benchback", "shell", [il * 2, bh, bd + 10], [0, bot + bh / 2, -iw + (bd + 10) / 2]);
				box("benchleft", "shell", [bd, bh, iw * 2 - bd - 10], [il - bd / 2, bot + bh / 2, (bd + 10) / 2]);
				box("benchright", "shell", [bd, bh, iw * 2 - bd - 10], [-il + bd / 2, bot + bh / 2, (bd + 10) / 2]);
				// the lip: all round, over the walls - a control panel on it, front right; a step up, in front
				box("lipfront", "lip", [L + 4, 3, t + 4], [0, top + 1.5, hw - t / 2]);
				box("lipback", "lip", [L + 4, 3, t + 4], [0, top + 1.5, -hw + t / 2]);
				box("lipleft", "lip", [t + 4, 3, W - t * 2], [hl - t / 2, top + 1.5, 0]);
				box("lipright", "lip", [t + 4, 3, W - t * 2], [-hl + t / 2, top + 1.5, 0]);
				box("panel", "panel", [22, 2, 9], [hl - 30, top + 3.6, hw - t / 2]);
				box("display", "light", [8, 0.4, 3.5], [hl - 36, top + 4.7, hw - t / 2]);
				pz[pz.length - 1].material = { color: 0x1a3a2a, emissive: 0x2fa060 };
				box("step", "skirt", [90, 28, 40], [0, 14, hw + 20]);
				box("steptop", "lip", [92, 2, 42], [0, 29, hw + 20]);
				// underwater lights: one in each wall, under the benches' tops
				[[0, iw - 1.2, 0], [0, -iw + bd + 11.2, 0], [il - bd - 1.2, 0, P2], [-il + bd + 1.2, 0, P2]].forEach(([x, z, r], i) => pz.push(CT.merge(d.light, {
					name: "glow" + i,
					cylinderGeometry: [4, 4, 0.8, 16],
					position: [x, bot + bh * 0.55, z],
					rotation: [P2, r, 0]
				})));
				return {
					bot: bot + 1, bx: 0, bz: 0, noFaucet: true,
					deckTop: top, deckX: 0, deckZ: -iw + 1, faucetYaw: 0, spoutY: bot + bh + 12, // (the spout: a jet, low in the back wall)
					leverAt: [hl - 22, top + 4.6, hw - t / 2], leverRotation: [0, 0, 0],
					pool: { planeGeometry: [il * 2 * 0.99, iw * 2 * 0.99] },
					after: (pz, d) => zero.core.Appliance.HotTub.after(pz, d),
				};
			}
		}
	},
	// always full (while its main's open): the jets, on and off - not the water
	setFlow: function() {
		this._flow = this._on && this.watered(); // (the jets)
		this.stream.material.opacity = 0;
		this.ambience(this._flow ? "bubbles" : null); // (churning, bubbling)
		this.controls && this.controls.light && this.controls.light(this._flow);
	},
	toggle: function() {
		this._on = !this._on;
		this.setFlow();
		this.sound("click");
		this._on && !this.watered() && zero.core.current.person && zero.core.current.person.sayone(["the jets cough - nothing. the water's off", "nothing - the water must be off"]);
		return this._on;
	},
	feel: function() { // (a hand in the water - not under a tap)
		const per = zero.core.current.person;
		if (!this.watered() && this._level < 1)
			return per && per.sayone(["it's empty - is the water off?", "no water in it - the water's off somewhere"]);
		zero.core.Appliance.feels(this.hotness(), [
			["brr - ice cold. it's a cold plunge now", "freezing! no hot water", "cold - nobody's getting in that"],
			["lukewarm - a bath gone cold", "barely warm. is the water heater off?", "tepid. it's cooling off"],
			["warm - nice, not hot", "warm enough to get in", "it's warm"],
			["ahh - hot!", "perfect - nice and hot", "steaming hot - get in"]]);
	},
	steam: function(dts) { // (hot: steam off its surface, jets or not - more with them, bubbles too)
		const st = this.steamer, bb = this.bubbler;
		if (!st || !st.isReady()) return;
		st.tick(dts);
		bb && bb.isReady() && bb.tick(dts);
		if ((this._steamed = (this._steamed || 0) + dts) < 0.4) return;
		this._steamed = 0;
		const h = this.hotness(), sp = this._span, at = v => v.set((Math.random() - 0.5) * sp[0], this._poolY + this._level + 1, (Math.random() - 0.5) * sp[1]);
		if (this._level > 1 && h > 0.45)
			for (let i = (this._flow ? 4 : 2); i; i--)
				st.release(Math.round(1 + 3 * (h - 0.45) / 0.55), at(this._here));
		if (this._flow && bb && bb.isReady())
			for (let i = 0; i < 10; i++)
				bb.release(2, at(this._here));
	},
	tick: function(dts) { // (its level: up to the waterline while watered - else, slowly, down)
		if (!this.pool || !this.isReady()) return;
		this.steam(dts);
		const rise = this._poolRise, target = this.watered() ? rise : 0;
		if (this._flow) // (the surface: churned)
			this.pool.adjust("position", "y", this._poolY + this._level + Math.sin(Date.now() / 90) * 0.35);
		if (this._level == target) return;
		this._level = (this._level < target) ? Math.min(target, this._level + dts * rise / this._fillTime) : Math.max(target, this._level - dts * rise / this._drainTime);
		this.pool.adjust("position", "y", this._poolY + this._level);
		this.pool.material.opacity = 0.72 * Math.min(1, this._level / (rise * 0.1));
	},
	init: function(opts) {
		this.opts = CT.merge(opts, {
			ambients: ["bubbles"],
			steaminess: 1
		}, this.opts);
		const d = this.opts, il = (d.length || 190) / 2 - (d.wallThickness || 8), iw = (d.width || 190) / 2 - (d.wallThickness || 8);
		this._span = [il * 1.8, iw * 1.8]; // (where steam and bubbles come up - see steam())
		this.onReady(() => {
			this._level = this.watered() ? this._poolRise : 0; // (it's already full)
			this.pool.adjust("position", "y", this._poolY + this._level);
			this.pool.material.opacity = this._level ? 0.72 : 0;
		});
	}
}, zero.core.Appliance.Sink);

// the jets' button: a round, lit one on the control panel - lit while they run (toggle() - vu.clix's togglable flow)
zero.core.Appliance.HotTub.Button = CT.Class({
	CLASSNAME: "zero.core.Appliance.HotTub.Button",
	toggle: function() {
		this.opts.sink.toggle();
	},
	light: function(on) {
		const m = this.button && this.button.material;
		if (!m) return;
		m.emissive.setHex(on ? 0x40c0ff : 0x0a1a22);
		m.needsUpdate = true;
	},
	preassemble: function() {
		this.opts.parts.push({
			name: "button",
			cylinderGeometry: [2.2, 2.2, 1.2, 20],
			position: [0, 0.6, 0],
			material: { color: 0x9fd8f0, emissive: 0x0a1a22, shininess: 120 }
		}, {
			name: "bezel",
			torusGeometry: [2.4, 0.4, 8, 24],
			position: [0, 0.4, 0],
			rotation: [Math.PI / 2, 0, 0],
			material: { color: 0xcccccc, shininess: 120 }
		});
	}
}, zero.core.Thing);

// (its layout's after() - see Sink.preassemble(): the shared bits, made its own)
zero.core.Appliance.HotTub.after = function(pz, d) {
	pz.filter(p => p.name == "steamer").forEach(p => { // (released all over the surface - see steam())
		p.position = [0, 0, 0];
		p.count = 60;
		p.size = 3;
		p.sizeVariance = 3;
		p.velVariance = [4, 3, 4];
		p.opacity = 0.16;
		p.pmat = CT.merge({ emissive: 0x6c767c }, p.pmat); // (its own light: else, in a dim room, over lit water, it's a brown smudge)
	});
	pz.push({ // the jets' bubbles - churning up white, all over
		name: "bubbler",
		kind: "particles",
		thing: "Particles",
		position: [0, 0, 0],
		drip: false,
		count: 80,
		size: 0.9,
		sizeVariance: 1.2,
		velocity: [0, 5, 0],
		velVariance: [5, 3, 5],
		opacity: 0.7,
		dissolve: 1.4,
		pmat: { opacity: 0, alphaTest: 0.02, color: 0xffffff, emissive: 0x9aa8ae, transparent: true, depthWrite: false }
	});
	pz.filter(p => p.name == "controls").forEach(p => p.subclass = zero.core.Appliance.HotTub.Button);
	pz.filter(p => p.name == "pool").forEach(p => p.material.emissive = 0x0e3a4a); // (lit from under)
};
