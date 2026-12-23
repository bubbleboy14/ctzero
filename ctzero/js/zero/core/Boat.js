// a boat: ridden like a horse (see zero.core.Doer.ride() - its interface: onReady, position(), rider, saddleUp(),
// ambience(), unmount() - and Room.getMounts(), vu.clix's ride button: opts.mount). the rider steers as if walking
// (twice as fast - see Controls.go()), the boat follows - kept on its water (opts.water: a Pool's name - its bounds, less
// opts.margin), bobbing and rolling a little. mounting brings the rider aboard (onmount()); getting off puts them on
// the nearest shore (landing(): opts.shores - [{ z, y }], along a river running along x - or, without any, beside it,
// at its own height). a punt: a flat-bottomed hull (opts.length, width, depth), a pole, a lantern at its bow (opts.lantern).
// position: on the water's surface (its keel's just under it)
zero.core.Boat = CT.Class({
	CLASSNAME: "zero.core.Boat",
	water: function() {
		const wn = this.opts.water, r = zero.core.current.room;
		return wn && r && r.objects.find(o => o.name == wn);
	},
	// (where it may go: its water's bounds - world - less a margin)
	limits: function() {
		const w = this.water(), m = this.opts.margin;
		if (!w || !w.bounds) return null;
		const b = w.bounds;
		return { x: [b.min.x + m[0], b.max.x - m[0]], z: [b.min.z + m[1], b.max.z - m[1]] };
	},
	saddleUp: function(placerPos) { // (the rider: on its seat)
		const p = this.position(), oz = this.opts;
		placerPos.x = p.x;
		placerPos.z = p.z;
		placerPos.y = p.y + oz.seat + (this._hip || 0); // (its hips - not its middle - on the seat: see onmount())
	},
	onmount: function(per) { // (aboard: the rider's springs, where it is - it follows them from here)
		const bod = per.body, pel = bod.bones && bod.bones[0]; // (the pelvis: how far under the body's own position)
		bod.setPositioners(this.position(), false, true);
		this._hip = pel ? bod.placer.position.y - pel.getWorldPosition(new THREE.Vector3()).y : 0;
		this.moved = true; // (Doer's mount() starts its sound - off, till it moves: see tick())
	},
	// where a rider gets off: the nearest shore (opts.shores), across from where it is - else beside it
	landing: function() {
		const p = this.position(), sz = this.opts.shores;
		if (!sz || !sz.length)
			return new THREE.Vector3(p.x, p.y, p.z + this.opts.width);
		const s = sz.reduce((a, b) => Math.abs(a.z - p.z) < Math.abs(b.z - p.z) ? a : b);
		return new THREE.Vector3(p.x, s.y, s.z);
	},
	unmount: function() {
		this.ambience();
		delete this.rider;
	},
	tick: function(dts) {
		if (!this.isReady()) return;
		const r = this.rider, gr = this.group.rotation, oz = this.opts, t = Date.now() / 1000;
		if (r && r.body) {
			const rs = r.body.springs, lim = this.limits();
			if (lim) // (its water's edge: the rider's steering stops there)
				[["weave", "x"], ["slide", "z"]].forEach(([s, d]) => {
					const v = rs[s].value, c = Math.max(lim[d][0], Math.min(lim[d][1], v));
					if (c != v) {
						rs[s].value = rs[s].target = c;
						rs[s].boost = 0;
					}
				});
			const moving = Math.abs(rs.weave.value - this.position().x) + Math.abs(rs.slide.value - this.position().z) > 0.05;
			this.adjust("position", "x", rs.weave.value);
			this.adjust("position", "z", rs.slide.value);
			gr.y = r.body.group.rotation.y + oz.heading;
			if (moving != this.moved) { // (paddling: its sound while it moves)
				this.moved = moving;
				this.ambience(moving ? "walk" : null);
			}
		}
		this.adjust("position", "y", this._floatY + Math.sin(t * 1.3) * oz.bob); // (bobbing - and rolling, a little)
		gr.z = Math.sin(t * 0.9) * oz.roll;
		gr.x = Math.sin(t * 0.7 + 1) * oz.roll * 0.5;
	},
	preassemble: function() {
		const oz = this.opts, pz = oz.parts, L = oz.length, hl = L / 2, W = oz.width, hw = W / 2, D = oz.depth,
			wood = { color: oz.color, shininess: 12 }, dark = { color: oz.trim, shininess: 8 },
			box = (name, dims, pos, mat) => pz.push({ name: name, boxGeometry: dims, position: pos, material: mat, texture: oz.texture });
		// the hull: its bottom (just under the water), sides, ends raked up a little; a thwart (the seat) amidships
		box("bottom", [L, 4, W], [0, -2, 0], wood);
		box("sideleft", [L, D, 3], [0, D / 2 - 2, hw - 1.5], dark);
		box("sideright", [L, D, 3], [0, D / 2 - 2, -hw + 1.5], dark);
		box("bow", [3, D + 4, W], [hl - 1.5, D / 2, 0], dark);
		box("stern", [3, D + 4, W], [-hl + 1.5, D / 2, 0], dark);
		box("gunwaleleft", [L + 2, 2, 5], [0, D - 1, hw - 1.5], wood);
		box("gunwaleright", [L + 2, 2, 5], [0, D - 1, -hw + 1.5], wood);
		box("thwart", [16, 3, W - 6], [0, oz.seat - 3, 0], wood);
		// the pole: laid along it, on the thwart and the bow
		pz.push({ name: "pole", cylinderGeometry: [1, 1, L * 0.95, 8], position: [0, D + 1, hw - 8],
			rotation: [0, 0, Math.PI / 2 - 0.02], material: { color: 0x4a3a2c } });
		oz.lantern && pz.push({ // (on a post at the bow - its own light)
			name: "lanternpost",
			cylinderGeometry: [1.2, 1.2, oz.lantern, 8],
			position: [hl - 10, oz.lantern / 2, 0],
			material: { color: 0x2e241c },
			parts: [{
				name: "lamp",
				cylinderGeometry: [4, 5, 10, 8],
				position: [0, oz.lantern / 2 + 3, 0],
				material: { color: 0xffc070, emissive: 0xc07020 }
			}, {
				name: "light",
				thing: "Light",
				kind: "lighting",
				variety: "point",
				color: 0xffb060,
				intensity: 0.8,
				distance: 300,
				position: [0, oz.lantern / 2 + 3, 0]
			}]
		});
	},
	init: function(opts) {
		this.opts = opts = CT.merge(opts, {
			kind: "boat",
			mount: true, // (ridden - see Room.getMounts(), vu.clix)
			free: true, // (it keeps itself on its water - its rider's not bounded by the room's solids: see Room.ebound())
			length: 260,
			width: 70,
			depth: 24, // (its sides - off its bottom)
			seat: 18, // (the rider's hips, off its position: on the thwart - see saddleUp())
			margin: [140, 45], // (from its water's edge: x - along it - and z)
			heading: -Math.PI / 2, // (its bow's +x: turned so it points where its rider faces, +z)
			bob: 1.2,
			roll: 0.025,
			color: 0x3a2e24,
			trim: 0x2e241c,
			texture: "/maps/one/hardwood.jpg",
			lantern: 0, // (a post this tall, with a lantern on it - 0: none)
			audroot: "zero.core.Pool", // (its sound, moving: a pool's swim - see tick())
			ambients: ["swim"]
		}, this.opts);
		this.onReady(() => {
			this._floatY = this.position().y;
			if (this._audios && this._audios.swim) // (Doer's mount() asks for "walk")
				this._audios.walk = this._audios.swim;
			this.regTicker && this.regTicker();
		});
	}
}, zero.core.Thing);
