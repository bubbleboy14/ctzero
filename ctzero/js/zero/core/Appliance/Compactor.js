zero.core.Appliance.Compactor = CT.Class({
	CLASSNAME: "zero.core.Appliance.Compactor",
	// a trash compactor - a stationary one, its roll-off receiver hooked up to it, and the
	// building's trash chute coming down into its hopper: front faces local +z; NOTE: position is
	// the BASE (floor level) - its x is the compactor's middle. along x, from -x: the hydraulic
	// power unit (an oil tank, its motor and pump - it weeps oil: see Leaker), the ram's housing (a
	// control box on its front - this.controls: its button starts a cycle - and two lights: green,
	// ready - amber, running - and red: the hopper's full), the hopper (open on top - a sheet-steel
	// collar round it, and the chute, down from the ceiling, over it), the nose, and the receiver
	// (a big ribbed steel box - where it all ends up). every wait[0] to wait[1] seconds (power or
	// not: it's gravity) somebody upstairs sends a bag down the chute - its flap kicks, and it
	// lands, on the heap in the hopper (bags - see heapParts()). past brim it's full (the red
	// light), and at most (capacity) it's backed up - nothing more till there's room. a cycle (its
	// button - powered): the platen comes out (strokeTime seconds), shoving the heap - crunching -
	// on through into the receiver, and goes back (returnTime). a power cut stops it where it is
	// (back on: it goes on). its heap is kept for the session (see Compactor.state) - come back
	// later and there's more. and whatever's sent down the chute from upstairs (see ChuteHatch -
	// eg a tool, some food) lands on top of the heap (see junk()): fish it back out (look inside -
	// see lookInside()) before the next cycle, or it's gone (crushed - for the session)
	setPower: function(p) {
		this.power = p;
		this.setMode();
	},
	do: function(order) {
		if (!this.power) return this.log("do(", order, ") aborted - no power!");
		if (order == "toggle") {
			this.sound("button");
			if (!this._phase) { // (a cycle - out, and back)
				this._phase = "out";
				this._crunch = 0;
				this.setMode();
			} else if (this._phase == "out") // (its button again, mid-stroke: back it off)
				this._phase = "back";
		}
	},
	running: function() {
		return !!(this.power && this._phase);
	},
	full: function() {
		return this.bags >= this.opts.brim;
	},
	setMode: function() {
		if (!this.isReady()) return;
		const run = this.running();
		this.diode.setColor(this.power ? (run ? 0xffaa00 : 0x00ff00) : 0x000000);
		this.fulldiode.setColor(this.power && this.full() ? 0xff1a00 : 0x000000);
		this.ambience(run ? "fan" : null);
	},
	// the next bag, down the chute, wait[0] to wait[1] seconds out
	schedule: function() {
		const w = this.opts.wait;
		clearTimeout(this._dropper);
		if (this.removed) return;
		this._dropper = setTimeout(this.drop, 1000 * (w[0] + Math.random() * (w[1] - w[0])));
	},
	// a bag, down the chute (unless it's backed up - or the ram's in the way)
	drop: function() {
		if (this.removed) return;
		if (this.bags >= this.opts.capacity || this._phase || this._falling)
			return this.schedule();
		const f = this.falling.group, kind = this.opts.bagLooks[Math.floor(Math.random() * this.opts.bagLooks.length)];
		[this.falling.sack, this.falling.knot].forEach(p => p.material && p.material.color.setHex(kind));
		f.position.y = this._mouth;
		f.rotation.y = Math.random() * Math.PI;
		f.visible = true;
		this._falling = 0.001;
		this._flap = 1; // (it kicks the flap open)
		this.sound("swing");
	},
	// (the falling bag, landed) on the heap
	land: function() {
		this.falling.group.visible = false;
		delete this._falling;
		this.bags = Math.min(this.opts.capacity, this.bags + 1);
		this.sound("squish");
		this.showHeap();
		this.setMode();
		this.save();
		this.schedule();
	},
	// the heap: the first (bags) lumps showing, where they sit
	showHeap: function() {
		this._lumps.forEach((l, i) => {
			const g = l.group, home = this._homes[i];
			g.visible = i < this.bags;
			g.position.set(home[0], home[1], home[2]);
		});
		this.junk();
	},
	// what's been sent down the chute (see ChuteHatch): this chute's hopper (see Compactor.hoppers)
	hopperItems: function() {
		const hz = zero.core.Appliance.Compactor.hoppers, ch = this.opts.chute;
		hz[ch] = hz[ch] || [];
		return hz[ch];
	},
	// ... on the heap: each its own look (see Compactor.look()), on top - anything new, put there,
	// anything gone (taken, crushed), taken away
	junk: function() {
		const items = this.hopperItems(), oz = this.opts, hx = oz.hopper,
			top = 4 + (this.bags ? this._homes[Math.min(this.bags, this._homes.length) - 1][1] + oz.lump * 0.7 : oz.wall + 3);
		this._junk = this._junk || new Map();
		this._junk.forEach((thing, entry) => {
			if (items.includes(entry)) return;
			this._junk.delete(entry);
			this.detach(thing.name);
		});
		items.forEach((entry, i) => {
			const pos = [hx[0] + 12 + (i * 17) % (hx[1] - hx[0] - 24), top + (i % 2) * 2, ((i % 3) - 1) * oz.width / 4];
			let thing = this._junk.get(entry);
			if (!thing) {
				thing = this.attach({
					name: "junk" + (this._junkCount = (this._junkCount || 0) + 1),
					position: pos,
					rotation: [Math.PI / 2, i * 1.3, 0], // (lying there)
					parts: [zero.core.Appliance.Compactor.look(entry)]
				});
				this._junk.set(entry, thing);
			} else if (thing.group) {
				thing.group.visible = true;
				thing.group.position.set(pos[0], pos[1], pos[2]);
			}
		});
	},
	// a hopper (see junk()) - look inside: anything somebody sent down the chute, to fish out
	isContainer: function() {
		return true;
	},
	stow: function() {}, // (not an Appliance container's contents - see junk())
	lookInside: function() {
		const per = zero.core.current.person, items = this.hopperItems();
		per.touch(this, () => {
			if (!items.length)
				return per.sayone(["just trash bags in there", "nothing but garbage", "nothing worth digging for", "ugh - just trash"]);
			CT.modal.choice({
				prompt: "fish something out?",
				data: items.map(entry => ({ name: entry.name, entry: entry })),
				cb: sel => {
					if (!items.includes(sel.entry) || this._phase) // (crushed - or going)
						return per.sayone(["too late", "it's gone"]);
					if (!per.carry(zero.core.Appliance.Compactor.carriable(sel.entry))) return; // (no free hand)
					CT.data.remove(items, sel.entry);
					this.junk();
					per.sayone(["gross - but got it", "ew. got it", "that was close"]);
				}
			});
		});
	},
	// the next bag's landing spot (y - its lump's middle)
	landY: function() {
		const h = this._homes[Math.min(this.bags, this._homes.length - 1)];
		return h[1] + 4; // (the heap's up on the skid)
	},
	catchUp: function() {
		const oz = this.opts, st = zero.core.Appliance.Compactor.state[this.stateKey()],
			secs = st ? Math.min(oz.catchUp, (Date.now() - st.at) / 1000) : 0,
			avg = (oz.wait[0] + oz.wait[1]) / 2;
		if (secs)
			this.bags = Math.min(oz.capacity, this.bags + Math.floor(secs / avg));
	},
	save: function() {
		zero.core.Appliance.Compactor.state[this.stateKey()] = {
			bags: this.bags,
			packed: this.packed,
			at: Date.now()
		};
	},
	tick: function(dts) {
		if (!this.isReady()) return;
		const oz = this.opts, dx = this._stroke[1] - this._stroke[0];
		// the falling bag (gravity - ~980 units/s/s)
		if (this._falling) {
			this._falling += dts;
			const f = this.falling.group, y = this._mouth - 490 * this._falling * this._falling;
			f.position.y = y;
			f.rotation.z = this._falling * 2;
			y <= this.landY() && this.land();
		}
		// the chute's flap: kicked open (a bag going by), and swinging shut
		if (this._flap) {
			this._flap = Math.max(0, this._flap - dts * 1.4);
			this.chute.flap.group.rotation.x = 1.1 * Math.sin(this._flap * Math.PI / 2) * (0.6 + 0.4 * Math.cos(this._flap * 9));
		}
		// the ram (powered: a power cut stops it where it is)
		if (this._phase && this.power) {
			const out = this._phase == "out";
			this._k = Math.max(0, Math.min(1, this._k + (out ? 1 / oz.strokeTime : -1 / oz.returnTime) * dts));
			const px = this._stroke[0] + this._k * dx, front = px + oz.platen / 2;
			this.ram.group.position.x = px;
			if (out) { // (shoving the heap ahead of it - on into the nose: gone)
				let pushing = false;
				this._lumps.forEach((l, i) => {
					const g = l.group, home = this._homes[i];
					if (!g.visible || g.position.x - oz.lump > front) return;
					pushing = true;
					g.position.x = front + oz.lump * 0.8;
					g.position.y = Math.max(oz.lump * 0.7, Math.min(home[1], g.position.y - dts * 40)); // (squashed down, under the lid)
					g.scale.x = Math.max(0.45, g.scale.x - dts * 0.5);
					if (g.position.x > this._throat)
						g.visible = false;
				});
				(this._junk || new Map()).forEach(thing => { // (... and whatever's on it)
					const g = thing.group;
					if (!g || !g.visible || g.position.x - 6 > front) return;
					pushing = true;
					g.position.x = front + 6;
					g.position.y = Math.max(6, g.position.y - dts * 40);
					if (g.position.x > this._throat)
						g.visible = false;
				});
				if (pushing && this._k > this._crunch) { // (crunching)
					this._crunch = this._k + 0.18;
					this.sound("squish");
				}
				this.shudder(0.006);
				if (this._k == 1) {
					this.packed += this.bags;
					this.bags = 0;
					this.hopperItems().length = 0; // (crushed - gone)
					this.junk();
					this._lumps.forEach(l => l.group.scale.x = 1);
					this._phase = "back";
					this.sound("click");
					this.save();
					this.setMode();
				}
			} else if (this._k == 0) { // (home)
				delete this._phase;
				this.showHeap();
				this.sound("click");
				this.setMode();
			}
		} else
			this.shudder(0);
	},
	shudder: function(amount) { // (the housing and the hopper, under load)
		const g = this.housing.group;
		g.rotation.z = amount ? (Math.random() - 0.5) * amount : 0;
	},
	onremove: function() {
		this.save();
		clearTimeout(this._dropper);
		clearTimeout(this.dripper); // (see Leaker)
		this.unfritz();
		this.unregTicker();
		this.unambient();
		this.unplug();
	},
	// the heap's lump spots ([x, y, z] - their middles): in the hopper, layer on layer, the top
	// ones up over the rim (into the collar) - capacity of them
	heapParts: function() {
		const oz = this.opts, R = oz.lump, hx = oz.hopper, W = oz.width, homes = [],
			xs = [hx[0] + R + 2, (hx[0] + hx[1]) / 2, hx[1] - R - 2], zs = [-W / 4, W / 4];
		for (let layer = 0; homes.length < oz.capacity; layer++)
			for (let j = 0; j < xs.length * zs.length && homes.length < oz.capacity; j++)
				homes.push([xs[j % xs.length] + (layer % 2 ? 3 : -3), oz.wall + R * 0.85 + layer * R * 1.4,
					zs[Math.floor(j / xs.length)] + (j % 2 ? 2 : -2)]);
		this._homes = homes;
		return homes.map((h, i) => this.lumpPart("lump" + i, oz.bagLooks[i % oz.bagLooks.length], h, i));
	},
	lumpPart: function(name, color, position, i) { // a full trash bag (a lump - and its knot)
		return {
			name: name,
			position: position,
			rotation: [0, (i || 0) * 1.7, ((i || 0) % 3 - 1) * 0.25],
			parts: [{
				name: "sack",
				sphereGeometry: this.opts.lump,
				sphereSegs: 10,
				scale: [1, 0.8, 1.1],
				material: { color: color, shininess: 90, specular: 0x444444 }
			}, {
				name: "knot",
				coneGeometry: 2.4,
				geoRadialSegs: 6,
				position: [0, this.opts.lump * 0.8, 0],
				material: { color: color, shininess: 90, specular: 0x444444 }
			}]
		};
	},
	preassemble: function() {
		const oz = this.opts, pz = oz.parts, roz = zero.core.current.room.opts,
			W = oz.width, H = oz.height, t = oz.wall, hx = oz.hopper, nx = oz.nose, rx = oz.housing,
			CL = oz.receiver[0], CH = oz.receiver[1], CW = oz.receiver[2], P2 = Math.PI / 2,
			shad = { castShadow: roz.shadows, receiveShadow: roz.shadows },
			box = (name, geo, pos, mat, rot) => CT.merge({ name: name, boxGeometry: geo, position: pos,
				rotation: rot || [0, 0, 0], material: mat || oz.paint }, shad),
			cyl = (name, geo, pos, mat, rot) => CT.merge({ name: name, cylinderGeometry: geo,
				position: pos, rotation: rot || [0, 0, 0], material: mat || oz.steel }, shad),
			mid = (a) => (a[0] + a[1]) / 2, len = (a) => a[1] - a[0],
			ceil = roz.shell && roz.shell.dimensions ? roz.shell.dimensions[1] / 2 - oz.position[1] : 220,
			cy = H + oz.collar + oz.gap, // (the chute's mouth)
			clen = Math.max(30, ceil - cy);
		oz.leakAt = oz.leakAt || [rx[0] - 18, 0, W / 2 + 8]; // (the pump's oil - out front: see Leaker)
		this._stroke = [rx[1] - oz.platen / 2 - 2, nx[0] + 6]; // (the platen's x: home - out)
		this._throat = nx[0] + 4;
		this._mouth = cy - 4;
		this._k = 0;
		pz.push(box("skid", [nx[1] - rx[0] + 6, 4, W + 8], [mid([rx[0], nx[1]]), 2, 0], oz.steel));
		pz.push({ // the ram's housing (closed - it shudders, under load: see shudder())
			name: "housing",
			position: [mid(rx), 4, 0],
			parts: [box("shell", [len(rx), H - 4, W], [0, (H - 4) / 2, 0]),
				box("seam", [len(rx) + 0.4, 2, W + 0.4], [0, H - 12, 0], oz.trim),
				box("plate", [12, 6, 0.4], [len(rx) / 2 - 12, H - 24, W / 2 + 0.2], { color: 0xd8c890, shininess: 60 }), // (its warning plate)
				box("stripe", [len(rx) - 6, 3, 0.3], [0, 8, W / 2 + 0.2], { color: 0x111111 })]
		});
		pz.push({ // the hopper: its floor and sides (open on top), the collar round it
			name: "hopper",
			position: [mid(hx), 4, 0],
			parts: [box("floor", [len(hx), t, W], [0, t / 2, 0], oz.steel),
				box("front", [len(hx), H - 4, t], [0, (H - 4) / 2, (W - t) / 2]),
				box("back", [len(hx), H - 4, t], [0, (H - 4) / 2, (t - W) / 2]),
				box("lip", [len(hx) + 2, 2, W + 2], [0, H - 4, 0], oz.trim, null),
				// the collar: sheet steel, flaring out a little, up to the chute
				box("cfront", [len(hx) + 8, oz.collar, 1], [0, H - 4 + oz.collar / 2, W / 2 + 2], oz.sheet, [-0.15, 0, 0]),
				box("cback", [len(hx) + 8, oz.collar, 1], [0, H - 4 + oz.collar / 2, -W / 2 - 2], oz.sheet, [0.15, 0, 0]),
				box("cleft", [1, oz.collar, W + 4], [-len(hx) / 2 - 2, H - 4 + oz.collar / 2, 0], oz.sheet, [0, 0, 0.15]),
				box("cright", [1, oz.collar, W + 4], [len(hx) / 2 + 2, H - 4 + oz.collar / 2, 0], oz.sheet, [0, 0, -0.15])]
		});
		pz.push({ // the nose (closed): where it all goes through, into the receiver
			name: "nose",
			position: [mid(nx), 4, 0],
			parts: [box("shell", [len(nx), H - 4, W], [0, (H - 4) / 2, 0]),
				box("flange", [3, H + 6, W + 10], [len(nx) / 2 + 1.5, (H - 4) / 2, 0], oz.trim)]
		});
		pz.push({ // the platen, and its rod back into the housing (it shoves the heap - see tick())
			name: "ram",
			position: [this._stroke[0], 4, 0],
			parts: [box("face", [oz.platen, H - 4 - t - 3, W - 2 * t - 1], [0, (H - 4 + t) / 2 - 1, 0], oz.steel),
				cyl("rod", [3, 3, len(rx) + 12, 10], [-(len(rx) + 12) / 2, H / 2 - 4, 0], oz.chrome, [0, 0, P2])]
		});
		pz.push({ // the heap (see heapParts())
			name: "heap",
			position: [0, 4, 0],
			parts: this.heapParts()
		});
		pz.push({ // the receiver: a roll-off box (on its rails and rollers), its ribs, its back doors
			name: "receiver",
			position: [nx[1] + 3 + CL / 2, 0, 0],
			parts: [box("rails", [CL, 6, CW - 16], [0, 3, 0], oz.trim),
				box("box", [CL, CH - 8, CW], [0, 6 + (CH - 8) / 2, 0], oz.bin),
				box("rim", [CL + 1, 3, CW + 1], [0, CH - 2, 0], oz.binTrim)]
				.concat([...Array(oz.ribs).keys()].map(i => {
					const x = -CL / 2 + (i + 0.5) * CL / oz.ribs;
					return [box("ribf" + i, [3, CH - 12, 2.5], [x, 6 + (CH - 8) / 2, CW / 2 + 1.2], oz.binTrim),
						box("ribb" + i, [3, CH - 12, 2.5], [x, 6 + (CH - 8) / 2, -CW / 2 - 1.2], oz.binTrim)];
				}).flat())
				.concat([-1, 1].map(s => cyl("roller" + s, [3.5, 3.5, CW - 12, 10], [s * (CL / 2 - 8), 3.5, 0], oz.trim, [P2, 0, 0])))
				.concat([box("doors", [1.5, CH - 14, CW - 6], [CL / 2 + 0.8, 6 + (CH - 8) / 2, 0], oz.binTrim)])
				.concat([-1, 1].map(s => cyl("bar" + s, [0.9, 0.9, CH - 10, 6], [CL / 2 + 2.6, 6 + (CH - 8) / 2, s * CW / 4], oz.steel)))
				.concat([box("stencil", [0.3, 6, CW * 0.5], [CL / 2 + 1.7, CH - 22, 0], { color: 0xe8e2d0 })])
		});
		pz.push({ // the power unit: an oil tank, the motor on it (along x), the pump, and its hoses
			name: "hpu",
			position: [rx[0] - 17, 0, 0],
			parts: [box("tank", [30, 34, W - 10], [0, 17, 0], oz.paint),
				box("cap", [6, 2, 6], [6, 35, -W / 4], oz.trim),
				cyl("motor", [8, 8, 22, 16], [-1, 44, 4], oz.motor, [0, 0, P2]),
				cyl("fan", [8.4, 8.4, 3, 16], [-13, 44, 4], oz.trim, [0, 0, P2]),
				cyl("pump", [5, 5, 10, 12], [14, 42, 4], oz.trim, [0, 0, P2]),
				cyl("hose0", [1.2, 1.2, 20, 6], [16, 30, -8], { color: 0x111111, shininess: 50 }, [0.3, 0, 0.9]),
				cyl("hose1", [1.2, 1.2, 20, 6], [16, 26, -14], { color: 0x111111, shininess: 50 }, [-0.2, 0, 1.1])]
		});
		pz.push({ // the chute: down from the ceiling, its seams, a cleanout hatch, and its rubber flap
			name: "chute",
			position: [mid(hx), cy, 0],
			parts: [cyl("tube", [oz.chuteRadius, oz.chuteRadius, clen, 20], [0, clen / 2, 0], oz.chuteSteel),
				cyl("hood", [oz.chuteRadius + 2, oz.chuteRadius + 4, 6, 20, 1, true], [0, 3, 0],
					CT.merge({ side: THREE.DoubleSide }, oz.chuteSteel)),
				box("hatch", [16, 20, 1.2], [0, 46, oz.chuteRadius + 0.3], oz.trim),
				box("latch", [2, 4, 2], [7, 46, oz.chuteRadius + 1.4], oz.steel)]
				.concat([...Array(Math.floor(clen / 40)).keys()].map(i => cyl("seam" + i,
					[oz.chuteRadius + 0.8, oz.chuteRadius + 0.8, 1.6, 20], [0, 22 + i * 40, 0], oz.trim)))
				.concat([{ // (hinged at the back: it kicks open as a bag drops through - see tick())
					name: "flap",
					position: [0, 0, -oz.chuteRadius + 1],
					parts: [box("rubber", [oz.chuteRadius * 1.8, 0.8, oz.chuteRadius * 1.9],
						[0, 0, oz.chuteRadius - 1], { color: 0x1a1a1a, shininess: 10 })]
				}])
		});
		pz.push(this.lumpPart("falling", oz.bagLooks[0], [mid(hx), cy, 0])); // (the bag on its way down)
		pz.push(CT.merge(oz.controls, { // its control box (on the housing's front): the button
			thing: "Panel",
			name: "controls",
			position: [mid(rx) + 10, 40, W / 2 + 2],
			baseColor: 0x2a2a2a,
			button: [{
				appliance: this.name, order: "toggle", color: 0x10a020
			}]
		}));
		[["diode", 0], ["fulldiode", 6]].forEach(d => pz.push({ // running (green - amber), full (red)
			name: d[0],
			intensity: 0.15,
			color: 0x000000,
			position: [mid(rx) - 4 + d[1], 50, W / 2 + 0.9],
			circuit: oz.circuit,
			diode: true, // (a glowing dot, not a light - see Bulb.diodeParts())
			subclass: zero.core.Appliance.Bulb
		}));
	},
	init: function(opts) {
		this.opts = CT.merge(opts, {
			width: 64, // (z)
			height: 60, // (the housing's, the hopper's, the nose's)
			wall: 3,
			housing: [-75, -15], // (x: from - to)
			hopper: [-15, 40],
			nose: [40, 70],
			platen: 5,
			collar: 20, // (its height, over the hopper)
			gap: 14, // (between the collar's top and the chute's mouth)
			chuteRadius: 20,
			receiver: [160, 96, 80], // (length, height, width)
			ribs: 6,
			lump: 12, // (a bag's radius)
			bags: 5, // (on the heap, to start)
			chute: "building", // (its chute - where its hatches send things: see ChuteHatch)
			brim: 15, // (full: the red light)
			capacity: 22, // (backed up: no more)
			wait: [25, 70], // (seconds between bags)
			strokeTime: 4, // (seconds - out)
			returnTime: 3, // (... and back)
			catchUp: 1800, // (seconds - at most - see catchUp())
			bagLooks: [0x141414, 0x1e261c, 0xd6d4cc, 0x141414, 0x2a2a34, 0x141414],
			paint: { color: 0x2f5a8a, shininess: 30, specular: 0x222222 }, // (faded blue)
			trim: { color: 0x2a2a2a, shininess: 30 },
			sheet: { color: 0x8a8c88, shininess: 40, side: THREE.DoubleSide },
			steel: { color: 0x6e7072, shininess: 50, specular: 0x444444 },
			chrome: { color: 0xc8ccd0, shininess: 120, specular: 0x888888 },
			motor: { color: 0x3a4a3e, shininess: 40 },
			chuteSteel: { color: 0x7c7e7a, shininess: 45, specular: 0x333333 },
			bin: { color: 0x3c6a44, shininess: 20 }, // (the receiver: green, beat up)
			binTrim: { color: 0x2e5236, shininess: 20 },
			// its leak (see Leaker): hydraulic oil - dark, and slow
			puddle: { halfSphere: 30 },
			oil: { color: 0x2a1c08, shininess: 140, specular: 0x886644 },
			drip: {
				rate: 8000,
				size: 0.012
			},
			ambients: ["fan"],
			ambon: false,
			audroot: "zero.core.Appliance"
		}, this.opts);
		// its puddle: oil, whatever its size (see Hoist - CT.merge() is shallow)
		this.opts.puddle = CT.merge(this.opts.puddle, { halfSphere: 30, material: this.opts.oil });
		this.bags = this.opts.bags;
		this.packed = 0;
		this.onReady(() => { // (as it was left, this session - see save(), catchUp())
			const st = zero.core.Appliance.Compactor.state[this.stateKey()];
			if (st) {
				this.bags = st.bags;
				this.packed = st.packed;
				this.catchUp();
			}
			this._lumps = this._homes.map((h, i) => this.heap["lump" + i]);
			this.falling.group.visible = false;
			this.showHeap();
			this.setMode();
			this.regTicker();
			this.schedule();
		});
	}
}, zero.core.Appliance.Leaker);

zero.core.Appliance.Compactor.state = {}; // (this session - stateKey() -> { bags, packed, at })

// what's been sent down each chute (see ChuteHatch), this session - chute -> [{ name, variety,
// item, home }] - in its compactor's hopper (see Compactor.junk()), till it's crushed
zero.core.Appliance.Compactor.hoppers = {};
// oz: a carried Item's opts (see Person.carry()) - down chute (eg "building"): into its hopper (and,
// if its compactor's here, on its heap now)
zero.core.Appliance.Compactor.chuted = function(chute, oz) {
	const zca = zero.core.Appliance, hz = zca.Compactor.hoppers, r = zero.core.current.room;
	chute = chute || "building";
	hz[chute] = hz[chute] || [];
	hz[chute].push({ name: oz.name, variety: oz.variety, item: oz.item || { name: oz.name }, home: oz.home });
	r && r.perKind && r.perKind("compactor", c => c.isReady() && c.opts.chute == chute && c.junk());
};
// (a hopper's entry - see chuted()) carried again (Person.carry()), as its kind's carriable() has
// it - its home still where it came from (so it goes back there, eg as we leave: see Person.putBack())
zero.core.Appliance.Compactor.carriable = function(entry) {
	const zc = zero.core;
	if (entry.variety == "food")
		return zc.Item.carriable(entry.item, entry.home);
	if (entry.variety == "tape")
		return zc.Tape.carriable(entry.item, entry.home);
	return zc.Tool.carriable(entry.item, entry.home);
};
// (a hopper's entry) its look, lying on the heap: food (zero.base.food), a tape, or a tool (its held
// look - zero.base.items) - else a crumpled something
zero.core.Appliance.Compactor.look = function(entry) {
	const zc = zero.core, it = entry.item;
	let look;
	if (entry.variety == "food")
		look = { scale: [0.6, 0.6, 0.6], parts: [zero.base.food.get(it.food || it.name)] };
	else if (entry.variety == "tape")
		look = { parts: zc.Tape.parts(it) };
	else {
		const tmp = zc.Tool.template(it);
		look = Object.keys(tmp).length ? Object.assign({}, tmp) : null;
	}
	if (!look)
		look = { sphereGeometry: 4, sphereSegs: 6, material: { color: 0x8a8070 } };
	["variety", "rest", "name", "kind"].forEach(k => delete look[k]);
	look.name = "look";
	return look;
};
