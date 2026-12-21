zero.core.Appliance.Incinerator = CT.Class({
	CLASSNAME: "zero.core.Appliance.Incinerator",
	powered: false,
	// the building's old incinerator (a fixture - long since "decommissioned"... but somebody keeps it lit): a squat
	// brick firebox (front faces local +z; NOTE: position is its BASE - floor level) faced with cast iron - the charging
	// door (open(): it swings out - the fire's right there; a hand-fed thing goes in: see Item.burns(), burn()), the ash
	// pit's door under it (see rake()), a temperature dial up top, a flue up to the ceiling (opts.flue: its length) with
	// a damper lever on it (see damper()), the old trash chute's hopper on top - bricked in, the chute's stub hanging
	// over it, capped (the compactor gets the trash now - see Compactor). an ash can beside it, a poker and a shovel
	// leaning on its other side. the fire: banked, it smolders - fed, it roars up (then dies back down over a
	// minute or two); the damper open, it draws (hotter - and soot up the flue, into the air handler's intake: its
	// filter clogs faster - see Appliance.airflow()), shut, it smokes (out round the door). every load leaves ash:
	// a full pit chokes it (it won't flare) - rake it out into the can. its state's kept for the session (see state())
	stateDefaults: {
		heat: 0.3, // (the fire: 0 out - 1 roaring)
		ash: 0.7, // (in the pit: 0 to 1 - full: choked. it's not been raked in a while)
		can: 0.35, // (the can beside it)
		damper: true // (open)
	},
	// (the session's - by stateKey(): caught up by time - its fire dying back toward banked)
	state: function() {
		const zci = zero.core.Appliance.Incinerator, key = this.stateKey(), now = Date.now();
		let s = zci.states[key];
		if (!s)
			s = zci.states[key] = CT.merge({ at: now }, this.opts.state, this.stateDefaults);
		else if (!this.isReady() || !this._ticking) // (not ticking it along: catch up)
			this.settle(s, (now - s.at) / 1000);
		s.at = now;
		return s;
	},
	banked: function(s) { // (how hot it sits, unfed: the damper open, it draws - a choked pit, it barely glows)
		return (s.damper ? 0.3 : 0.18) * (1 - 0.6 * s.ash);
	},
	settle: function(s, secs) { // (the fire dying back toward banked - over a minute or two)
		const b = this.banked(s);
		s.heat = b + (s.heat - b) * Math.exp(-secs / this.opts.dieDown);
	},
	open: function(cb) { // (the charging door: out it swings - and the heat hits you; smoke rolls out the top)
		this._open = !this._open;
		this.sound("lid");
		this.hatch.slides({ rotation: { y: this._open ? -1.9 : 0 } }, cb, 700);
		this._open && this.puff(4 + Math.round(6 * this.state().heat));
		this.setFire();
	},
	// (something carried, thrust in at the open door - see Item.burns()): "shut" (its door is), "choked" (the pit's full:
	// rake it), "mine" (real gear - eg a game's: not that), "big" (a carried piece of furniture) - or true: gone
	burn: function(item) {
		const iz = item.opts, s = this.state();
		if (!this._open) return "shut";
		if (iz.piece) return "big";
		if (!iz.fakeKey) return "mine";
		if (s.ash >= 1) return "choked";
		s.heat = Math.min(1, s.heat + (s.damper ? 0.45 : 0.2));
		s.ash = Math.min(1, s.ash + this.opts.ashPer);
		this.sound("slide");
		this.flare = 1; // (see tick(): a burst of sparks)
		this.embers.isReady() && this.embers.release(15 + CT.data.random(10), this._here);
		s.damper || this.puff(8); // (no draft: it smokes)
		this.setAsh();
		return true;
	},
	// (its button - see buttons()): the ash pit's door drops, the ash comes out into the can (as much as fits)
	rake: function() {
		const per = zero.core.current.person, s = this.state(), room = 1 - s.can;
		if (this._raking) return;
		if (s.ash < 0.05)
			return per && per.sayone(["nothing to rake - the pit's clean", "no ash in there to speak of"]);
		if (room < 0.05)
			return per && per.sayone(["the can's full - somebody's got to haul it out", "no room in the can",
				"the ash can's full to the top"]);
		this._raking = true;
		this.sound("lid");
		this.pit.door.slides({ rotation: { x: 1.4 } }, () => {
			const amount = Math.min(s.ash, room * 2); // (the can's bigger than the pit)
			s.ash -= amount;
			s.can = Math.min(1, s.can + amount / 2);
			this.sound("slide");
			this.dust.isReady() && this.dust.release(20, this._here);
			this.setAsh();
			per && per.sayone(s.ash > 0.05 ? ["that's all the can will take", "most of it, anyway - the can's full"]
				: ["*cough* - raked out", "ash everywhere... but it's clean", "there - it can breathe now",
					"that's years of ash"]);
			setTimeout(() => this.pit.door.slides({ rotation: { x: 0 } }, () => { this._raking = false; }, 600), 1200);
		}, 600);
	},
	damper: function(cb) { // (its button - see buttons(): the lever on the flue - open: it draws; shut: it smokes)
		const s = this.state();
		s.damper = !s.damper;
		this.sound("click");
		this.damperLever.slides({ rotation: { z: s.damper ? 0 : -1.4 } }, cb, 400);
		zero.core.current.person && zero.core.current.person.sayone(s.damper
			? ["damper's open - hear it draw", "open - there's the draft", "that's got it breathing"]
			: ["damper's shut", "shut - that'll choke it down", "closed the flue"]);
	},
	feel: function() { // (its button: a hand out toward it - how hot's it running?)
		const per = zero.core.current.person, h = this.state().heat * (this._open ? 1.3 : 1);
		if (!per) return;
		if (h < 0.2)
			per.sayone(["barely warm - it's just smoldering", "warm-ish. it's banked way down", "hardly any heat"]);
		else if (h < 0.45)
			per.sayone(["warm - it's banked, but it's going", "toasty", "it's definitely lit"]);
		else if (h < 0.75)
			per.sayone(["hot! it's really going", "whoa - that's hot", "you could cook in here"]);
		else
			per.sayone(["ow! way too hot", "it's roaring in there", "i can feel it from here - it's an oven"]);
	},
	buttons: function() { // (see vu.clix.register())
		const per = zero.core.current.person, s = this.state(),
			dlabel = () => this.state().damper ? "shut the damper" : "open the damper",
			db = CT.dom.button(dlabel(), () => per.touch(this, () => this.damper(() => CT.dom.setContent(db, dlabel()))));
		return [db, CT.dom.button("rake the ash", () => per.touch(this, this.rake)),
			CT.dom.button("feel the heat", () => per.touch(this, this.feel))];
	},
	mouth: function() { // (a world position: just inside its charging door - see Item.burns())
		this.group.updateMatrixWorld(true);
		return this.group.localToWorld(new THREE.Vector3(0, this.opts.doorY, this.opts.depth / 2 - 8));
	},
	puff: function(n) { // (smoke out the top of the door - see the smoke part)
		this.smoke.isReady() && this.smoke.release(n, this._here);
	},
	setAsh: function() { // (the pit's spill - a heap out the bottom of its door, the fuller it is - and the can's level)
		if (!this.isReady()) return;
		const s = this.state(), oz = this.opts;
		this.pit.spill.group.scale.set(0.3 + 0.7 * s.ash, Math.max(0.01, s.ash), 0.3 + 0.7 * s.ash);
		this.pit.spill.group.visible = s.ash > 0.4; // (it's only spilling out when it's pretty full)
		this.can.ash.group.position.y = -oz.canHeight / 2 + 2 + (oz.canHeight - 6) * s.can;
		this.can.ash.group.visible = s.can > 0.02;
	},
	setFire: function() { // (the light, the door's glowing seams, the flames - by the fire's heat (and flicker))
		if (!this.isReady()) return;
		const oz = this.opts, h = this.state().heat, f = this._flick || 1, glow = h * f;
		this.seams.parts.forEach(p => { p.material.emissiveIntensity = Math.min(1, glow * 1.6); });
		this.fire.bed.material.emissiveIntensity = 0.4 + 0.6 * glow;
		this.fire.parts.forEach((p, i) => {
			if (!p.name.startsWith("flame")) return;
			p.group.scale.y = Math.max(0.05, h * (0.7 + 0.6 * Math.abs(Math.sin(this._t * (7 + i) + i * 2))));
			p.group.rotation.z = Math.sin(this._t * (3 + i * 0.7) + i) * 0.18; // (licking side to side)
			p.group.visible = h > 0.12;
		});
		this.dial.needle.group.rotation.z = oz.needleSweep * (0.5 - h);
		if (this.light.isReady()) {
			this.light.setIntensity(oz.fireIntensity * glow * (this._open ? 1.3 : 0.6));
			this.light.setActive(glow > 0.03);
		}
	},
	tick: function(dts) {
		if (!this.isReady()) return;
		const oz = this.opts, s = this.state();
		this._ticking = true;
		this.settle(s, dts);
		this._t = (this._t || 0) + dts;
		this._flick = 0.8 + Math.random() * 0.2 + (this.flare || 0) * 0.3;
		this.flare = Math.max(0, (this.flare || 0) - dts * 0.7);
		this.setFire();
		if ((this._smoked = (this._smoked || 0) + dts) > 0.6) { // (smoke: out the open door - or seeping round it,
			this._smoked = 0; // damper shut and it's going)
			if (this._open ? s.heat > 0.15 : (!s.damper && s.heat > 0.3))
				this.puff(this._open ? 1 + Math.round(2 * s.heat) : 1);
		}
		if (s.damper && s.heat > 0.4) { // (drawing hard: soot up the flue - into the air handler's intake)
			const a = zero.core.Appliance.airflow(oz.air);
			a.dirt = Math.min(1, a.dirt + dts * oz.soot * s.heat);
		}
		this.embers.isReady() && this.embers.tick(dts);
		this.smoke.isReady() && this.smoke.tick(dts);
		this.dust.isReady() && this.dust.tick(dts);
		this.crackle(s.heat > 0.12);
	},
	crackle: function(on) {
		if (on == this._crackling) return;
		this._crackling = on;
		this.ambience(on ? "crackle" : null);
	},
	onremove: function() {
		this._ticking = false;
		this.unregTicker();
		this.unambient();
	},
	gauge: function(y, z) { // (the temperature dial - see setFire())
		const oz = this.opts, P2 = Math.PI / 2;
		return {
			name: "dial",
			position: [0, y, z],
			parts: [{
				name: "rim",
				cylinderGeometry: [8, 8, 2, 20],
				rotation: [P2, 0, 0],
				material: oz.iron
			}, {
				name: "face",
				cylinderGeometry: [7, 7, 2.2, 20],
				rotation: [P2, 0, 0],
				material: { color: 0xd8ccb0 } // (yellowed)
			}, {
				name: "redline", // (the hot end)
				boxGeometry: [4, 1.2, 0.3],
				position: [3.5, -2.5, 1.2],
				rotation: [0, 0, 0.7],
				material: { color: 0xb01010 }
			}, {
				name: "needle",
				position: [0, 0, 1.4],
				rotation: [0, 0, oz.needleSweep / 2],
				parts: [{
					name: "hand",
					boxGeometry: [0.7, 6, 0.4],
					position: [0, 2.8, 0],
					material: { color: 0x111111 }
				}]
			}]
		};
	},
	preassemble: function() {
		const oz = this.opts, pz = oz.parts, roz = zero.core.current.room.opts, W = oz.width, H = oz.height,
			D = oz.depth, F = D / 2, P2 = Math.PI / 2, DW = oz.doorWidth, DH = oz.doorHeight, DY = oz.doorY,
			T = 26, // (the front's thickness: the door's opening goes back this far, to the fire)
			shad = { castShadow: roz.shadows, receiveShadow: roz.shadows },
			brick = CT.merge({ texture: oz.brickTexture, material: oz.brick }, shad),
			fireMat = (c, o) => ({ color: c, emissive: c, emissiveIntensity: 0.6, transparent: !!o, opacity: o || 1,
				depthWrite: !o, shininess: 0 });
		// the brick body: the back (to the front's back), and the front round the door's opening (sides, under, over)
		pz.push(CT.merge({
			name: "bricks",
			boxGeometry: [W, H, D - T],
			position: [0, H / 2, -T / 2],
			repeat: [W / 70, H / 70]
		}, brick));
		const lo = DY - DH / 2, hi = DY + DH / 2;
		[["fleft", -(W / 2 + DW / 2) / 2, DY, W / 2 - DW / 2, DH],
			["fright", (W / 2 + DW / 2) / 2, DY, W / 2 - DW / 2, DH],
			["funder", 0, lo / 2, W, lo],
			["fover", 0, (hi + H) / 2, W, H - hi]].forEach(f => pz.push(CT.merge({
				name: f[0],
				boxGeometry: [f[3], f[4], T],
				position: [f[1], f[2], F - T / 2],
				repeat: [f[3] / 70, f[4] / 70]
			}, brick)));
		pz.push({ // the cast-iron facing: a plate round the door (a frame, its four bars), and a cap along the top
			name: "facing",
			position: [0, DY, F + 1],
			parts: [["ftop", 0, DH / 2 + 6, DW + 24, 12], ["fbot", 0, -DH / 2 - 6, DW + 24, 12],
				["fl", -DW / 2 - 6, 0, 12, DH], ["fr", DW / 2 + 6, 0, 12, DH]].map(b => ({
					name: b[0],
					boxGeometry: [b[3], b[4], 2],
					position: [b[1], b[2], 0],
					material: oz.iron
				}))
		}, {
			name: "cap",
			boxGeometry: [W + 6, 5, D + 6],
			position: [0, H + 2.5, 0],
			material: oz.iron
		});
		pz.push({ // inside the opening: the firebox (dark, sooty - inside-out), its bed of coals, its flames (see setFire())
			name: "fire",
			position: [0, DY, F - T / 2],
			parts: [{
				name: "box",
				boxGeometry: [DW, DH, T],
				material: { color: 0x050302, shininess: 0, side: THREE.BackSide } // (black with soot - the flames show)
			}, {
				name: "bed",
				boxGeometry: [DW - 4, 5, T - 4],
				position: [0, -DH / 2 + 2.5, 0],
				material: fireMat(0xff4a10)
			}].concat([-18, -9, 0, 9, 18].map((x, i) => ({
				name: "flame" + i,
				position: [x, -DH / 2 + 5, (i % 2) * 6 - 3],
				parts: [{
					name: "tongue",
					coneGeometry: 1, // (radius 1, 2 tall: scaled - 22 tall in the middle, shorter out to the sides)
					scale: [5 - Math.abs(x) / 8, 11 - Math.abs(x) / 4, 5 - Math.abs(x) / 8],
					position: [0, 11 - Math.abs(x) / 4, 0],
					material: CT.merge({ emissiveIntensity: 1 }, fireMat(i % 2 ? 0xffd040 : 0xff8a20)) // (opaque: see-through,
					// in there, they vanish)
				}]
			})))
		});
		pz.push({ // its glowing seams: just inside the opening's edges - seen through the gaps round the shut door
			name: "seams",
			position: [0, DY, F - 0.5],
			parts: [["stop", 0, DH / 2 - 0.6, DW, 1.2], ["sbot", 0, -DH / 2 + 0.6, DW, 1.2],
				["sl", -DW / 2 + 0.6, 0, 1.2, DH], ["sr", DW / 2 - 0.6, 0, 1.2, DH]].map(b => ({
					name: b[0],
					boxGeometry: [b[3], b[4], 0.5],
					position: [b[1], b[2], 0],
					material: fireMat(0xff5a10)
				}))
		});
		pz.push({ // the charging door: hinged on its left edge (see open()) - a little short of the opening (its gaps)
			name: "hatch",
			position: [-DW / 2, DY, F + 2.5],
			parts: [{
				name: "plate",
				boxGeometry: [DW - 3, DH - 3, 3],
				position: [DW / 2, 0, 0],
				material: oz.iron
			}, {
				name: "boss", // (a raised panel)
				boxGeometry: [DW - 16, DH - 14, 1.5],
				position: [DW / 2, 0, 2],
				material: oz.iron
			}, {
				name: "latch",
				boxGeometry: [14, 3, 3],
				position: [DW - 10, 0, 4],
				material: oz.steel
			}, {
				name: "hinges",
				cylinderGeometry: [1.8, 1.8, DH - 8, 8],
				position: [0, 0, 0],
				material: oz.iron
			}]
		});
		// the ash pit: a door low down (hinged at its bottom - see rake()) - and, when it's full, ash spilling out under it
		pz.push({
			name: "pit",
			position: [0, oz.pitY, F],
			parts: [{
				name: "hole",
				boxGeometry: [oz.pitWidth - 2, oz.pitHeight - 2, 0.4],
				position: [0, 0, 0.3],
				material: { color: 0x0a0806 }
			}, {
				name: "door",
				position: [0, -oz.pitHeight / 2, 1.5],
				parts: [{
					name: "plate",
					boxGeometry: [oz.pitWidth, oz.pitHeight, 2.5],
					position: [0, oz.pitHeight / 2, 0],
					material: oz.iron
				}, {
					name: "handle",
					boxGeometry: [10, 2, 3],
					position: [0, oz.pitHeight - 4, 2.5],
					material: oz.steel
				}]
			}, {
				name: "spill", // (see setAsh(): a gray heap on the floor - its scale, the pit's ash)
				position: [0, -oz.pitY, 12],
				parts: [{
					name: "heap",
					halfSphere: 14,
					sphereSegs: 10,
					scale: [1.6, 0.4, 0.8],
					material: oz.ash
				}]
			}]
		});
		pz.push(this.gauge(H - 16, F + 2));
		// the flue: up from the cap to the ceiling, a collar and the damper's lever on it (see damper())
		const fx = W / 4, fz = -D / 6;
		pz.push({
			name: "flue",
			cylinderGeometry: [13, 13, oz.flue, 14],
			position: [fx, H + 5 + oz.flue / 2, fz],
			material: oz.pipe
		}, {
			name: "collar",
			cylinderGeometry: [15, 15, 6, 14],
			position: [fx, H + oz.damperY, fz],
			material: oz.iron
		}, {
			name: "damperLever",
			position: [fx, H + oz.damperY, fz + 15],
			rotation: [0, 0, this.state().damper ? 0 : -1.4],
			parts: [{
				name: "pivot",
				cylinderGeometry: [2, 2, 4, 8],
				rotation: [P2, 0, 0],
				material: oz.steel
			}, {
				name: "arm",
				boxGeometry: [2.5, 26, 2],
				position: [0, 11, 2],
				material: oz.steel
			}, {
				name: "knob",
				sphereGeometry: 2.6,
				position: [0, 24, 2],
				material: { color: 0x8a1810, shininess: 40 }
			}]
		});
		// the old chute's hopper on top (bricked in) - and the chute, down from the ceiling, cut off short and capped
		const hx = -W / 4;
		pz.push({
			name: "hopper",
			position: [hx, H + 5, fz],
			parts: [{
				name: "collar",
				boxGeometry: [44, 8, 44],
				position: [0, 4, 0],
				material: oz.iron
			}, CT.merge({
				name: "plug",
				boxGeometry: [38, 9, 38],
				position: [0, 4.5, 0],
				repeat: [0.6, 0.15],
				material: { color: 0x9a8a80 } // (newer, paler brick - and the mortar's sloppy)
			}, { texture: oz.brickTexture })]
		}, {
			name: "chute",
			position: [hx, H + 5 + oz.flue - oz.chuteLength / 2, fz],
			parts: [{
				name: "duct",
				boxGeometry: [36, oz.chuteLength, 36],
				material: oz.sheet
			}, {
				name: "capplate", // (bolted over its end)
				boxGeometry: [42, 2, 42],
				position: [0, -oz.chuteLength / 2 - 1, 0],
				material: oz.steel
			}].concat([[-1, -1], [-1, 1], [1, -1], [1, 1]].map((c, i) => ({
				name: "bolt" + i,
				cylinderGeometry: [1.4, 1.4, 3, 6],
				position: [c[0] * 18, -oz.chuteLength / 2 - 2.5, c[1] * 18],
				material: oz.iron
			})))
		});
		// the ash can: beside it (its right), open-topped - its ash's level (see setAsh())
		const CR = oz.canRadius, CH = oz.canHeight;
		pz.push({
			name: "can",
			position: [W / 2 + CR + 10, CH / 2, F - CR - 6],
			parts: [{
				name: "shell",
				cylinderGeometry: [CR, CR * 0.9, CH, 16, 1, true],
				material: CT.merge({ side: THREE.DoubleSide }, oz.sheet)
			}, {
				name: "bottom",
				cylinderGeometry: [CR * 0.9, CR * 0.9, 1, 16],
				position: [0, -CH / 2 + 0.5, 0],
				material: oz.sheet
			}, {
				name: "ash",
				cylinderGeometry: [CR * 0.93, CR * 0.93, 1, 16],
				material: oz.ash
			}].concat([-CH / 4, CH / 4].map((y, i) => ({
				name: "rib" + i,
				torusGeometry: [CR * (0.95 - (y > 0 ? -0.03 : 0.02)), 0.8, 4, 16],
				rotation: [P2, 0, 0],
				position: [0, y, 0],
				material: oz.sheet
			})))
		});
		// the poker and the shovel: leaning on its left side
		pz.push({
			name: "tools",
			position: [-W / 2 - 4, 0, F - 30],
			parts: [{
				name: "poker",
				cylinderGeometry: [0.9, 0.9, 110, 6],
				position: [-6, 54, 0],
				rotation: [0, 0, -0.12],
				material: oz.iron
			}, {
				name: "shovel",
				position: [-6, 0, 22],
				rotation: [0, 0, -0.14],
				parts: [{
					name: "shaft",
					cylinderGeometry: [1.2, 1.2, 90, 6],
					position: [0, 55, 0],
					material: { color: 0x6a4a2a }
				}, {
					name: "blade",
					boxGeometry: [1, 20, 18],
					position: [0, 6, 0],
					material: oz.iron
				}]
			}]
		});
		pz.push({ // the fire's light, out in front of the door (no shadows - see Light)
			name: "light",
			thing: "Light",
			kind: "lighting",
			variety: "point",
			color: oz.fireColor,
			intensity: 0,
			distance: oz.fireDistance,
			decay: 2,
			shadows: false,
			active: false,
			position: [0, DY, F + 30]
		});
		// smoke (out of the door - see puff()), embers (a fed fire's sparks - see burn()), ash dust (see rake())
		pz.push({
			name: "smoke",
			kind: "particles",
			thing: "Particles",
			position: [0, DY + DH / 2, F + 4],
			drip: false,
			count: 30,
			size: 8,
			sizeVariance: 8,
			velocity: [0, 14, 6],
			velVariance: [6, 4, 6],
			dissolve: 0.18,
			grow: 0.35,
			pmat: { opacity: 0, alphaTest: 0.05, color: 0x55524e, transparent: true, side: THREE.DoubleSide }
		}, {
			name: "embers",
			kind: "particles",
			thing: "Particles",
			position: [0, DY - 6, F - 8],
			drip: false,
			count: 30,
			size: 0.6,
			sizeVariance: 0.8,
			velocity: [0, 30, 35],
			acceleration: [0, -40, 0],
			velVariance: [40, 20, 20],
			dissolve: 0.5,
			pmat: { opacity: 0, alphaTest: 0.1, color: 0xffa040, emissive: 0xff6010, transparent: true }
		}, {
			name: "dust",
			kind: "particles",
			thing: "Particles",
			position: [0, oz.pitY, F + 6],
			drip: false,
			count: 24,
			size: 2,
			sizeVariance: 3,
			velocity: [0, 10, 18],
			acceleration: [0, -6, 0],
			velVariance: [24, 8, 14],
			dissolve: 0.3,
			grow: 0.3,
			pmat: { opacity: 0, alphaTest: 0.05, color: 0x9a968e, transparent: true, side: THREE.DoubleSide }
		});
	},
	init: function(opts) {
		this.opts = CT.merge(opts, {
			width: 150,
			height: 140, // (the brick body - then the cap, the flue up from it)
			depth: 110,
			flue: 100, // (from its cap, up to the ceiling)
			chuteLength: 40, // (the old chute's stub, down from the ceiling)
			damperY: 45, // (up the flue)
			doorWidth: 56,
			doorHeight: 42,
			doorY: 84,
			pitWidth: 44,
			pitHeight: 18,
			pitY: 24,
			canRadius: 17,
			canHeight: 52,
			ashPer: 0.12, // (each load's ash, in the pit)
			dieDown: 70, // (seconds: a flare dying back toward banked)
			soot: 1 / 1800, // (the air handler's filter: extra dirt a second, drawing hard - see tick())
			air: "building",
			needleSweep: 4.4,
			fireColor: 0xff6a1c,
			fireIntensity: 1.1,
			fireDistance: 260,
			brickTexture: "/maps/one/brick.jpg",
			brick: { color: 0x8a6a5c, shininess: 4 }, // (old brick, sooty)
			iron: { color: 0x222020, shininess: 25, specular: 0x333333 },
			steel: { color: 0x6c6a66, shininess: 50, specular: 0x555555 },
			pipe: { color: 0x3a3632, shininess: 20 },
			sheet: { color: 0x8e9294, shininess: 40, specular: 0x444444 }, // (galvanized)
			ash: { color: 0x8a8680, shininess: 0 },
			ambients: ["crackle"],
			ambon: false,
			audroot: "zero.core.Fire" // (its crackle - see crackle())
		}, this.opts);
		this._here = new THREE.Vector3(); // (particles: released at their own spots - see the particle parts)
		this.onReady(() => {
			this.setAsh();
			this.setFire();
			this.regTicker();
		});
	}
}, zero.core.Appliance);
zero.core.Appliance.Incinerator.states = {}; // (this session's - by stateKey(): see state())
