// fur (opts.fur, on a skinned thing with a stripset - eg a head): shells - the thing's own mesh, drawn
// over and over, each layer puffed out a bit further along its normals and cut down to scattered dots
// (the strands' cross-sections), which line up from layer to layer. the layers are one instanced mesh,
// sharing the thing's buffers and skeleton - so fur follows its bones and morphs (static or moving)
// for free. (patches a regular lit material - onBeforeCompile, as zero.core.util.scuff() does)
//
// opts (true for the defaults):
//   length: of the longest strands, in world units (the map scales it down)
//   density: strands across the whole uv map, side to side
//   color: at mid-strand (darker at the roots, lighter at the tips)
//   map: where fur grows, over the thing's uvs - black for bare, up to white for full length
//   comb: how far strands lean, over standing straight up (0)
//   part: the point (in the mesh's own space) they're combed away from - eg a nose
//   droop: how much the lean is downward, over away from the part
//   layers: shells, up close - fewer with distance (see near, far)
zero.core.fur = {
	defaults: {
		length: 1,
		density: 300,
		color: 0xb5793f,
		map: "/maps/one/headfur.png",
		comb: 0.8,
		part: [0, 13.5, 9],
		droop: 0.4,
		layers: 20,
		least: 5, // (layers, far off)
		near: 60,
		far: 500
	},
	_vert: [
		"attribute float furLayer;",
		"uniform sampler2D furMap;",
		"uniform float furLength;",
		"uniform float furLayers;",
		"uniform float furComb;",
		"uniform float furDroop;",
		"uniform vec3 furPart;",
		"varying vec2 vFurUv;",
		"varying float vFurH;"
	].join("\n") + "\n",
	_grow: [ // (before skinning - so it's normal, not objectNormal, which is skinned by now)
		"#include <begin_vertex>",
		"vFurUv = uv;",
		"vFurH = furLayer / max(furLayers - 1.0, 1.0);", // (0 at the skin, 1 at the tips)
		"float furL = furLength * vFurH * texture2D(furMap, uv).r;",
		"vec3 furLean = normalize(position - furPart + vec3(0.0, 0.0, 0.001)) * (1.0 - furDroop)",
		"	- vec3(0.0, furDroop, 0.0);",
		"furLean -= normal * dot(furLean, normal);", // (along the skin, never into it)
		"transformed += normal * (0.03 + furL * (1.0 - 0.4 * furComb * vFurH)) + furLean * (furL * vFurH * furComb);"
	].join("\n"),
	_frag: [
		"uniform sampler2D furMap;",
		"uniform float furDensity;",
		"uniform float furFar;",
		"varying vec2 vFurUv;",
		"varying float vFurH;",
		"float furRand(vec2 p) {",
		"	vec3 q = fract(vec3(p.xyx) * 0.1031);",
		"	q += dot(q, q.yzx + 33.33);",
		"	return fract((q.x + q.y) * q.z);",
		"}"
	].join("\n") + "\n",
	_cut: [ // (a strand per cell of a grid, each nudged off center, its own length and shade)
		"#include <map_fragment>",
		"vec2 furG = vFurUv * furDensity, furCell = floor(furG);",
		"float furR = furRand(furCell), furGrows = texture2D(furMap, vFurUv).r;",
		"if (furGrows < 0.03 + 0.15 * furR) discard;", // (so it thins out at the edges)
		"vec2 furOff = vec2(furRand(furCell + 17.0), furRand(furCell + 41.0)) - 0.5;",
		"float furTop = mix(0.55, 1.0, furR);",
		// (the bottom layer's solid - an undercoat, so skin doesn't show between strands)
		"if (vFurH > 0.0 && length(fract(furG) - 0.5 - furOff * 0.3)",
		"	> mix(0.42, 0.75, furFar) * (1.0 - 0.8 * vFurH / furTop)) discard;",
		"diffuseColor.rgb *= mix(0.4, 1.25, vFurH) * mix(0.8, 1.15, furRand(furCell + 73.0));"
	].join("\n"),
	_patcher: function(uz) { // (same source for all fur: they share a program)
		return function(shader) {
			var zcf = zero.core.fur;
			Object.assign(shader.uniforms, uz);
			shader.vertexShader = zcf._vert
				+ shader.vertexShader.replace("#include <begin_vertex>", zcf._grow);
			shader.fragmentShader = zcf._frag
				+ shader.fragmentShader.replace("#include <map_fragment>", zcf._cut);
		};
	},
	// which way's out, from the mesh itself - as a model file's normals can't be counted on for it (eg
	// head.js's are turned a quarter: y and z swapped). a Geometry's, a corner at a time - as three buffers it
	_normals: function(geo) {
		var sums = geo.vertices.map(() => new THREE.Vector3()), ab = new THREE.Vector3(),
			ac = new THREE.Vector3(), vz = geo.vertices, out = [], f, i;
		for (f of geo.faces) {
			ab.subVectors(vz[f.b], vz[f.a]).cross(ac.subVectors(vz[f.c], vz[f.a]));
			[f.a, f.b, f.c].forEach(i => sums[i].add(ab)); // (so bigger faces count for more)
		}
		sums.forEach(n => n.normalize());
		for (f of geo.faces)
			for (i of [f.a, f.b, f.c])
				out.push(sums[i].x, sums[i].y, sums[i].z);
		return new THREE.BufferAttribute(new Float32Array(out), 3);
	},
	_geometry: function(thring, layers) {
		var geo = thring.geometry, furg = new THREE.InstancedBufferGeometry(), a;
		if (geo.isGeometry) { // (what the renderer makes of it, and keeps up to date - if it hasn't yet)
			geo._bufferGeometry = geo._bufferGeometry || new THREE.BufferGeometry().setFromObject(thring);
			geo = geo._bufferGeometry;
		}
		for (a of ["position", "normal", "uv", "skinIndex", "skinWeight"])
			furg.addAttribute(a, geo.attributes[a]);
		thring.geometry.isGeometry && furg.addAttribute("normal", zero.core.fur._normals(thring.geometry));
		geo.index && furg.setIndex(geo.index);
		furg.addAttribute("furLayer", new THREE.InstancedBufferAttribute(
			new Float32Array(layers).map((v, i) => i), 1));
		return furg;
	},
	_lod: function(fur, uz, oz) { // fewer (so, thicker) layers with distance, for whichever camera's drawing
		var fpos = new THREE.Vector3(), cpos = new THREE.Vector3();
		return function(renderer, scene, camera) {
			var dist = fpos.setFromMatrixPosition(fur.skeleton.bones[0].matrixWorld)
					.distanceTo(cpos.setFromMatrixPosition(camera.matrixWorld)),
				far = Math.max(0, Math.min(1, (dist - oz.near) / (oz.far - oz.near)));
			uz.furFar.value = far;
			uz.furLayers.value = fur.geometry.maxInstancedCount
				= Math.round(oz.layers + (oz.least - oz.layers) * Math.sqrt(far));
		};
	},
	// grows (or regrows, or with no length, just sheds) a thing's fur, per its opts.fur
	grow: function(thing) {
		var zcf = zero.core.fur, thring = thing.thring, oz = thing.opts.fur, uz, mat, fur;
		if (oz)
			oz = CT.merge(oz, zcf.defaults);
		if (thing._fur && oz && oz.length && oz.layers == thing._fur.layers && oz.map == thing._fur.map)
			return zcf._update(thing._fur, oz);
		zcf.shed(thing);
		if (!oz || !oz.length || !thring || !thring.isSkinnedMesh) return;
		uz = {
			furMap: { value: zero.core.util.scuffMap(oz.map) }, // (cached, updated on load)
			furLength: { value: 0 },
			furDensity: { value: 0 },
			furLayers: { value: oz.layers },
			furComb: { value: 0 },
			furDroop: { value: 0 },
			furFar: { value: 0 },
			furPart: { value: new THREE.Vector3() }
		};
		mat = new THREE.MeshPhongMaterial({ skinning: true, specular: 0x111111, shininess: 8 });
		mat.onBeforeCompile = zcf._patcher(uz);
		fur = new THREE.SkinnedMesh(zcf._geometry(thring, oz.layers), mat);
		fur.bind(thring.skeleton, thring.bindMatrix);
		fur.frustumCulled = thring.frustumCulled;
		fur.receiveShadow = thring.receiveShadow;
		fur.raycast = function() {}; // (clicks are for the thing itself)
		thing._fur = { mesh: fur, uniforms: uz, layers: oz.layers, map: oz.map };
		zcf._update(thing._fur, oz);
		thring.add(fur);
	},
	_update: function(f, oz) {
		f.uniforms.furLength.value = oz.length;
		f.uniforms.furDensity.value = oz.density;
		f.uniforms.furComb.value = oz.comb;
		f.uniforms.furDroop.value = oz.droop;
		f.uniforms.furPart.value.set(...oz.part);
		f.mesh.material.color.set(oz.color);
		f.mesh.onBeforeRender = zero.core.fur._lod(f.mesh, f.uniforms, oz);
	},
	shed: function(thing) {
		var f = thing._fur;
		if (!f) return;
		f.mesh.parent && f.mesh.parent.remove(f.mesh);
		f.mesh.geometry.dispose(); // (shared buffers too - the thing's are just sent again)
		f.mesh.material.dispose();
		delete thing._fur;
	}
};
