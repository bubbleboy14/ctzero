zero.core.Appliance.Gym = CT.Class({
	CLASSNAME: "zero.core.Appliance.Gym",
	powered: false,
	// gym equipment (a fixture - see zero.core.Appliance.Gym.kinds): opts.variety - "bench" (a flat bench under a
	// loaded barbell, on its rack), "dumbbells" (a two-tier rack of them), "treadmill", "bike" (a stationary one), "bag"
	// (a heavy bag, on a chain from the ceiling: NOTE its position is where it hangs from - the ceiling - and opts.drop
	// how far down the bag's top is), "mat" (black rubber flooring). front faces local +z (a treadmill's and a bike's
	// rider faces -z: their consoles' end); position is its BASE (floor level) - but a bag's. its own buttons (see
	// buttons()): have a go (the bag swings, punched)
	buttons: function() { // (see vu.clix.register())
		const per = zero.core.current.person, go = zero.core.Appliance.Gym.goes[this.opts.variety];
		return go ? [CT.dom.button(go.label, () => per.touch(this, () => this.go()))] : [];
	},
	go: function() {
		const per = zero.core.current.person, go = zero.core.Appliance.Gym.goes[this.opts.variety];
		if (this.opts.variety == "bag") { // (a punch: it swings away - and back)
			this._swing = (this._swing || 0) + 0.35;
			per && per.sfx && per.sfx("thud");
		} else
			this.sound("click");
		per && per.sayone(go.say);
	},
	tick: function(dts) {
		if (!this.isReady() || !this.hanger) return;
		// (a bag: swinging - a damped pendulum, its top at the ceiling)
		this._t = (this._t || 0) + dts;
		this._swing = (this._swing || 0) * Math.max(0, 1 - dts * 0.5);
		this.hanger.group.rotation.x = this._swing * Math.sin(this._t * 2.6);
		this.hanger.group.rotation.z = this._swing * 0.3 * Math.sin(this._t * 2.1 + 1);
	},
	onremove: function() {
		this.unregTicker();
		this.unambient();
	},
	preassemble: function() {
		const oz = this.opts, build = zero.core.Appliance.Gym.kinds[oz.variety],
			roz = zero.core.current.room.opts;
		build && build.call(this, oz, oz.parts, { castShadow: roz.shadows, receiveShadow: roz.shadows });
	},
	init: function(opts) {
		this.opts = CT.merge(opts, {
			variety: "mat",
			chrome: { color: 0xd4d8dc, shininess: 120, specular: 0xffffff },
			steel: { color: 0x2c2e30, shininess: 60, specular: 0x555555 }, // (black powder-coat)
			rubber: { color: 0x1a1a1c, shininess: 8 },
			pad: { color: 0x4a1418, shininess: 35, specular: 0x332222 }, // (oxblood vinyl - it's a fancy gym)
			audroot: "zero.core.Appliance"
		}, this.opts);
		this.opts.variety == "bag" && this.onReady(this.regTicker);
	}
}, zero.core.Appliance);

// (a go on it - see buttons(): its label, what you say)
zero.core.Appliance.Gym.goes = {
	bench: { label: "bench press", say: ["nnngh... one!", "do you even lift? ...apparently not", "spot me? anyone?",
		"that's all the plates, isn't it", "*clank* - that's enough for today"] },
	dumbbells: { label: "do some curls", say: ["one... two... three...", "feel the burn", "gun show's open",
		"these are heavier than they look"] },
	treadmill: { label: "go for a run", say: ["*huff* *huff*", "running nowhere - classic", "mile one... of ten",
		"great view of the jail from up here"] },
	bike: { label: "ride it", say: ["pedal pedal pedal", "going nowhere fast", "tour de basement"] },
	bag: { label: "punch it", say: ["hyah!", "pow!", "float like a butterfly...", "take that!", "ow - my knuckles"] }
};

// the builders (oz: its opts, pz: its parts, shad: cast/receive shadows), by variety
zero.core.Appliance.Gym.kinds = (function() {
	const P = Math.PI, P2 = P / 2, box = (name, dims, pos, mat, extra) => CT.merge(extra, {
		name: name, boxGeometry: dims, position: pos, material: mat
	}), cyl = (name, r, len, pos, rot, mat, segs) => ({
		name: name, cylinderGeometry: [r, r, len, segs || 12], position: pos, rotation: rot || [0, 0, 0], material: mat
	}), plate = (name, r, x, y, z, mat) => cyl(name, r, 3.5, [x, y, z], [0, 0, P2], mat, 20);
	return {
		mat: function(oz, pz, shad) { // a square of black rubber flooring
			pz.push(box("rubber", [oz.width || 120, 1.5, oz.depth || 120], [0, 0.75, 0], oz.rubber, { receiveShadow: shad.receiveShadow }));
		},
		bench: function(oz, pz, shad) { // a flat bench (along z), its head under a barbell on a rack (at -z)
			pz.push(box("pad", [30, 7, 110], [0, 41, 10], oz.pad, shad),
				box("rail", [8, 4, 104], [0, 35.5, 10], oz.steel),
				box("leg0", [36, 34, 5], [0, 17, -38], oz.steel),
				box("leg1", [36, 34, 5], [0, 17, 58], oz.steel));
			[-1, 1].forEach((s, i) => pz.push( // the rack: two uprights, their j-hooks
				box("post" + i, [5, 112, 5], [s * 52, 56, -48], oz.steel, shad),
				box("foot" + i, [8, 4, 40], [s * 52, 2, -48], oz.steel),
				box("hook" + i, [5, 5, 9], [s * 52, 100, -43], oz.chrome)));
			const y = 106, bar = [cyl("shaft", 1.3, 190, [0, 0, 0], [0, 0, P2], oz.chrome)];
			[-1, 1].forEach((s, i) => bar.push( // two plates a side (a big one, a smaller one), collars
				plate("plate" + i + "a", 22, s * 72, 0, 0, oz.rubber),
				plate("plate" + i + "b", 16, s * 76, 0, 0, oz.rubber),
				cyl("collar" + i, 2.6, 3, [s * 80, 0, 0], [0, 0, P2], oz.chrome)));
			pz.push({ name: "barbell", position: [0, y, -43], parts: bar });
		},
		dumbbells: function(oz, pz, shad) { // a two-tier rack (sloped trays, along x), a row of pairs, light to heavy
			const W = oz.width || 160, n = oz.pairs || 5;
			[-1, 1].forEach((s, i) => pz.push(box("end" + i, [4, 78, 40], [s * W / 2, 39, 0], oz.steel, shad)));
			[[36, 4], [70, -8]].forEach((t, j) => {
				const ty = t[0], tz = t[1];
				pz.push(box("tray" + j, [W, 2, 22], [0, ty, tz], oz.steel, { rotation: [0.25, 0, 0] }));
				for (let i = 0; i < n; i++) {
					const k = j * n + i, r = 3.2 + k * 0.35, x = -W / 2 + (i + 0.5) * W / n,
						bell = [cyl("handle", 1.1, 14, [0, 0, 0], [P2, 0, 0], oz.chrome)];
					[-1, 1].forEach((e, h) => bell.push(cyl("head" + h, r, 5, [0, 0, e * (7 + 2.5)], [P2, 0, 0], oz.rubber, 6)));
					pz.push({ name: "dumbbell" + k, position: [x, ty + r + 1, tz], rotation: [0.25, 0, 0], parts: bell });
				}
			});
		},
		treadmill: function(oz, pz, shad) { // a deck (its belt), side rails, uprights at its front (-z), handles, a console
			pz.push(box("deck", [64, 12, 170], [0, 8, 10], oz.steel, shad),
				box("belt", [52, 1, 160], [0, 14.5, 10], { color: 0x161616, shininess: 20 }),
				box("hood", [64, 14, 18], [0, 9, -82], oz.steel));
			[-1, 1].forEach((s, i) => pz.push(
				box("upright" + i, [5, 112, 5], [s * 30, 64, -84], oz.steel, shad),
				box("handle" + i, [3.6, 3.6, 40], [s * 32, 100, -64], oz.chrome)));
			pz.push({
				name: "console",
				position: [0, 120, -84],
				rotation: [-0.4, 0, 0],
				parts: [box("housing", [66, 24, 8], [0, 0, 0], oz.steel),
					box("screen", [40, 14, 0.4], [0, 2, 4.2], { color: 0x0a1e2a, emissive: 0x1a6a9a, shininess: 90 })]
			});
		},
		bike: function(oz, pz, shad) { // a stationary bike: its flywheel up front (-z), a saddle, handlebars, a console
			pz.push(box("footing", [50, 5, 100], [0, 2.5, 0], oz.steel),
				cyl("flywheel", 22, 6, [0, 30, -34], [0, 0, P2], oz.chrome, 24),
				box("guard", [8, 30, 40], [0, 32, -34], oz.steel, shad),
				box("frame", [6, 70, 6], [0, 40, 0], oz.steel, { rotation: [-0.35, 0, 0] }),
				box("seatpost", [4, 30, 4], [0, 75, 18], oz.chrome),
				box("saddle", [16, 5, 26], [0, 91, 20], oz.pad, shad),
				box("stem", [5, 80, 5], [0, 60, -42], oz.steel, { rotation: [0.25, 0, 0] }),
				box("bars", [46, 3.5, 3.5], [0, 100, -50], oz.chrome),
				box("console", [20, 12, 4], [0, 108, -48], { color: 0x0a1e2a, emissive: 0x1a6a9a, shininess: 90 }, { rotation: [-0.5, 0, 0] }));
			[-1, 1].forEach((s, i) => pz.push(box("pedal" + i, [10, 2, 6], [s * 12, 28, -14], oz.rubber)));
		},
		bag: function(oz, pz, shad) { // a heavy bag, on a chain (it swings - see tick()), from a ceiling mount
			const drop = oz.drop || 40, L = oz.length || 100, R = oz.radius || 17;
			pz.push(box("mount", [14, 3, 14], [0, -1.5, 0], oz.steel));
			pz.push({
				name: "hanger",
				parts: [cyl("links", 0.8, drop, [0, -drop / 2, 0], null, oz.chrome, 6),
					CT.merge(cyl("leather", R, L, [0, -drop - L / 2 - 4, 0], null, { color: 0x6a1a14, shininess: 45, specular: 0x442222 }, 20), shad),
					cyl("cap", R - 2, 4, [0, -drop - 2, 0], null, oz.steel, 20),
					cyl("bottom", R - 1, 3, [0, -drop - L - 5, 0], null, { color: 0x4a120e, shininess: 30 }, 20),
					cyl("strap", R + 0.4, 6, [0, -drop - L * 0.3, 0], null, { color: 0x1a1a1a, shininess: 20 }, 20),
					cyl("strap2", R + 0.4, 6, [0, -drop - L * 0.75, 0], null, { color: 0x1a1a1a, shininess: 20 }, 20)]
			});
		}
	};
})();
