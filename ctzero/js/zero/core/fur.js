// fur (opts.fur, on a head - or any plain shape: eg the spheres and such animals are made of): shells - the thing's own mesh, drawn
// over and over, each layer puffed out a bit further along its normals and cut down to scattered dots
// (the strands' cross-sections), which line up from layer to layer. the layers are one instanced mesh,
// sharing the thing's buffers and skeleton - so fur follows its bones and morphs (static or moving)
// for free. (patches a regular lit material - onBeforeCompile, as zero.core.util.scuff() does)
//
// opts (true for the defaults - a plain shape's differ some: see shape):
//   length: of the longest strands, in world units (the map scales it down)
//   density: strands across the whole uv map, side to side - or on a plain shape, per unit
//   color: at mid-strand (darker at the roots, lighter at the tips) - a plain shape's: its material's
//   map: where fur grows, over the thing's uvs (a path, or a texture) - black for bare, up to white for full length (null: all over)
//   bare: [x, y, z, radius] - a spot (in the mesh's own space) it's short around (eg an animal's eyes)
//   root: how bright strands are at their roots, next to color (low: deeper - but a white coat looks gray)
//   comb: how far strands lean, over standing straight up (0) - past 1, they lie down flatter, and reach
//     further: long, straight hair (about 2.3: sleek)
//   curl: ringlets, this wide (in strands - 0 for straight)
//   part: the point (in the mesh's own space) they're combed away from - eg a nose
//   droop: how much the lean is downward, over away from the part
//   lift: how far off the skin it starts (0: right on it - eg to just color part of a thing: a devil's horns)
//   sparse: true for no undercoat - skin shows between thinner strands (eg stubble)
//   layers: shells, up close - fewer with distance (see near, far)
zero.core.fur = {
	defaults: {
		length: 1,
		lift: 0.03,
		density: 300,
		color: 0xb5793f,
		map: "/maps/one/headfur.png",
		root: 0.4,
		comb: 0.8,
		part: [0, 13.5, 9],
		droop: 0.4,
		curl: 0,
		layers: 20,
		least: 5, // (layers, far off)
		near: 60,
		far: 500
	},
	shape: { // (what's different for a plain shape)
		map: null,
		density: 2,
		part: [0, 0, 100], // (combed back: z's forward)
		droop: 0.2,
		layers: 12, // (an animal's a lot of shapes)
		least: 3,
		near: 100
	},
	_vert: [
		"attribute float furLayer;",
		"uniform sampler2D furMap;",
		"uniform float furLength;",
		"uniform float furLift;",
		"uniform float furLayers;",
		"uniform float furComb;",
		"uniform float furDroop;",
		"uniform vec3 furPart;",
		"uniform vec4 furBare;",
		"varying vec2 vFurUv;",
		"varying vec3 vFurPos;",
		"varying vec3 vFurNorm;",
		"varying float vFurH;"
	].join("\n") + "\n",
	_grow: [ // (before skinning - so it's normal, not objectNormal, which is skinned by now)
		"#include <begin_vertex>",
		"vFurUv = uv;",
		"vFurPos = position;",
		"vFurNorm = normal;",
		"vFurH = furLayer / max(furLayers - 1.0, 1.0);", // (0 at the skin, 1 at the tips)
		"float furL = furLength * vFurH * texture2D(furMap, uv).r;",
		"if (furBare.w > 0.0)",
		"	furL *= mix(0.15, 1.0, smoothstep(0.5, 1.2, distance(position, furBare.xyz) / furBare.w));",
		"vec3 furLean = normalize(position - furPart + vec3(0.0, 0.0, 0.001)) * (1.0 - furDroop)",
		"	- vec3(0.0, furDroop, 0.0);",
		"furLean -= normal * dot(furLean, normal);", // (along the skin, never into it)
		"transformed += normal * (furLift + furL * (1.0 - 0.4 * furComb * vFurH)) + furLean * (furL * vFurH * furComb);"
	].join("\n"),
	_frag: [
		"uniform sampler2D furMap;",
		"uniform float furDensity;",
		"uniform float furFar;",
		"uniform float furRoot;",
		"uniform float furSparse;",
		"uniform float furCurl;",
		"varying vec2 vFurUv;",
		"varying vec3 vFurPos;",
		"varying vec3 vFurNorm;",
		"varying float vFurH;",
		"float furRand(vec2 p) {",
		"	vec3 q = fract(vec3(p.xyx) * 0.1031);",
		"	q += dot(q, q.yzx + 33.33);",
		"	return fract((q.x + q.y) * q.z);",
		"}"
	].join("\n") + "\n",
	_cut: [ // (a strand per cell of a grid, each nudged off center, its own length and shade)
		"#include <map_fragment>",
		"#ifdef FUR_SHAPE", // (placed by position, on whichever plane it mostly faces: a sphere's uvs pinch)
		"	vec3 furN = abs(vFurNorm);",
		"	vec2 furG = ((furN.x > furN.y && furN.x > furN.z) ? vFurPos.zy",
		"		: ((furN.y > furN.z) ? vFurPos.xz : vFurPos.xy)) * furDensity;",
		"#else",
		"	vec2 furG = vFurUv * furDensity;",
		"#endif",
		"if (furCurl > 0.0) {", // (neighbors wind together: the phase drifts over the skin)
		"	float furA = vFurH * 8.0 + 2.0 * sin(vFurUv.x * 37.0) + 2.0 * cos(vFurUv.y * 31.0 + vFurUv.x * 13.0);",
		"	furG += furCurl * vFurH * vec2(sin(furA), cos(furA));",
		"}",
		"vec2 furCell = floor(furG);",
		"float furR = furRand(furCell), furGrows = texture2D(furMap, vFurUv).r;",
		"if (furGrows < 0.03 + 0.15 * furR) discard;", // (so it thins out at the edges)
		"vec2 furOff = vec2(furRand(furCell + 17.0), furRand(furCell + 41.0)) - 0.5;",
		"float furTop = mix(0.55, 1.0, furR);",
		// (the bottom layer's solid - an undercoat, so skin doesn't show between strands)
		"if ((vFurH > 0.0 || furSparse > 0.0) && length(fract(furG) - 0.5 - furOff * 0.3)",
		"	> mix(0.42, 0.75, furFar) * (1.0 - 0.8 * vFurH / furTop) * (1.0 - 0.35 * furSparse)) discard;",
		"diffuseColor.rgb *= mix(furRoot, 1.25, vFurH) * mix(0.8, 1.15, furRand(furCell + 73.0));"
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
	_allOver: function() { // (a map that's all white)
		var zcf = zero.core.fur;
		if (!zcf._white) {
			zcf._white = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
			zcf._white.needsUpdate = true;
		}
		return zcf._white;
	},
	// a plain shape's normals, smoothed over its edges (eg a box's, a cone's rim) - as at a hard edge,
	// fur on either side would grow apart, leaving a gap
	_smooth: function(geo) {
		var sums = {}, p = geo.attributes.position, n = geo.attributes.normal, keys = [], out = [], i, v;
		for (i = 0; i < p.count; i++) {
			keys.push([p.getX(i), p.getY(i), p.getZ(i)].map(c => Math.round(c * 1000)).join());
			v = sums[keys[i]] = sums[keys[i]] || new THREE.Vector3();
			v.x += n.getX(i);
			v.y += n.getY(i);
			v.z += n.getZ(i);
		}
		Object.values(sums).forEach(v => v.normalize());
		keys.forEach(k => out.push(sums[k].x, sums[k].y, sums[k].z));
		return new THREE.BufferAttribute(new Float32Array(out), 3);
	},
	_geometry: function(thring, layers) {
		var geo = thring.geometry, furg = new THREE.InstancedBufferGeometry(), a;
		if (geo.isGeometry) { // (what the renderer makes of it, and keeps up to date - if it hasn't yet)
			geo._bufferGeometry = geo._bufferGeometry || new THREE.BufferGeometry().setFromObject(thring);
			geo = geo._bufferGeometry;
		}
		for (a of ["position", "normal", "uv", "skinIndex", "skinWeight"])
			geo.attributes[a] && furg.addAttribute(a, geo.attributes[a]);
		thring.isSkinnedMesh || furg.addAttribute("normal", zero.core.fur._smooth(geo));
		geo.index && furg.setIndex(geo.index);
		furg.addAttribute("furLayer", new THREE.InstancedBufferAttribute(
			new Float32Array(layers).map((v, i) => i), 1));
		return furg;
	},
	_lod: function(fur, uz, oz) { // fewer (so, thicker) layers with distance, for whichever camera's drawing
		var fpos = new THREE.Vector3(), cpos = new THREE.Vector3();
		return function(renderer, scene, camera) {
			var dist = fpos.setFromMatrixPosition((fur.isSkinnedMesh ? fur.skeleton.bones[0] : fur).matrixWorld)
					.distanceTo(cpos.setFromMatrixPosition(camera.matrixWorld)),
				far = Math.max(0, Math.min(1, (dist - oz.near) / (oz.far - oz.near)));
			uz.furFar.value = far;
			uz.furLayers.value = fur.geometry.maxInstancedCount
				= Math.round(oz.layers + (oz.least - oz.layers) * Math.sqrt(far));
		};
	},
	// grows (or regrows, or with no length, just sheds) a thing's fur, per its opts.fur - on itself, or
	// (opts.overgrow: eg a crewcut, or a goatee - see zero.core.Hair) on whatever it's attached to, in its own color
	grow: function(thing) {
		var zcf = zero.core.fur, on = thing.opts.furOn || thing, thring = on.thring, oz = thing.opts.fur, uz, mat, fur, map,
			skinned = thring && thring.isSkinnedMesh;
		if (oz && on != thing && thing.opts.material && "color" in thing.opts.material)
			oz = CT.merge({ color: thing.opts.material.color }, oz);
		if (oz && on.furOpts) // (eg a body: not under its clothes)
			oz = on.furOpts(oz);
		if (oz)
			oz = skinned ? CT.merge(oz, zcf.defaults)
				: CT.merge(oz, zcf.shape, { color: thing.material && thing.material.color }, zcf.defaults);
		if (thing._fur && oz && oz.length && oz.layers == thing._fur.layers && oz.map == thing._fur.map && thing._fur.mesh.parent == thring)
			return zcf._update(thing._fur, oz);
		zcf.shed(thing);
		if (!oz || !oz.length || !thring || !thring.isMesh) return; // (eg an FBX model's a group)
		map = oz.map ? (oz.map.isTexture ? oz.map : zero.core.util.scuffMap(oz.map)) : zcf._allOver();
		map.minFilter = THREE.LinearFilter; // (no mipmaps: where a morph's stretched the skin, they'd smear its edges)
		uz = {
			furMap: { value: map }, // (cached, updated on load)
			furLength: { value: 0 },
			furLift: { value: 0 },
			furDensity: { value: 0 },
			furLayers: { value: oz.layers },
			furComb: { value: 0 },
			furRoot: { value: 0 },
			furSparse: { value: 0 },
			furDroop: { value: 0 },
			furCurl: { value: 0 },
			furFar: { value: 0 },
			furPart: { value: new THREE.Vector3() },
			furBare: { value: new THREE.Vector4() }
		};
		mat = new THREE.MeshPhongMaterial({ skinning: !!skinned, specular: 0x111111, shininess: 8 });
		mat.onBeforeCompile = zcf._patcher(uz);
		if (!skinned)
			mat.defines = { FUR_SHAPE: "" };
		fur = new THREE[skinned ? "SkinnedMesh" : "Mesh"](zcf._geometry(thring, oz.layers), mat);
		skinned && fur.bind(thring.skeleton, thring.bindMatrix);
		fur.frustumCulled = thring.frustumCulled;
		fur.receiveShadow = thring.receiveShadow;
		fur.raycast = function() {}; // (clicks are for the thing itself)
		thing._fur = { mesh: fur, uniforms: uz, layers: oz.layers, map: oz.map };
		zcf._update(thing._fur, oz);
		thring.add(fur);
	},
	_update: function(f, oz) {
		f.uniforms.furLength.value = oz.length;
		f.uniforms.furLift.value = oz.lift;
		f.mesh.material.polygonOffset = !oz.lift; // (drawn over the skin it's level with)
		f.mesh.material.polygonOffsetFactor = f.mesh.material.polygonOffsetUnits = -2;
		f.uniforms.furDensity.value = oz.density;
		f.uniforms.furComb.value = oz.comb;
		f.uniforms.furRoot.value = oz.root;
		f.uniforms.furSparse.value = oz.sparse ? 1 : 0;
		f.uniforms.furDroop.value = oz.droop;
		f.uniforms.furCurl.value = oz.curl;
		f.uniforms.furPart.value.set(...oz.part);
		f.uniforms.furBare.value.set(...(oz.bare || [0, 0, 0, 0]));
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
