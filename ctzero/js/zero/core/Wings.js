// a pair (or with a bug's, two) of wings - on a body's back (kind "wings", on its ribs: see vu.menu.Hair, on the
// tweak page), or on whatever else. at rest they're part folded, swaying a bit; in the air they open up and beat.
// opts (see zero.base.body.wings):
//   style: one of zero.core.Wings.styles (none: no wings)
//   size: 1 for full
//   spread: how open they are at rest - 0 (folded) to 1 (as in flight)
//   flap: how fast they beat, over the style's own speed (0: still)
//   gap: how far each is from the middle
//   material: over the style's
zero.core.Wings = CT.Class({
	CLASSNAME: "zero.core.Wings",
	preassemble: function() {
		const oz = this.opts, style = zero.core.Wings.styles[oz.style];
		if (!style) return;
		this.style = style;
		oz.material = CT.merge(oz.material, style.material);
		const mat = this.material = this.getMaterial({ // (just the one: parts are shaded by vertex - bones, veins, quills...)
			vertexColors: THREE.VertexColors,
			side: THREE.DoubleSide
		});
		for (const side of [1, -1])
			style.wings.forEach((w, i) => oz.parts.push({
				name: "wing" + side + i,
				position: [side * oz.gap, w.y || 0, w.z || 0],
				geometry: zero.core.Wings.geometry(w.build, side),
				matinstance: mat,
				parts: w.outer ? [{
					name: "outer",
					position: [side * w.outer.at[0], w.outer.at[1], 0],
					geometry: zero.core.Wings.geometry(w.outer.build, side),
					matinstance: mat
				}] : []
			}));
	},
	assembled: function() {
		// (not counted in anyone's bounds - they'd be too wide for doorways: see THREE.Box3.expandByObject())
		this.group.traverse = function() {};
		this.style && this.pose();
		this._.built();
	},
	setColor: function(col) {
		if (this.material)
			this.material.color = new THREE.Color(col);
	},
	// size, spread, flap - right away (saving's up to the caller)
	setWings: function(wopts) {
		this.opts = CT.merge(wopts, this.opts);
		("size" in wopts) && this.scale(wopts.size);
		this.style && this.pose();
	},
	// airborne: flying, or on the way up or down from a jump
	aloft: function(body) {
		const bob = body && body.springs.bob;
		return !!body && !!(body.flying || (core.config.ctzero.gravity && !bob.floored
			&& Math.abs(bob.hard ? bob.boost : bob.velocity) > 150)); // (a hard spring's speed is its boost: see Spring.tick())
	},
	pose: function() {
		const oz = this.opts, air = this.air, open = oz.spread + (1 - oz.spread) * air, mix = (pair) => pair[0] + (pair[1] - pair[0]) * open,
			idle = 1 - air, sin = Math.sin;
		this.style.wings.forEach((w, i) => {
			const beat = sin(this.beat - (w.lag || 0)), sway = sin(this.sway - (w.lag || 0)),
				flit = w.flit ? w.flit * idle * Math.max(0, sin(this.sway * 0.37) - 0.9) * 10 * sin(this.beat) : 0, // (now and then, a flutter)
				yaw = mix(w.yaw) + w.amp * air * beat + 0.05 * idle * sway + flit, lift = mix(w.lift) + 0.02 * idle * sway;
			for (const side of [1, -1]) {
				const wing = this["wing" + side + i], rot = wing.rotation();
				rot.y = side * yaw;
				rot.z = side * lift;
				if (w.outer) {
					const orot = wing.outer.rotation();
					orot.z = side * mix(w.outer.bend);
					orot.y = side * (w.outer.amp * air * sin(this.beat - 1) + 0.04 * idle * sin(this.sway - 1));
				}
			}
		});
	},
	tick: function(skeleton, body) {
		const zcu = zero.core.util, flap = this.opts.flap;
		if (!this.style || !this.isReady()) return;
		this.air += ((this.aloft(body) ? 1 : 0) - this.air) * Math.min(1, zcu.dts * 5);
		this.beat += zcu.dts * this.style.speed * flap;
		this.sway += zcu.dts * 1.3 * flap;
		this.pose();
	},
	vizbit: function() {
		return this["wing10"] && this["wing10"].thring;
	},
	init: function(opts) {
		this.opts = opts = CT.merge(opts, {
			size: 1,
			spread: 0.35,
			flap: 1,
			gap: 2.2,
			position: [0, 16, -6.2] // (the shoulder blades, from the ribs)
		}, this.opts);
		opts.scale = [opts.size, opts.size, opts.size];
		this.air = this.beat = this.sway = 0;
		this.isCustom = true; // for tick (see Body.tick())
	}
}, zero.core.Thing);

// building blocks: a wing's drawn flat (x: out, y: up, z: forward), for the left, as sheets - grids over
// u (0 - 1) and v (0 - 1), each point and its shade (times the material's color) up to at(u, v): [x, y, z, shade]
zero.core.Wings.geometry = function(build, side) {
	const pos = [], col = [], index = [], geo = new THREE.BufferGeometry(), sheet = (nu, nv, at) => {
		const base = pos.length / 3;
		for (let i = 0; i <= nu; i++)
			for (let j = 0; j <= nv; j++) {
				const p = at(i / nu, j / nv);
				pos.push(side * p[0], p[1], p[2]);
				col.push(p[3], p[3], p[3]);
				if (i < nu && j < nv) {
					const a = base + i * (nv + 1) + j, b = a + nv + 1;
					index.push(a, b, a + 1, b, b + 1, a + 1);
				}
			}
	};
	build({
		sheet: sheet,
		// a bone, vein, or such: from a to b ([x, y, z]), tapering from radius r to r2
		limb: (a, b, r, r2, shade) => {
			const d = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / d, ny = (b[0] - a[0]) / d;
			sheet(4, 7, (u, v) => {
				const t = v * Math.PI * 2, q = r + (r2 - r) * u, c = Math.cos(t) * q;
				return [a[0] + (b[0] - a[0]) * u + nx * c, a[1] + (b[1] - a[1]) * u + ny * c,
					a[2] + (b[2] - a[2]) * u + Math.sin(t) * q, shade];
			});
		},
		// a feather, from its root (x, y, z), pointing along angle (0: out, PI / 2: up), raised along its quill
		feather: (x, y, z, angle, length, width, shade) => {
			const c = Math.cos(angle), s = Math.sin(angle), face = z < 0 ? -1 : 1;
			sheet(7, 4, (u, v) => {
				const k = v * 2 - 1, w = width * Math.min(1, 0.35 + 2.2 * u) * Math.sqrt(Math.max(0.002, 1 - Math.pow(u, 7))), // (never quite to nothing: it'd have no normal)
					l = length * u, o = k * w;
				return [x + c * l - s * o, y + s * l + c * o, z + face * 0.22 * (1 - Math.abs(k)) - 0.6 * u * u,
					shade * (k ? 1 - 0.22 * Math.abs(k) - (k < 0 ? 0.1 : 0) : 0.66) * (0.8 + 0.2 * u)];
			});
		}
	});
	geo.setIndex(index);
	geo.addAttribute("position", new THREE.BufferAttribute(new Float32Array(pos), 3));
	geo.addAttribute("color", new THREE.BufferAttribute(new Float32Array(col), 3));
	geo.addAttribute("uv", new THREE.BufferAttribute(new Float32Array(pos.length / 3 * 2).map((n, i) =>
		(i % 2) ? pos[(i - 1) / 2 * 3 + 1] / 40 + 0.5 : pos[i / 2 * 3] * side / 40), 2));
	geo.computeVertexNormals();
	return geo;
};

// the styles. wings: each pair (the first's the upper) - build (the part by the body), outer (hinged on it, at a
// point), and how they're held - [folded, open]: yaw (swept back), lift, bend (the outer part's, in its own
// plane) - and how far they beat (amp), behind the first pair by lag. speed: of a beat. flit: an idle flutter
zero.core.Wings.styles = function() {
	const PI = Math.PI, sin = Math.sin, cos = Math.cos, mix = (a, b, t) => a + (b - a) * t;

	// bat: a membrane slung between an arm, long fingers, and the body
	const wrist = [13, 11], tips = [[27, 5], [22, -13], [12, -24], [2, -26]], BONE = 0.5,
		skin = (u, v) => 0.82 + 0.18 * sin(PI * v) * u, // (thinner, so lighter, between the fingers)
		finger = (f, w) => [w[0] + f[0], w[1] + f[1]], inner = finger(tips[3], wrist);
	const bat = {
		speed: 9,
		material: { color: 0x44262c, shininess: 25, specular: 0x332222 },
		wings: [{
			yaw: [1.05, 0.35], lift: [-0.1, 0.12], amp: 0.6,
			build: b => {
				b.sheet(12, 10, (u, v) => { // (out along the arm, and down: between the body and the last finger)
					const d = v * (1 - 0.22 * sin(PI * u)),
						top = [wrist[0] * u, wrist[1] * u], bot = [mix(0.5, inner[0], u), mix(-13, inner[1], u)];
					return [mix(top[0], bot[0], d), mix(top[1], bot[1], d), -1.6 * sin(PI * u) * sin(PI * v * 0.6), skin(v, u)];
				});
				b.limb([0, 0, 0], [wrist[0], wrist[1], 0], 1.1, 0.75, BONE);
				b.limb([wrist[0], wrist[1], 0], [wrist[0] + 1, wrist[1] + 3.6, 0.6], 0.6, 0.02, 1.5); // (its claw)
			},
			outer: {
				at: wrist, bend: [-1.15, 0], amp: 0.45,
				build: b => {
					for (let i = 0; i < 3; i++)
						b.sheet(10, 10, (u, v) => {
							const r = u * (1 - 0.24 * sin(PI * v)), p = tips[i], q = tips[i + 1];
							return [mix(p[0], q[0], v) * r, mix(p[1], q[1], v) * r, -1.5 * sin(PI * v) * u, skin(u, v)];
						});
					tips.forEach((t, i) => b.limb([0, 0, 0], [t[0], t[1], 0], i ? 0.5 : 0.65, 0.08, BONE));
				}
			}
		}]
	};

	// bird: rows of feathers, off of an arm - long flight feathers, with shorter ones over their roots, on both faces
	const hand = [13, 10], row = (b, n, at) => { for (let i = 0; i < n; i++) b.feather(...at(i / (n - 1), i)); },
		both = (b, n, at) => [1, -1].forEach(f => row(b, n, (t, i) => { const a = at(t, i); a[2] *= f; return a; }));
	const bird = {
		speed: 7,
		material: { color: 0xc2beb6, shininess: 12, specular: 0x222222 },
		wings: [{
			yaw: [0.95, 0.3], lift: [0.05, 0.15], amp: 0.55,
			build: b => {
				row(b, 9, (t, i) => [hand[0] * t, hand[1] * t, 0.06 * i, mix(-1.75, -1.15, t), mix(15, 23, t), 1.9, 0.9]);
				both(b, 9, (t, i) => [hand[0] * t, hand[1] * t, 0.75 + 0.05 * i, mix(-1.8, -1.1, t), mix(9, 12, t), 1.7, 0.96]);
				both(b, 10, (t, i) => [hand[0] * t, hand[1] * t, 1.1 + 0.04 * i, mix(-1.8, -1, t), mix(5, 6.5, t), 1.4, 1]);
				b.limb([-0.5, -0.5, 0], [hand[0], hand[1], 0], 1.5, 1.35, 1);
			},
			outer: {
				at: hand, bend: [-1, 0], amp: 0.4,
				build: b => {
					const h = t => [8 * t, 3.5 * t];
					row(b, 10, (t, i) => [...h(t), 0.06 * (9 - i) - 0.2, mix(-1.15, 0.2, t), mix(23, 29, sin(t * PI * 0.7)), 1.9, 0.88]);
					both(b, 9, (t, i) => [...h(t), 0.7 + 0.05 * i, mix(-1.1, 0.25, t), mix(12, 13, t), 1.6, 0.95]);
					both(b, 8, (t, i) => [...h(t), 1 + 0.04 * i, mix(-1, 0.3, t), 6.5, 1.3, 1]);
					b.limb([0, 0, 0], [8, 3.5, 0], 1.35, 0.6, 1);
				}
			}
		}]
	};

	// bug: two clear, veined pairs, like a dragonfly's
	const clear = (length, width, angle) => b => {
		const c = cos(angle), s = sin(angle), VEIN = 0.12,
			// (along it, and across: -1 its trailing edge - the fuller one - 1 its leading one)
			at = (u, k, z, shade) => {
				const w = width * Math.pow(sin(PI * Math.pow(0.04 + 0.96 * u, 0.75)), 0.6) * (k < 0 ? 1.25 : 0.55) + 0.25 * (1 - u), x = length * u, y = k * w;
				return [x * c - y * s, x * s + y * c, z + 0.5 * sin(PI * u), shade];
			}, vein = (n, r, path) => [0.05, -0.05].forEach(z => b.sheet(n, 1, (u, v) => {
				const p = path(u), q = path(Math.min(1, u + 0.02)), o = path(Math.max(0, u - 0.02)), e = at(p[0], p[1], z, VEIN),
					f = at(q[0], q[1], z), g = at(o[0], o[1], z), dx = f[0] - g[0], dy = f[1] - g[1], d = Math.hypot(dx, dy) || 1, k = (v - 0.5) * 2 * r;
				return [e[0] - dy / d * k, e[1] + dx / d * k, e[2], VEIN];
			}));
		b.sheet(24, 8, (u, v) => at(u, v * 2 - 1, 0, 1));
		vein(24, 0.22, u => [u * 0.995, 0.97]); // (its edges)
		vein(24, 0.1, u => [u * 0.995, -0.98]);
		[0.45, 0, -0.35, -0.68].forEach(k => vein(20, 0.11, u => [u * (0.97 - 0.12 * Math.abs(k)), k * Math.min(1, 0.2 + 1.4 * u)]));
		for (let i = 1; i < 12; i++) // (across)
			vein(8, 0.06, u => [0.1 + i * 0.072 + 0.02 * sin(i * 5 + u * 9), 0.97 - 1.94 * u]);
	};
	const bug = {
		speed: 32,
		material: { color: 0xbfeaf2, shininess: 140, specular: 0xffffff, transparent: true, opacity: 0.55, depthWrite: false },
		wings: [{
			y: 1, yaw: [0.8, 0.2], lift: [-0.15, 0.1], amp: 0.4, flit: 0.12,
			build: clear(36, 5.2, 0.42)
		}, {
			y: -2, z: 0.4, yaw: [0.7, 0.2], lift: [-0.15, 0], amp: 0.4, flit: 0.12, lag: 1.2,
			build: clear(28, 5.4, -0.38)
		}]
	};
	return { bat: bat, bird: bird, bug: bug };
}();
