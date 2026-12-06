CT.scriptImport("zero.lib.wasm.ammo");

// adapted from: https://threejs.org/examples/physics_ammo_cloth.html
// and: https://www.bluemagnificent.com/physics_tut/final_kinematic.html

zero.core.ammo = {
	_: {
		softs: [],
		rigids: [],
		kinematics: [],
		onreadies: [],
		consts: {
			margin: 0.05,
			// bullet's own soft body damping (kDP) damps absolute velocity - it calms cloth, but
			// also kills swinging/flaring and slows cloth getting out of a limb's way. so it's
			// off by default (per cloth: tweaks.kDP) in favor of relDamping: damping of each
			// node's velocity relative to its frame's motion (see settle()) - without some, cloth
			// under real gravity never settles (it sloshed at ~13 units/s, even with no colliders)
			damping: 0,
			relDamping: 0.05, // per tick; per cloth: opts.relDamping
			// kinematics moving farther than this (position + rotation * reach) in a tick get the
			// tick split into substeps (up to maxSubsteps), interpolating them - bullet doesn't,
			// so a fast limb (eg a walk step's hip swing) would jump through cloth
			substep: 2,
			maxSubsteps: 4,
			// anchors at full strength + hardness (were 0.5, and bullet's default kAHR 0.7) - under
			// real gravity, softer anchors let a cloth's anchored edge sag ~1.6 below its frame.
			// per cloth: opts.anchorInfluence, tweaks.kAHR
			anchorInfluence: 1,
			anchorHardness: 1,
			leap: 15, // a kinematic moving farther than this in one tick teleported (see moveKinematic(), leap())
			// cloth-vs-collider contact samples each collider's distance field on a lazily
			// built, cached grid - bullet's default voxel (0.25) is meant for meters, and our
			// units are ~55x smaller, so every limb motion built thousands of new tiny cells:
			// a walking body's cloth took ~300ms/tick, vs ~5ms at rest. see sdfVoxel()
			sdfVoxel: 2, // 1-2: ~same contacts, 6-17x faster than 0.25; 3 starts missing (the skirt)
			// ~real gravity at our scale (a body is ~95 units tall, so 1 unit ~ 1.8cm) - it was
			// -9.8, ie ~55x too weak: cloth floated, and anything that lifted it got it stuck.
			// a Cloth (or its Garment) can scale it with opts.gravity (see gravitate())
			gravityConstant: -540
		},
		STATE: {
			DISABLE_DEACTIVATION: 4
		},
		FLAGS: {
			CF_KINEMATIC_OBJECT: 2
		},
		// collision filter groups for colliders (a collider preset's group - see kinematic()),
		// so a cloth can pass through some (its opts.ignore - see softBody()): eg a pant leg
		// ignores the other leg's colliders (the thighs' overlap - there's no room between
		// them for cloth) and the pelvis's (which the seat covers). bullet's own: 1 default, 2 static
		groups: {
			left: 64,
			right: 128,
			pelvis: 256,
			arms: 512,
			head: 1024,
			torso: 2048
		},
		defQuat: {
			x: 0, y: 0, z: 0, w: 1
		},
		geometry2shape: {
			BoxGeometry: "btBoxShape",
			ConeGeometry: "btConeShape",
			SphereGeometry: "btSphereShape",
			CylinderGeometry: "btCylinderShape"
		},
		shape: function(thring, s) {
			const ammo = zero.core.ammo, _ = ammo._, geo = thring.geometry,
				t = geo && geo.type, pars = geo && geo.parameters,
				shaper = Ammo[_.geometry2shape[t] || "btBoxShape"], cap = thring.userData.capsule;
			s = s || thring.scale;
			if (cap) // [radius, height of the straight middle] - y axis, rounded ends
				return new Ammo.btCapsuleShape(cap[0], cap[1]);
			if (t == "SphereGeometry")
				return new shaper(pars.radius);
			if (t == "ConeGeometry")
				return new shaper(pars.radius, pars.height);
			if (t == "CylinderGeometry") {
				let r = pars.radiusTop;
				return new shaper(ammo.vector(r, pars.height / 2, r));
			}
			// BoxGeometry (default)
			return new shaper(ammo.vector(s.x / 2, s.y / 2, s.z / 2));
		},
		rigid: function(thring, s, mass, friction, group) { // group: a collider's (see kinematic())
			const ammo = zero.core.ammo, _ = ammo._,
				transform = ammo.transform(),
				localInertia = ammo.vector(0, 0, 0),
				motionState = new Ammo.btDefaultMotionState(transform),
				colShape = _.shape(thring, s);
			colShape.setMargin(_.consts.margin);
			colShape.calculateLocalInertia(mass, localInertia);
			const rbInfo = new Ammo.btRigidBodyConstructionInfo(mass, motionState, colShape, localInertia);
			if (friction)
				rbInfo.m_friction = friction;
			const body = new Ammo.btRigidBody(rbInfo);
			mass && body.setActivationState(_.STATE.DISABLE_DEACTIVATION);
			// just its own bit (see _.groups), colliding only with the default group (1: cloth,
			// dynamic rigids). NOT also the static bit: bullet pairs things when any group bit
			// meets the other's mask, so a cloth ignoring a group (masking out its bit) still
			// met it through the static bit - the pant legs' ignores did nothing
			if (group)
				_.physicsWorld.addRigidBody(body, _.groups[group], 1);
			else
				_.physicsWorld.addRigidBody(body);
			return body;
		},
		patch: function(cloth, anchor) {
			const ammo = zero.core.ammo, _ = ammo._, coz = cloth.opts,
				width = coz.width, height = coz.height,
				winfo = _.physicsWorld.getWorldInfo(),
				offer = anchor.getWorldPosition(_.positioner),
				pos = zero.core.util.dimsum(null, coz.displacement, offer);

			if (coz.ellipsoid) // ellipsoid  is jank and seems broken....
				return _.softBodyHelpers.CreateEllipsoid(winfo,
					ammo.vector(pos.x, pos.y, pos.z),
					ammo.vector(cloth.scale.x, cloth.scale.y, cloth.scale.z), 16);

			const fdim = coz.flatDim, hw = width / 2, hh = height / 2,
				fy = fdim == "y", y01 = fy ? pos.y : (pos.y + height);

			let evenX, oddX, evenZ, oddZ;
			evenX = oddX = pos.x;
			evenZ = oddZ = pos.z;
			if (fy) {
				evenX -= hw;
				oddX += hw;
				evenZ += hh;
				oddZ -= hh;
			} else if (fdim == "x") {
				evenZ += hw;
				oddZ -= hw;
			} else {
				evenX -= hw;
				oddX += hw;
			}

			const c00 = ammo.vector(evenX, y01, evenZ),
				c01 = ammo.vector(oddX, y01, evenZ),
				c10 = ammo.vector(evenX, pos.y, oddZ),
				c11 = ammo.vector(oddX, pos.y, oddZ);
			return _.softBodyHelpers.CreatePatch(winfo,
					c00, c01, c10, c11, coz.numSegsZ + 1, coz.numSegsY + 1, 0, true);
		},
		// CreatePatch numbers its nodes row by row from the top: node = row * (numSegsZ + 1) + col.
		// wrap a (vertical) patch's columns around a vertical axis through its center, then sew
		// its side edges together - one soft body, so the seam is just more links (bullet can't
		// link nodes of different soft bodies). the gap between the last column and the first is
		// one segLen, so the seam links have the same rest length as the rest of the mesh (a
		// link's rest length is set from its nodes' positions when it's appended - hence wrapping
		// first). circumference = width + segLen. call before anchoring (anchors remember offsets).
		// opts.flare: radius multiplier - a number is the hem's (default 1, a straight tube; rows
		// widen linearly, eg an A-line skirt), or a profile of multipliers spaced evenly from top
		// to bottom, interpolated per row - eg [1, 1, 1.8] stays straight, then flares out over
		// the bottom half (bell bottoms). bullet computes rest lengths on the first step, from wherever the
		// nodes are, so the cone is the cloth's rest shape and it keeps its flare.
		// opts.wrap (instead of opts.tube): an OPEN wrap - just that fraction of the way around (eg
		// 0.9), not sewn, its middle at the back of the frame (frame: the anchor thring), so the
		// opening faces the frame's front (+z) whichever way the wearer's facing - eg a cloak
		tube: function(cloth, softBody, frame) {
			const coz = cloth.opts, nz = coz.numSegsZ, ny = coz.numSegsY, row = nz + 1,
				wrap = coz.tube ? 1 : coz.wrap, open = wrap < 1,
				nodes = softBody.get_m_nodes(), mat = softBody.get_m_materials().at(0),
				n0 = nodes.at(0).get_m_x(), x0 = n0.x(), z0 = n0.z(),
				n1 = nodes.at(nz).get_m_x(), x1 = n1.x(), z1 = n1.z(),
				cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, ulen = Math.hypot(x1 - x0, z1 - z0),
				fq = open && frame && frame.getWorldQuaternion(new THREE.Quaternion()),
				fx = fq && new THREE.Vector3(1, 0, 0).applyQuaternion(fq).setY(0).normalize(),
				ux = fx ? fx.x : (x1 - x0) / ulen, uz = fx ? fx.z : (z1 - z0) / ulen, // along the patch (or the frame's x)...
				wx = -uz, wz = ux, // ...and across it (the seam - or an open wrap's middle - ends up on the -w side)
				// an open wrap's columns span its arc exactly (no seam gap)
				r = coz.segLen * (open ? nz : row) / (2 * Math.PI * wrap), fl = coz.flare || 1,
				prof = Array.isArray(fl) ? (fl.length > 1 ? fl : [fl[0], fl[0]]) : [1, fl],
				flareAt = t => { // t: 0 (top) to 1 (bottom)
					const x = t * (prof.length - 1), j = Math.min(Math.floor(x), prof.length - 2);
					return prof[j] + (prof[j + 1] - prof[j]) * (x - j);
				},
				v = new Ammo.btVector3(0, 0, 0), still = new Ammo.btVector3(0, 0, 0);
			let i, node, th, rr, a, b;
			for (i = 0; i < nodes.size(); i++) {
				node = nodes.at(i);
				th = open ? 2 * Math.PI * wrap * ((i % row) / nz - 0.5) : 2 * Math.PI * (i % row) / row;
				rr = r * flareAt(Math.floor(i / row) / ny);
				v.setValue(cx + rr * (Math.sin(th) * ux - Math.cos(th) * wx), node.get_m_x().y(),
					cz + rr * (Math.sin(th) * uz - Math.cos(th) * wz));
				node.set_m_x(v);
				node.set_m_q(v); // previous position too, or bullet sees a huge velocity
				node.set_m_v(still);
			}
			for (i = 0; !open && i <= ny; i++) {
				a = i * row + nz; // last column...
				b = i * row; // ...meets the first
				softBody.appendLink(a, b, mat, false);
				if (i < ny) {
					softBody.appendLink(a, b + row, mat, false); // shear
					softBody.appendFace(a, b, b + row, mat);
					softBody.appendFace(b + row, a + row, a, mat);
				}
			}
			Ammo.destroy(v);
			Ammo.destroy(still);
		},
		// a panel cloth's soft body (see ammo.panelMesh()): its nodes, placed by the frame, joined
		// by its faces' edges (CreateFromTriMesh: a link per edge, node i = mesh vertex i)
		panelBody: function(cloth, frame) {
			const ammo = zero.core.ammo, _ = ammo._, m = ammo.panelMesh(cloth.opts),
				mw = frame.matrixWorld, v = new THREE.Vector3(), xs = [];
			for (let i = 0; i < m.count; i++) {
				v.fromArray(m.pos, i * 3).applyMatrix4(mw);
				xs.push(v.x, v.y, v.z);
			}
			return _.softBodyHelpers.CreateFromTriMesh(_.physicsWorld.getWorldInfo(),
				_.heap("xs", xs, "HEAPF32"), _.heap("faces", m.faces, "HEAP32"), m.faces.length / 3, false);
		},
		// arr, copied into a (reused) wasm heap buffer - its pointer, for a binding that takes an
		// array. (given a js array, the binding copies it into ammo's own scratch buffer, or, past
		// its size, a malloc()ed one - which the next such call free()s, with a _free() this build
		// doesn't export: the second panel cloth crashed.) no _free() here either: a buffer that's
		// outgrown is left behind
		heap: function(name, arr, view) {
			const _ = zero.core.ammo._, h = _.heaps = _.heaps || {}, b = h[name];
			if (!b || b.size < arr.length)
				h[name] = { ptr: Ammo._malloc(arr.length * 4 * 2), size: arr.length * 2 }; // (room to grow)
			Ammo[view].set(arr, h[name].ptr / 4);
			return h[name].ptr;
		},
		// geometry vertex -> soft body node. mergeVertices() (Thing's bufferGeometry) renumbers
		// the plane's vertices in order of first appearance, which interleaves the top two rows,
		// so vertex i isn't node i. a tube's plane has an extra column (closing the seam) that
		// maps back onto column 0
		nodeMap: function(cloth) {
			const coz = cloth.opts, nz = coz.numSegsZ, ny = coz.numSegsY,
				cols = coz.tube ? nz + 1 : nz, uv = cloth.thring.geometry.attributes.uv, map = [];
			if (!uv) return;
			for (let i = 0; i < uv.count; i++)
				map.push(Math.round((1 - uv.getY(i)) * ny) * (nz + 1)
					+ Math.round(uv.getX(i) * cols) % (nz + 1));
			return map;
		}
	},
	// a cloth sewn from panels (opts.panels, opts.seams, opts.pins) - one soft body, since bullet
	// can't link nodes of different soft bodies (ammo doesn't expose its cluster joints either):
	// a seam is nodes SHARED by the panels it joins. each panel is a grid:
	// - { name, cols, rows, at, cut, uv }: at: its (cols + 1) * (rows + 1) points (frame-local
	//   [x, y, z]s, flattened, row by row from the top) - where it's sewn up, which is also its
	//   rest shape (bullet takes link lengths from the first step). cut: cells left out (eg
	//   armholes, a neckline) - [c0, r0, c1, r1] rectangles of cells c0 <= c < c1, r0 <= r < r1.
	//   uv: [u0, v0, u1, v1] - where its texture comes from (default the whole texture)
	// - seams: [[panel, [c, r], [c, r]], [panel, [c, r], [c, r]]]: two runs of points along grid
	//   lines (ends included, the same number of points), joined point for point
	// - pins: [{ panel, nodes: [[c, r], ...], frame }]: pinned (see pin()) to that garment
	//   part (or the cloth's frame)
	// the drawn mesh keeps each panel's own vertices (its own uvs - see Cloth), mapped to nodes
	panelMesh: function(coz) {
		if (coz._pmesh) return coz._pmesh;
		const P = {}, parent = [], used = [], cells = [], pos = [], nodeOf = {},
			faces = [], rverts = [], ruv = [], rindex = [], rnode = [], rid = {};
		let off = 0, p, c, r, k;
		for (p of coz.panels) {
			P[p.name] = { off: off, w: p.cols + 1, p: p };
			for (k = 0; k < (p.cols + 1) * (p.rows + 1); k++)
				parent.push(off + k);
			off += (p.cols + 1) * (p.rows + 1);
		}
		const id = (name, c, r) => P[name].off + r * P[name].w + c,
			find = i => {
				while (parent[i] != i)
					i = parent[i] = parent[parent[i]];
				return i;
			},
			cut = (p, c, r) => (p.cut || []).some(q => c >= q[0] && c < q[2] && r >= q[1] && r < q[3]),
			run = (name, a, b) => {
				const n = Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])), out = [];
				for (let i = 0; i <= n; i++)
					out.push(id(name, a[0] + Math.sign(b[0] - a[0]) * i, a[1] + Math.sign(b[1] - a[1]) * i));
				return out;
			};
		for (p of coz.panels)
			for (r = 0; r < p.rows; r++)
				for (c = 0; c < p.cols; c++)
					if (!cut(p, c, r)) {
						k = [id(p.name, c, r), id(p.name, c + 1, r), id(p.name, c, r + 1), id(p.name, c + 1, r + 1)];
						k.forEach(i => used[i] = true);
						cells.push(k);
					}
		for (const s of (coz.seams || [])) {
			const a = run(...s[0]), b = run(...s[1]);
			a.length == b.length || CT.log("ammo.panelMesh(): uneven seam " + JSON.stringify(s));
			a.forEach((i, j) => b[j] != undefined && (parent[find(i)] = find(b[j])));
		}
		// nodes: one per set of joined (used) points, at their average
		const sums = {};
		for (p of coz.panels) {
			const o = P[p.name].off;
			for (k = 0; k < (p.cols + 1) * (p.rows + 1); k++) {
				if (!used[o + k]) continue;
				const root = find(o + k);
				if (!(root in nodeOf)) {
					nodeOf[root] = pos.length / 3;
					pos.push(0, 0, 0);
					sums[root] = 0;
				}
				const n = nodeOf[root] * 3;
				pos[n] += p.at[k * 3];
				pos[n + 1] += p.at[k * 3 + 1];
				pos[n + 2] += p.at[k * 3 + 2];
				sums[root]++;
				// drawn vertex
				const uv = p.uv || [0, 0, 1, 1], cc = k % (p.cols + 1), rr = Math.floor(k / (p.cols + 1));
				rid[o + k] = rnode.length;
				rnode.push(nodeOf[root]);
				rverts.push(p.at[k * 3], p.at[k * 3 + 1], p.at[k * 3 + 2]);
				ruv.push(uv[0] + (uv[2] - uv[0]) * cc / p.cols, uv[3] - (uv[3] - uv[1]) * rr / p.rows);
			}
		}
		for (const root in sums)
			for (k = 0; k < 3; k++)
				pos[nodeOf[root] * 3 + k] /= sums[root];
		// faces: two per cell - (c, r), (c, r + 1), (c + 1, r): normals face out when columns run
		// left to right and rows top to bottom, seen from outside
		const node = i => nodeOf[find(i)], tri = (a, b, d) => {
			if (node(a) == node(b) || node(b) == node(d) || node(a) == node(d)) return; // sewn shut
			faces.push(node(a), node(b), node(d));
			rindex.push(rid[a], rid[b], rid[d]);
		};
		for (k of cells) {
			tri(k[0], k[2], k[1]);
			tri(k[1], k[2], k[3]);
		}
		const m = { count: pos.length / 3, pos: pos, faces: faces, rverts: rverts, ruv: ruv,
			rindex: rindex, rnode: rnode, node: (name, c, r) => used[id(name, c, r)] ? node(id(name, c, r)) : undefined,
			pins: (coz.pins || []).map(pp => ({ frame: pp.frame,
				nodes: pp.nodes.map(q => node(id(pp.panel, q[0], q[1]))) })) };
		Object.defineProperty(coz, "_pmesh", { value: m }); // (not enumerable - not copied, not saved)
		return m;
	},
	// the drawn mesh for a panel cloth (see panelMesh(), Cloth)
	panelGeometry: function(coz) {
		const m = zero.core.ammo.panelMesh(coz), geo = new THREE.BufferGeometry();
		geo.addAttribute("position", new THREE.Float32BufferAttribute(m.rverts, 3));
		geo.addAttribute("uv", new THREE.Float32BufferAttribute(m.ruv, 2));
		geo.setIndex(m.rindex);
		geo.computeVertexNormals();
		return geo;
	},
	setConst: function(k, v) {
		zero.core.ammo._.consts[k] = v;
	},
	unBody: function(thring, group) {
		const _ = zero.core.ammo._, ud = thring && thring.userData, pb = ud && ud.physicsBody;
		// none: never made (eg a cloth removed before its soft body - see Cloth.onready()) or
		// already gone (eg a frame shared by a garment's cloths - see Cloth.onremove())
		if (!pb) return;
		if (group == "softs")
			ud.deepRest || _.physicsWorld.removeSoftBody(pb); // (deep at rest: already out - see rest())
		else
			_.physicsWorld.removeRigidBody(pb);
		Ammo.destroy(pb);
		delete ud.physicsBody;
		CT.data.remove(_[group], thring);
	},
	unSoft: function(s) {
		zero.core.ammo.unBody(s, "softs");
	},
	unRigid: function(r) {
		zero.core.ammo.unBody(r, "rigids");
	},
	unKinematic: function(k) {
		zero.core.ammo.unBody(k, "kinematics");
	},
	delRigid: function(r) {
		zero.core.ammo.unRigid(r);
		zero.core.camera.scene.remove(r);
	},
	delSoft: function(s) { // (a soft volume - see softVolume())
		zero.core.ammo.unSoft(s);
		zero.core.camera.scene.remove(s);
		s.geometry && s.geometry.dispose();
	},
	// a soft volume (eg a trash bag - see Clutter's junk): a low-poly sphere (radius r, at p, its
	// shape stretched by vopts.stretch [x, y, z]), its vertices nodes joined by its edges
	// (CreateFromTriMesh - node i is vertex i), kept puffed up by pressure (kPR) - so it slumps,
	// sags and squishes. a free soft body (no frame, no pins): just bullet's own damping (kDP),
	// colliding with rigids and other soft bodies. returns its mesh (in the scene, its vertices
	// moved every tick like a cloth's - see tickSoft()); delSoft() it to remove it. vopts:
	// stretch, segs ([around, up]), mass, pressure, stiffness (links: kLST), friction (kDF), damping
	// (kDP), margin (its collision margin - big: see below) - pressure scales with its size and mass: tune it per use
	softVolume: function(p, r, mat, vopts) {
		const zc = zero.core, ammo = zc.ammo, _ = ammo._, vz = CT.merge(vopts, {
			stretch: [1, 1, 1],
			segs: [10, 7],
			mass: 1,
			pressure: 250,
			stiffness: 0.5,
			friction: 0.6,
			damping: 0.05,
			margin: 3
		}), st = vz.stretch, xs = [];
		let i, geo = new THREE.BufferGeometry().fromGeometry(new THREE.SphereGeometry(r, vz.segs[0], vz.segs[1]));
		geo.removeAttribute("normal"); // (just positions - so the seam and poles' duplicates merge)
		geo.removeAttribute("uv");
		geo = THREE.BufferGeometryUtils.mergeVertices(geo);
		const pos = geo.attributes.position, faces = Array.from(geo.index.array);
		for (i = 0; i < pos.count; i++) { // (in the world, like a cloth's: the nodes are)
			pos.setXYZ(i, pos.getX(i) * st[0] + p.x, pos.getY(i) * st[1] + p.y, pos.getZ(i) * st[2] + p.z);
			xs.push(pos.getX(i), pos.getY(i), pos.getZ(i));
		}
		const sb = _.softBodyHelpers.CreateFromTriMesh(_.physicsWorld.getWorldInfo(),
			_.heap("volxs", xs, "HEAPF32"), _.heap("volfaces", faces, "HEAP32"), faces.length / 3, false),
			cfg = sb.get_m_cfg(), mtl = sb.get_m_materials().at(0);
		cfg.set_viterations(10);
		cfg.set_piterations(10);
		cfg.set_citerations(4); // (collision iterations - firmer contacts)
		cfg.set_kCHR(1); // (rigid contact hardness: all the way - no sinking into the floor)
		cfg.set_collisions(0x11); // (SDF_RS | VF_SS: rigids, and other soft bodies - eg a heap of bags)
		cfg.set_kDF(vz.friction);
		cfg.set_kDP(vz.damping);
		cfg.set_kPR(vz.pressure);
		mtl.set_m_kLST(vz.stiffness);
		mtl.set_m_kAST(vz.stiffness);
		sb.setTotalMass(vz.mass, false);
		// (a big margin - contacts start this far out, so its nodes are caught before they're through)
		Ammo.castObject(sb, Ammo.btCollisionObject).getCollisionShape().setMargin(vz.margin);
		_.physicsWorld.addSoftBody(sb, 1, -1);
		sb.setActivationState(_.STATE.DISABLE_DEACTIVATION);
		geo.computeVertexNormals();
		const mesh = new THREE.Mesh(geo, mat);
		mesh.userData.physicsBody = sb;
		zc.camera.scene.add(mesh);
		_.softs.push(mesh);
		return mesh;
	},
	// dt is in ms (zero.core.util's dt) - bullet wants seconds. (it used to get ms: asking for
	// ~16.7s per frame, capped at 10 fixed 1/60s steps, ran physics ~10x faster than real time
	// at ~10x the cost - which also made gravity look ~100x stronger than its -9.8)
	tick: function(dt) {
		const ammo = zero.core.ammo, _ = ammo._, softs = _.softs, kz = _.kinematics;
		if (_.paused || !(softs.length || _.rigids.length || kz.length)) return;
		dt = dt / 1000;
		let k, s, r, i, n = 1;
		// this frame's world matrices: the app ticks physics after moving things (bodies, bones)
		// but before rendering, which is what refreshes matrixWorld - and getWorldPosition() etc
		// only update the object itself, from its parent's (stale) matrixWorld. so every
		// collider and pin frame (all kinematics - see pin(), anchor()) was a frame behind:
		// pinned cloth trailed speed / fps (~7 running at 30fps), colliders lagged their limbs
		for (k of kz)
			k.updateWorldMatrix(true, false);
		for (k of kz)
			n = Math.max(n, ammo.aimKinematic(k));
		n = Math.min(n, _.consts.maxSubsteps);
		for (s of softs) {
			ammo.leap(s);
			ammo.settle(s, dt);
			ammo.aimPins(s);
		}
		try {
			if (n == 1) {
				for (k of kz)
					ammo.moveKinematic(k, 1);
				for (s of softs) {
					ammo.movePins(s, 1);
					ammo.gravitate(s);
				}
				_.physicsWorld.stepSimulation(dt, 10);
			} else {
				// 0 maxSubSteps: exactly one (variable) step of sdt each. capped, so a long
				// frame (background tab etc) can't take one huge step and blow up
				const sdt = Math.min(dt, 1 / 30) / n;
				for (i = 1; i <= n; i++) {
					for (k of kz)
						ammo.moveKinematic(k, i / n);
					for (s of softs) {
						ammo.movePins(s, i / n);
						ammo.gravitate(s); // forces are cleared every step
					}
					_.physicsWorld.stepSimulation(sdt, 0);
				}
			}
		} catch(e) {
			CT.log("stepSimulation error: " + e);
			return ammo.reset();
		}
		for (s of softs) {
			ammo.bound(s);
			ammo.tickSoft(s);
		}
		for (r of _.rigids)
			ammo.tickRigid(r);
	},
	// where is kinematic k headed this tick (from where it was last tick)? returns the number of
	// substeps its move calls for (see consts.substep). a teleport (> consts.leap) isn't
	// interpolated - moveKinematic() places it outright
	aimKinematic: function(k) {
		const ud = k.userData, consts = zero.core.ammo._.consts;
		if (!ud.kto) {
			ud.kto = { p: new THREE.Vector3(), q: new THREE.Quaternion() };
			ud.kfrom = { p: new THREE.Vector3(), q: new THREE.Quaternion() };
			k.getWorldPosition(ud.kto.p);
			k.getWorldQuaternion(ud.kto.q);
		}
		ud.kfrom.p.copy(ud.kto.p);
		ud.kfrom.q.copy(ud.kto.q);
		k.getWorldPosition(ud.kto.p);
		k.getWorldQuaternion(ud.kto.q);
		const dist = ud.kfrom.p.distanceTo(ud.kto.p),
			angle = 2 * Math.acos(Math.min(1, Math.abs(ud.kfrom.q.dot(ud.kto.q))));
		// a jump without much turning - a limb swinging far is turning, and needs interpolating
		ud.kjump = dist > consts.leap && angle < 0.5;
		if (ud.kjump) return 1;
		if (ud.kreach == undefined) { // how far its surface is from its center, roughly
			const cap = ud.capsule, geo = k.geometry;
			if (cap)
				ud.kreach = cap[0] + cap[1] / 2;
			else if (geo) {
				geo.boundingSphere || geo.computeBoundingSphere();
				k.getWorldScale(zero.core.ammo._.positioner);
				ud.kreach = geo.boundingSphere.radius * Math.max(zero.core.ammo._.positioner.x,
					zero.core.ammo._.positioner.y, zero.core.ammo._.positioner.z);
			} else
				ud.kreach = 0;
		}
		return Math.ceil((dist + angle * ud.kreach) / consts.substep) || 1;
	},
	// put kinematic k fraction f of the way along its move. teleported? bullet would derive a
	// huge velocity from the jump (and hand it to whatever the body touches or anchors - eg
	// flinging a cloth's top row), so place it outright: for a kinematic body,
	// setCenterOfMassTransform() sets the interpolation transform to the current one first,
	// so twice = no motion between them = no velocity
	moveKinematic: function(k, f) {
		const ammo = zero.core.ammo, _ = ammo._, ud = k.userData, body = ud.physicsBody,
			ms = body.getMotionState();
		if (!ms) return;
		if (ud.kjump || f == 1) {
			_.positioner.copy(ud.kto.p);
			_.quatter.copy(ud.kto.q);
		} else {
			_.positioner.copy(ud.kfrom.p).lerp(ud.kto.p, f);
			THREE.Quaternion.slerp(ud.kfrom.q, ud.kto.q, _.quatter, f);
		}
		_.aPositioner.setValue(_.positioner.x, _.positioner.y, _.positioner.z);
		_.aQuatter.setValue(_.quatter.x, _.quatter.y, _.quatter.z, _.quatter.w);
		const trans = ammo.transform(_.transformer, _.aPositioner, _.aQuatter);
		ms.setWorldTransform(trans);
		if (ud.kjump) {
			body.setCenterOfMassTransform(trans);
			body.setCenterOfMassTransform(trans);
		}
	},
	// pinned nodes (a cloth's opts.pinned - see pin()): where are they headed this tick? their
	// spots on the frame, from wherever they were put last tick
	aimPins: function(s) {
		const pz = s.userData.pins;
		if (!pz) return;
		const jump = s.userData.leapt; // (leap() updated the frame's matrix)
		let p, m;
		for (p of pz) {
			m = p.frame.matrixWorld; // (an extra pin's frame - see pin() - is updated by aimKinematic())
			p.from.copy(jump ? p.local : p.to); // teleported? no sweeping across the gap
			jump && p.from.applyMatrix4(m);
			p.to.copy(p.local).applyMatrix4(m);
		}
	},
	// put pinned nodes fraction f of the way there. massless (infinitely heavy), so the solver
	// never moves them - and still (no velocity), or bullet's integration would carry them on
	movePins: function(s, f) {
		const pz = s.userData.pins;
		if (!pz) return;
		const _ = zero.core.ammo._, nodes = s.userData.physicsBody.get_m_nodes(),
			v = _.aPositioner, still = _.pinStill || (_.pinStill = new Ammo.btVector3(0, 0, 0));
		let p, n;
		for (p of pz) {
			n = nodes.at(p.i);
			_.positioner.copy(p.from).lerp(p.to, f);
			v.setValue(_.positioner.x, _.positioner.y, _.positioner.z);
			n.set_m_x(v);
			n.set_m_q(v);
			n.set_m_v(still);
		}
	},
	// damp each node's velocity relative to how the frame is moving at that node (its linear
	// velocity + its spin) - internal sloshing dies down, while the cloth still swings with
	// (and, spinning with the body, flares out from) its frame. opts.relDamping per cloth
	settle: function(s, dt) {
		const _ = zero.core.ammo._, ud = s.userData, f = ud.frame,
			c = ("relDamping" in ud) ? ud.relDamping : _.consts.relDamping;
		if (!f || !c || !dt) return;
		if (!ud.settled)
			ud.settled = { p: new THREE.Vector3(), q: new THREE.Quaternion(), dq: new THREE.Quaternion(), fresh: true };
		const st = ud.settled, p = _.positioner, q = _.quatter;
		f.getWorldPosition(p);
		f.getWorldQuaternion(q);
		if (!st.fresh && !ud.leapt) {
			const ivt = 1 / dt, vx = (p.x - st.p.x) * ivt, vy = (p.y - st.p.y) * ivt,
				vz = (p.z - st.p.z) * ivt, dq = st.dq.copy(st.q).inverse().premultiply(q);
			if (dq.w < 0) // shortest way around
				dq.set(-dq.x, -dq.y, -dq.z, -dq.w);
			const ha = Math.acos(Math.min(1, dq.w)), sh = Math.sin(ha),
				k = sh > 1e-6 ? 2 * ha * ivt / sh : 0, wx = dq.x * k, wy = dq.y * k, wz = dq.z * k,
				nodes = ud.physicsBody.get_m_nodes(), nv = _.aPositioner;
			let i, n, x, v, rx, ry, rz, fx, fy, fz;
			for (i = 0; i < nodes.size(); i++) {
				n = nodes.at(i);
				x = n.get_m_x();
				rx = x.x() - p.x;
				ry = x.y() - p.y;
				rz = x.z() - p.z;
				fx = vx + wy * rz - wz * ry; // frame velocity at the node: v + w x r
				fy = vy + wz * rx - wx * rz;
				fz = vz + wx * ry - wy * rx;
				v = n.get_m_v();
				nv.setValue(v.x() - c * (v.x() - fx), v.y() - c * (v.y() - fy), v.z() - c * (v.z() - fz));
				n.set_m_v(nv);
			}
		}
		st.p.copy(p);
		st.q.copy(q);
		st.fresh = false;
	},
	// a cloth's opts.gravity (default 1) scales world gravity for it: the difference is added
	// as a force on every node. forces are cleared after each internal step, so this assumes
	// one step per tick (true at 60fps) - at lower framerates the override is partly diluted
	gravitate: function(s) {
		const gf = s.userData.gforce;
		gf && s.userData.physicsBody.addForce(gf);
	},
	// when a cloth's frame teleports (spawn, portal, setPositioners...), the anchors yank the
	// top row across in a single step and the rest of the cloth flips inside out over the
	// frame (eg a skirt ends up above its belt) and stays there. so: when the frame jumps more
	// than consts.leap in a tick, first translate the whole soft body by the same amount
	leap: function(s) {
		const _ = zero.core.ammo._, ud = s.userData, f = ud.frame, p = _.positioner;
		if (!f) return;
		f.getWorldPosition(p);
		if (ud.framePos) {
			const dx = p.x - ud.framePos.x, dy = p.y - ud.framePos.y, dz = p.z - ud.framePos.z;
			if (dx * dx + dy * dy + dz * dz > _.consts.leap * _.consts.leap) {
				// node by node, previous position too (so no velocity) - not translate(),
				// which also resets every link's rest length to its current (stretched) length
				const nodes = ud.physicsBody.get_m_nodes(), v = _.aPositioner;
				let i, n, x;
				for (i = 0; i < nodes.size(); i++) {
					n = nodes.at(i);
					x = n.get_m_x();
					v.setValue(x.x() + dx, x.y() + dy, x.z() + dz);
					n.set_m_x(v);
					x = n.get_m_q();
					v.setValue(x.x() + dx, x.y() + dy, x.z() + dz);
					n.set_m_q(v);
				}
				ud.leapt = true;
				return ud.framePos.copy(p);
			}
		} else
			ud.framePos = new THREE.Vector3();
		ud.framePos.copy(p);
		ud.leapt = false;
	},
	// a cloth's bounding sphere (what camera.visible() tests - see tickSoft()), measured from its
	// nodes every tick, drawn or not (one pass: their box's center, half its diagonal). it used
	// to be parked at the wearer's position by a 300ms timer (Body.fixBounds()), so running
	// left it behind - out of view, the cloth stopped being drawn, and seemed to fly off
	bound: function(s) {
		const geo = s.geometry;
		if (!geo) return;
		const bs = geo.boundingSphere || (geo.boundingSphere = new THREE.Sphere()),
			nodes = s.userData.physicsBody.get_m_nodes(), n = nodes.size();
		let i, x, X, Y, Z, x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
		for (i = 0; i < n; i++) {
			x = nodes.at(i).get_m_x();
			X = x.x(); Y = x.y(); Z = x.z();
			X < x0 && (x0 = X); X > x1 && (x1 = X);
			Y < y0 && (y0 = Y); Y > y1 && (y1 = Y);
			Z < z0 && (z0 = Z); Z > z1 && (z1 = Z);
		}
		bs.center.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
		bs.radius = Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2;
	},
	tickSoft: function(s) {
		s.frusted = 0; // no cached verdict (see camera.visible()) - a moving cloth's is stale fast
		if (!zero.core.camera.visible(s)) return;
		const ammo = zero.core.ammo, geo = s.geometry,
			attrs = geo.attributes,
			pos = attrs.position,
			positions = pos.array,
			numVerts = positions.length / 3,
			nodes = s.userData.physicsBody.get_m_nodes(), nmap = s.userData.nodeMap;
		let i, ifloat = 0, node, nodePos;
		for (i = 0; i < numVerts; i++) {
			node = nodes.at(nmap ? nmap[i] : i);
			nodePos = node.get_m_x();
			positions[ifloat++] = nodePos.x();
			positions[ifloat++] = nodePos.y();
			positions[ifloat++] = nodePos.z();
		}
		geo.computeVertexNormals();
		s.userData.seamed && ammo.smoothSeams(s);
//		geo.computeFaceNormals();
		pos.needsUpdate = attrs.normal.needsUpdate = true;
	},
	// a panel cloth's seams (see panelMesh()) are drawn with each panel's own vertices (their own
	// uvs), so each side of a seam gets its own normal - a crease in the shading. average them.
	// on by default - a cloth's opts.smoothSeams: false keeps the crease (see softBody())
	smoothSeams: function(s) {
		const nmap = s.userData.nodeMap, nrm = s.geometry.attributes.normal.array, sum = s.userData.seamed;
		let i, k;
		sum.fill(0);
		for (i = 0; i < nmap.length; i++)
			for (k = 0; k < 3; k++)
				sum[nmap[i] * 3 + k] += nrm[i * 3 + k];
		for (i = 0; i < nmap.length; i++) {
			const n = nmap[i] * 3, l = Math.hypot(sum[n], sum[n + 1], sum[n + 2]) || 1;
			for (k = 0; k < 3; k++)
				nrm[i * 3 + k] = sum[n + k] / l;
		}
	},
	tickRigid: function(r) {
		const _ = zero.core.ammo._,
			ms = r.userData.physicsBody.getMotionState();
		if (ms) {
			ms.getWorldTransform(_.transformer);
			const p = _.transformer.getOrigin(),
				q = _.transformer.getRotation();
			r.position.set(p.x(), p.y(), p.z());
			r.quaternion.set(q.x(), q.y(), q.z(), q.w());
		}
	},
	geo: function(s, oz) {
		oz = oz || {};
		const geo = oz.geo || "BoxGeometry", gclass = THREE[geo];
		if (geo == "ConeGeometry") {
			return new gclass(s.x, s.y, oz.geoRadialSegs,
				oz.geoHeightSegs, oz.geoOpen, oz.geoThetaStart, oz.geoThetaLength);
		} else if (geo == "SphereGeometry") {
			return new gclass(s.x, oz.sphereSegs, oz.sphereSegs,
				oz.geoPhiStart, oz.geoPhiLength, oz.geoThetaStart, oz.geoThetaLength);
		} else // BoxGeometry
			return new gclass(s.x, s.y, s.z, 1, 1, 1);
	},
	rigid: function(mass, p, s, q, mat, friction, geopts) { // creates thring
		const zc = zero.core, zca = zc.ammo, _ = zero.core.ammo._;
		p = p || { x: 0, y: 0, z: 0 };
		s = s || { x: 50, y: 50, z: 50 };
		q = q || _.defQuat;
		mat = mat || new THREE.MeshPhongMaterial( { color: 0xFFFFFF } );
		_.positioner.set(p.x, p.y, p.z);
		_.quatter.set(q.x, q.y, q.z, q.w);
		const thring = new THREE.Mesh(zca.geo(s, geopts), mat);

		thring.position.copy(p);
		thring.quaternion.copy(q);

		thring.userData.physicsBody = _.rigid(thring, s, mass, friction);
		zc.camera.scene.add(thring);
		mass && _.rigids.push(thring);
		return thring;
	},
	// massless: for firm anchor frames (a cloth's opts.firmAnchors - see anchor()) and firm
	// colliders (opts.firm - see kbody()). bullet's
	// anchors (and soft contacts) treat a kinematic with mass as a body their impulses can push
	// and spin - it doesn't move, so that share of the impulse is just lost. a light frame with
	// little inertia and anchors far from its center (eg a veil's thin hangspot, anchors ~20
	// away) soaks up almost all of the pull, and the cloth falls right off. contacts too: a
	// veil resting on a head collider with mass sank into it (~5 deep at 30fps) until it fell
	// through. but that give is load-bearing elsewhere: colliders with mass keep cloth from being shoved through the legs
	// on a walk, and the skirt's waistband has to give way to the thigh tops (firm, a walk
	// pokes ~2x the nodes into the legs) - hence opt-in
	kinematic: function(thring, friction, massless, group) { // adapts thring
		const _ = zero.core.ammo._;
		thring.getWorldPosition(_.positioner);
		thring.getWorldQuaternion(_.quatter);

		const body = _.rigid(thring, null, massless ? 0 : 1, friction, group);

		body.setCollisionFlags(_.FLAGS.CF_KINEMATIC_OBJECT);
		massless && body.setActivationState(_.STATE.DISABLE_DEACTIVATION); // (_.rigid() only does so with mass)
		thring.userData.physicsBody = body;
		_.kinematics.push(thring);
	},
	kineBody: function(thring, friction, massless, group) {
		thring.userData.resetter = function() {
			thring.userData.physicsBody || zero.core.ammo.kinematic(thring, friction, massless, group);
		};
		thring.userData.resetter();
		return thring.userData.physicsBody;
	},
	// opts.capsule: [radius, straight height] for a capsule shape. opts.firm: massless (see
	// kinematic()) - for a collider cloth rests its weight on (eg the head under a veil).
	// opts.group: a collision group (see _.groups), that cloth can ignore
	kbody: function(thing) {
		const ammo = zero.core.ammo, oz = thing.opts;
		if (oz.capsule)
			thing.thring.userData.capsule = oz.capsule;
		ammo.onReady(() => thing.removed || ammo.kineBody(thing.thring, oz.friction, oz.firm, oz.group));
	},
	hinge: function(r1, r2, p1, p2, axis) {
		const ammo = zero.core.ammo;
		axis = axis || ammo.vector(0, 1, 0);
		const hinge = new Ammo.btHingeConstraint(r1.userData.physicsBody,
			r2.userData.physicsBody, p1, p2, axis, axis, true);
		ammo._.physicsWorld.addConstraint(hinge, true);
		return hinge;
	},
	anchor: function(cloth, anchor, anchorPoints, afriction) {
		const ammo = zero.core.ammo, consts = ammo._.consts,
			coz = cloth.opts, nz = coz.numSegsZ, // node = row * (nz + 1) + col
			influence = ("anchorInfluence" in coz) ? coz.anchorInfluence : consts.anchorInfluence,
			endPoint = (nz + 1) * (coz.numSegsY + 1) - 1, // last node
			softBody = cloth.thring.userData.physicsBody;
		if (coz.panels) { // pinned where its opts.pins say (see panelMesh())
			ammo.kineBody(anchor, afriction, coz.firmAnchors);
			return ammo.pin(cloth, anchor, []);
		}
		if (Array.isArray(anchor)) {
			const aseg = endPoint / anchor.length;
			anchor.forEach((a, i) => softBody.appendAnchor(Math.floor(aseg * i),
				ammo.kineBody(coz.garment[a] ? coz.garment[a].thring : a,
					afriction, coz.firmAnchors), false, influence));
		} else {
			const abod = ammo.kineBody(anchor, afriction, coz.firmAnchors); // see kinematic()
			let i, anx = [];
			anchorPoints = anchorPoints || "ends";
			if (anchorPoints == "full")
				for (i = 0; i <= coz.numSegsZ; i++)
					anx.push(i);
			else if (anchorPoints == "ends") {
				anx.push(0);
				anx.push(coz.numSegsZ);
			} else if (anchorPoints == "quarts" || anchorPoints == "thirts") {
				// whole nodes, mirrored - a fraction got truncated (eg 7 segments: thirds at
				// nodes 2 and 4, so a veil hung lopsided off one side)
				i = Math.round(coz.numSegsZ / (anchorPoints == "quarts" ? 4 : 3));
				anx.push(i);
				anx.push(coz.numSegsZ - i);
			} else if (anchorPoints == "start")
				anx.push(0);
			else if (anchorPoints == "end")
				anx.push(coz.numSegsZ);
			else if (anchorPoints == "mid")
				anx.push(Math.floor(coz.numSegsZ / 2));
			else if (anchorPoints == "center")
				anx.push(Math.floor(endPoint / 2));
			else if (anchorPoints == "corners") {
				anx.push(0);
				anx.push(nz);
				anx.push(endPoint - nz); // first node of the bottom row
				anx.push(endPoint);
			}
			else
				anx = anchorPoints;
			if (anx == "none") return;
			if (coz.pinned)
				ammo.pin(cloth, anchor, anx);
			else
				anx.forEach(a => softBody.appendAnchor(a, abod, false, influence));
		}
	},
	// opts.pinned: instead of anchors, stitch the anchor points to the frame outright - massless
	// nodes, placed on the frame every step (see aimPins(), movePins()). bullet's anchors are
	// soft constraints, solved along with everything else: a cloak's anchored collar got
	// dragged 5-15 off its frame by the arms swinging into the cloak, or just by a spin flaring
	// it out - and more solver iterations didn't help. pins don't give at all
	// opts.extraPins: [{ row, frame }] - more rows pinned, each to its own frame (a garment part
	// name, eg on another bone): a long pant leg pinned at the knee too follows the thigh (as a
	// leg filling it would), where one hanging from the hip let a raised thigh through its wall
	pin: function(cloth, frame, anx) {
		const ammo = zero.core.ammo, ud = cloth.thring.userData, sb = ud.physicsBody,
			nodes = sb.get_m_nodes(), coz = cloth.opts, row = coz.numSegsZ + 1, pz = ud.pins = [],
			add = (i, f) => {
				const n = nodes.at(i), x = n.get_m_x(), w = new THREE.Vector3(x.x(), x.y(), x.z()),
					im = n.get_m_im(); // (its inverse mass - see unpin())
				sb.setMass(i, 0);
				pz.push({ i: i, im: im, frame: f, local: w.clone().applyMatrix4(new THREE.Matrix4().getInverse(f.matrixWorld)), from: w.clone(), to: w });
			};
		anx.forEach(i => add(i, frame));
		for (const ep of (coz.extraPins || [])) {
			const f = coz.garment[ep.frame].thring;
			ammo.kineBody(f, coz.anchorFriction, true); // a kinematic, so aimKinematic() keeps its matrixWorld fresh
			for (let c = 0; c < row; c++)
				add(ep.row * row + c, f);
		}
		for (const pp of (coz.panels ? ammo.panelMesh(coz).pins : [])) { // a panel cloth's (see panelMesh())
			const f = pp.frame ? coz.garment[pp.frame].thring : frame;
			f == frame || ammo.kineBody(f, coz.anchorFriction, true);
			pp.nodes.forEach(i => add(i, f));
		}
	},
	// let go of all of a cloth's pins (see pin()) - eg an acid cloak, shaken loose: its nodes get
	// their mass back and fall with the rest
	unpin: function(cloth) {
		const ud = cloth.thring.userData, sb = ud.physicsBody, pz = ud.pins;
		if (!sb || !pz) return;
		pz.forEach(p => p.im && sb.setMass(p.i, 1 / p.im));
		delete ud.pins;
	},
	softBody: function(cloth, anchor, anchorPoints, afriction) {
		const ammo = zero.core.ammo, _ = ammo._, consts = _.consts, coz = cloth.opts,
			softBody = coz.panels ? _.panelBody(cloth, anchor) : _.patch(cloth, anchor),
			udata = cloth.thring.userData,
			sbcfg = softBody.get_m_cfg(), m = coz.margin || consts.margin;

		(coz.tube || coz.wrap) && _.tube(cloth, softBody, anchor);
		coz.ellipsoid || (udata.nodeMap = coz.panels ? ammo.panelMesh(coz).rnode : _.nodeMap(cloth));
		// smooth shading across a panel cloth's seams (see smoothSeams()) - on unless opts.smoothSeams
		// is false (eg for a sharp edge where the seam is a fold)
		delete udata.seamed;
		coz.panels && coz.smoothSeams !== false && (udata.seamed = new Float32Array(ammo.panelMesh(coz).count * 3));

		sbcfg.set_kAHR(consts.anchorHardness);
		sbcfg.set_viterations(10);
		sbcfg.set_piterations(10);

		consts.damping && sbcfg.set_kDP(consts.damping);
		// opts.collideCloth: collide with other cloth (bullet's VF_SS: this one's nodes vs the
		// other's faces) - eg a pair of shorts' legs, against each other and the seat over
		// them. off by default (bullet's default is SDF_RS - just rigids/colliders)
		coz.collideCloth && sbcfg.set_collisions(sbcfg.get_collisions() | 0x0010);

		softBody.setTotalMass(0.9, false);
		if (udata.gforce) {
			Ammo.destroy(udata.gforce);
			delete udata.gforce;
		}
		if ("gravity" in coz && coz.gravity != 1) // per node: mass * g * (multiplier - 1)
			udata.gforce = ammo.vector(0, 0.9 / softBody.get_m_nodes().size()
				* consts.gravityConstant * (coz.gravity - 1), 0);
		Ammo.castObject(softBody, Ammo.btCollisionObject).getCollisionShape().setMargin(m * 3);
		// opts.ignore: collider groups (see _.groups) this cloth passes through
		udata.addMask = (coz.ignore || []).reduce((m, g) => m & ~_.groups[g], -1); // (see wake())
		delete udata.deepRest;
		delete udata.restIms;
		_.physicsWorld.addSoftBody(softBody, 1, udata.addMask);
		udata.physicsBody = softBody;
		udata.resetter = cloth.resetter;
		if (anchor && !Array.isArray(anchor)) { // for leap() and settle()
			udata.frame = anchor;
			delete udata.framePos;
			delete udata.settled;
		}
		if ("relDamping" in coz)
			udata.relDamping = coz.relDamping;
		softBody.setActivationState(_.STATE.DISABLE_DEACTIVATION);
		_.softs.push(cloth.thring);
		// (opts.free: its frame just places it - no anchors, no pins: eg laundry, dropped in a heap)
		anchor && !coz.free && ammo.anchor(cloth, anchor, anchorPoints, afriction);
		return softBody;
	},
	// a soft body at rest (eg a laundry pile's pieces - see Clutter): every node's mass zeroed
	// (remembered - see wake()) and its velocity too - it holds its shape, and things still land
	// on it (it's still in the world: solid). deep: out of the world altogether, and no longer
	// updated (see tick()) - nothing to it at all (zeroed mass alone still left bullet checking
	// it against everything else it touched, every step). (pinned nodes stay pinned through it)
	rest: function(s, deep) {
		const _ = zero.core.ammo._, ud = s && s.userData, sb = ud && ud.physicsBody;
		if (!sb) return;
		if (!ud.restIms) {
			const nodes = sb.get_m_nodes(), still = new Ammo.btVector3(0, 0, 0), ims = ud.restIms = [];
			for (let i = 0; i < nodes.size(); i++) {
				const n = nodes.at(i);
				ims.push(n.get_m_im());
				sb.setMass(i, 0);
				n.set_m_v(still);
			}
			Ammo.destroy(still);
		}
		if (deep && !ud.deepRest) {
			ud.deepRest = true;
			_.physicsWorld.removeSoftBody(sb);
			CT.data.remove(_.softs, s);
		}
	},
	// (a rested soft body - see rest()) back in the world if it was deep in it, and - unless
	// solidOnly (just there to land on) - its nodes' masses back
	wake: function(s, solidOnly) {
		const _ = zero.core.ammo._, ud = s && s.userData, sb = ud && ud.physicsBody, ims = ud && ud.restIms;
		if (!sb) return;
		if (ud.deepRest) {
			delete ud.deepRest;
			_.physicsWorld.addSoftBody(sb, 1, ("addMask" in ud) ? ud.addMask : -1);
			_.softs.push(s);
		}
		if (solidOnly || !ims) return;
		ims.forEach((im, i) => im && sb.setMass(i, 1 / im));
		delete ud.restIms;
	},
	// a soft body's nodes within radius of pos (world), pushed away from it (and up a little) at
	// speed - eg a thrust into a laundry pile (see Clutter.disturb())
	nudge: function(s, pos, radius, speed) {
		const sb = s && s.userData.physicsBody;
		if (!sb) return;
		const nodes = sb.get_m_nodes(), v = new Ammo.btVector3(0, 0, 0), d = new THREE.Vector3();
		for (let i = 0; i < nodes.size(); i++) {
			const n = nodes.at(i), x = n.get_m_x();
			d.set(x.x() - pos.x, x.y() - pos.y, x.z() - pos.z);
			const len = d.length();
			if (len > radius || !n.get_m_im()) continue;
			d.multiplyScalar((len ? 1 / len : 0) * speed * (1 - len / radius)).y += speed * 0.4;
			v.setValue(d.x, d.y, d.z);
			n.set_m_v(v);
		}
		Ammo.destroy(v);
	},
	// the fastest any of a soft body's nodes is moving
	maxSpeed: function(s) {
		const sb = s && s.userData.physicsBody;
		if (!sb) return 0;
		const nodes = sb.get_m_nodes();
		let i, v, sp, max = 0;
		for (i = 0; i < nodes.size(); i++) {
			v = nodes.at(i).get_m_v();
			sp = v.x() * v.x() + v.y() * v.y() + v.z() * v.z();
			sp > max && (max = sp);
		}
		return Math.sqrt(max);
	},
	vector: function(x, y, z) {
		return new Ammo.btVector3(x, y, z);
	},
	quat: function(x, y, z, w) {
		return new Ammo.btQuaternion(x, y, z, w);
	},
	transform: function(transform, pos, quat) {
		const ammo = zero.core.ammo, _ = ammo._;
		if (!transform || !pos || !quat) {
			CT.log("ammo.transform() generating transform, pos, or quat - don't do this very often!");
			transform = transform || new Ammo.btTransform();
			pos = pos || ammo.vector(_.positioner.x, _.positioner.y, _.positioner.z);
			quat = quat || ammo.quat(_.quatter.x, _.quatter.y, _.quatter.z, _.quatter.w);
		}
		transform.setIdentity();
		transform.setOrigin(pos);
		transform.setRotation(quat);
		return transform;
	},
	kinemaTrans: function(k) {
		const ammo = zero.core.ammo, _ = ammo._;
		k.getWorldPosition(_.positioner);
		k.getWorldQuaternion(_.quatter);
		_.aPositioner.setValue(_.positioner.x, _.positioner.y, _.positioner.z);
		_.aQuatter.setValue(_.quatter.x, _.quatter.y, _.quatter.z, _.quatter.w);
		return ammo.transform(_.transformer, _.aPositioner, _.aQuatter);
	},
	onReady: function(cb) {
		const _ = zero.core.ammo._;
		_.ready ? cb() : _.onreadies.push(cb);
	},
	isReady: function() {
		return zero.core.ammo._.ready;
	},
	load: function(AmmoLib) {
		const ammo = zero.core.ammo, _ = ammo._;
		Ammo = AmmoLib;
//		_.Ammo = Ammo;

		_.collisionConfiguration = new Ammo.btSoftBodyRigidBodyCollisionConfiguration();
		_.dispatcher = new Ammo.btCollisionDispatcher(_.collisionConfiguration);
		_.broadphase = new Ammo.btDbvtBroadphase();
		_.solver = new Ammo.btSequentialImpulseConstraintSolver();
		_.softBodySolver = new Ammo.btDefaultSoftBodySolver();

		_.gravityVector = ammo.vector(0, _.consts.gravityConstant, 0);
		_.physicsWorld = new Ammo.btSoftRigidDynamicsWorld(_.dispatcher,
			_.broadphase, _.solver, _.collisionConfiguration, _.softBodySolver);
		_.physicsWorld.setGravity(_.gravityVector);
		_.physicsWorld.getWorldInfo().set_m_gravity(_.gravityVector);
		ammo.sdfVoxel(_.consts.sdfVoxel);

		_.transformer = new Ammo.btTransform();
		_.positioner = new THREE.Vector3();
		_.quatter = new THREE.Quaternion();
		_.aPositioner = new Ammo.btVector3();
		_.aQuatter = new Ammo.btQuaternion();
		_.softBodyHelpers = new Ammo.btSoftBodyHelpers();
		// (a reset() loads a new ammo instance - its own wasm memory: buffers and objects made
		// in the old one would point into nothing - see heap(), movePins())
		_.heaps = {};
		delete _.pinStill;
		_.ready = true;
		_.onreadies.forEach(cb => cb());
		_.onload && _.onload();
	},
	// set the soft body world's sparse SDF voxel size (see consts.sdfVoxel). ammo doesn't
	// expose btSparseSdf, so this finds it in wasm memory, in the btSoftBodyWorldInfo after
	// m_gravity: cells (hashed array: size, capacity, data, owns), voxelsz, puid, ncells,
	// m_clampCells - only written if all of that matches (fresh: voxelsz 0.25, no cells)
	sdfVoxel: function(size) {
		const wi = zero.core.ammo._.physicsWorld.getWorldInfo(), I = Ammo.HEAP32, F = Ammo.HEAPF32,
			base = Ammo.getPointer && I && F && Ammo.getPointer(wi) >> 2;
		if (!size || !base) return;
		for (let o = 0; o < 64; o++) {
			const a = base + o;
			if (I[a] > 0 && I[a] == I[a + 1] && I[a + 3] == 1 && F[a + 4] == 0.25
				&& I[a + 5] == 0 && I[a + 6] == 0 && I[a + 7] == 256 * 1024) {
				F[a + 4] = size;
				return CT.log("ammo.sdfVoxel(): " + size);
			}
		}
		CT.log("ammo.sdfVoxel(): btSparseSdf not found - voxels stay at 0.25");
	},
	unload: function() {
		const ammo = zero.core.ammo, _ = ammo._, resetters = [],
			kinds = ["softs", "rigids", "kinematics"];
		let k, t;
		for (k of kinds) {
			CT.log("unloading " + _[k].length + " " + k);
			for (t of _[k].slice()) { // avoids rm mid iteration
				t.userData.resetter && resetters.push(t.userData.resetter);
				ammo.unBody(t, k);
			}
		}
		return resetters;
	},
	reset: function() {
		const ammo = zero.core.ammo, _ = ammo._, resetters = ammo.unload();
		_.paused = true;
		ammo.init(function() {
			CT.log("resetting " + resetters.length + " items");
			resetters.forEach(r => r());
			_.paused = false;
		});
	},
	init: function(onload) {
		const ammo = zero.core.ammo, _ = ammo._;
		_.onload = onload;
		if (!_.AmmoLoader)
			_.AmmoLoader = Ammo;
		_.AmmoLoader().then(ammo.load);
	}
};