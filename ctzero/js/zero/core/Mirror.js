// wall-affixed mirror: a Reflector pane sized for close-up viewing, with an
// optional decorative frame part (geometry/texture configurable via opts.frame).
// frame.style "ornate": gilded (unless frame.material says otherwise) and layered - the
// frame, a raised lip around the glass, a rosette at each corner, a crest on top.
// kind: "poster" reuses Thing's existing wall-placement support (autoRot()/
// wallStick() in Thing.js, plus arrow-key repositioning in Controls.js) - just
// pass a "wall" (0-3) and "bone"/"anchor" like any other wall-mounted thing.
zero.core.Mirror = CT.Class({
	CLASSNAME: "zero.core.Mirror",
	preassemble: function() {
		var oz = this.opts, f = oz.frame;
		if (!f) return;
		oz.parts.push(CT.merge(f.part, {
			name: "frame",
			boxGeometry: true,
			scale: [oz.width + f.border * 2, oz.height + f.border * 2, f.depth],
			position: [0, 0, -(f.depth / 2 + 0.5)], // sits just behind the reflective pane
			material: f.material,
			texture: f.texture
		}));
		f.style == "ornate" && this.ornate();
	},
	ornate: function() { // (see the header - all in the frame's material, in front of it)
		var oz = this.opts, f = oz.frame, pz = oz.parts, w = oz.width, h = oz.height,
			b = f.border, lip = Math.max(1, b * 0.3), ro = w / 2 + b / 2, rv = h / 2 + b / 2,
			part = (name, extra) => pz.push(CT.merge(extra, { name: name, kind: "frame",
				material: f.material, texture: f.texture }));
		// the lip: four bars, just outside the glass, standing proud of it
		[[0, h / 2 + lip / 2, w + lip * 2, lip], [0, -h / 2 - lip / 2, w + lip * 2, lip],
			[w / 2 + lip / 2, 0, lip, h], [-w / 2 - lip / 2, 0, lip, h]].forEach(function(l, i) {
			part("lip" + i, { boxGeometry: [l[2], l[3], 1.2], position: [l[0], l[1], 0.3] });
		});
		// a bead along the frame's middle (a raised rope of molding, all the way around)
		[[0, rv, w + b * 2], [0, -rv, w + b * 2]].forEach(function(r, i) {
			part("beadx" + i, { cylinderGeometry: [0.55, 0.55, r[2], 8], rotation: [0, 0, Math.PI / 2],
				position: [r[0], r[1], 0] });
		});
		[[ro, 0, h + b * 2], [-ro, 0, h + b * 2]].forEach(function(r, i) {
			part("beady" + i, { cylinderGeometry: [0.55, 0.55, r[2], 8], position: [r[0], r[1], 0] });
		});
		// rosettes at the corners
		[[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(function(c, i) {
			part("rosette" + i, { sphereGeometry: b * 0.55, scale: [1, 1, 0.45],
				position: [c[0] * ro, c[1] * rv, 0.6] });
		});
		// the crest: a half-round over the top's middle, with a finial
		// (a half cylinder's half-disc is on its +x side, about y: turned (y, then x) to stand on the
		// frame's top, round side up, as thick as the frame)
		part("crest", { halfCylinder: b * 1.6, geomult: f.depth / (b * 1.6), rotation: [Math.PI / 2, Math.PI / 2, 0],
			position: [0, h / 2 + b, -(f.depth / 2 + 0.5)] });
		part("finial", { sphereGeometry: b * 0.45, position: [0, h / 2 + b * 2.95, -(f.depth / 2 + 0.5)] });
	},
	init: function(opts) {
		var frameDefaults = {
			border: 4,
			depth: 3,
			material: { color: 0x2b1d0e }, // placeholder - override via opts.frame.material
			texture: null,
			part: {}
		};
		this.opts = opts = CT.merge(opts, {
			kind: "mirror",
			width: 40,
			height: 60,
			textureWidth: 1024,
			textureHeight: 1024,
			frame: frameDefaults
		}, this.opts);
		if (opts.frame) { // merge caller's partial frame opts over the defaults, not replace them
			if (opts.frame.style == "ornate") // (gilt - unless it says otherwise)
				frameDefaults.material = { color: 0xc9a243, specular: 0xfff0b0, shininess: 90 };
			opts.frame = CT.merge(opts.frame, frameDefaults);
		}
		// Reflector.init() already ran (and derived planeGeometry from ITS width/height
		// defaults) before this - redo it now that width/height reflect Mirror's own defaults
		if (!this.min_opts.planeGeometry && !this.min_opts.geometry)
			opts.planeGeometry = [opts.width, opts.height];
	}
}, zero.core.Reflector);
