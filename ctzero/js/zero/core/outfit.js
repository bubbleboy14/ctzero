// outfits: what a body wears (painted on, that is - see zero.core.Garment for cloth), over its own skin. for a body
// with the "default" uv map (opts.uvmap - see zero.core.Thing.remap()): without one ("legacy"), most of it shares one
// patch of its texture, so there's nowhere to put a sleeve.
//
// opts.outfit - false (or none) for just its own texture - or (a path to: eg "templates.one.outfit.casual"):
//   skin: color, over the skin texture (default: the head's)
//   skinmap: another skin texture, instead (eg "skeleton": bones - skin.skeleton.jpg, see harness/uv/paint.py)
//   top, bottom, shoes, gloves: a style (see styles), or { style, color, color2 (trim, pattern), trim, pattern } -
//     left out, it's bare there
// the layers (see harness/uv/paint.py: each garment's shading, tinted here) are drawn onto a canvas, the body's
// texture. another's the map its fur grows by (see zero.core.fur): not where there are clothes.
zero.core.outfit = {
	path: "/maps/one/outfit/",
	order: ["bottom", "shoes", "top", "gloves"], // (what's over what)
	styles: {
		top: ["tee", "vneck", "tank", "crop", "longsleeve", "shirt", "sweater", "jacket", "tunic"],
		bottom: ["jeans", "trousers", "shorts", "leggings", "briefs"],
		shoes: ["sneakers", "shoes", "boots", "socks"],
		gloves: ["gloves", "fingerless", "wraps"]
	},
	patterns: ["stripes", "plaid", "dots", "camo", "scales", "star"],
	skinmaps: ["skeleton"], // (skin textures besides skin.jpg - outfit.skinmap: see above)
	defaults: {
		color: 0xffffff,
		color2: 0x333333
	},
	_plain: ["gloves.wraps"], // (no trim)
	_imgs: {},
	_tmps: {},
	_img: function(name, cb) { // (null if it isn't there)
		var zco = zero.core.outfit, i = zco._imgs[name], path = zco.path + name + (name.startsWith("skin") ? ".jpg" : ".png");
		if (!i) {
			i = zco._imgs[name] = { cbs: [], img: new Image() };
			i.img.onload = i.img.onerror = function(e) {
				i.done = true;
				if (e.type == "error")
					i.img = null;
				i.cbs.forEach(f => f());
				i.cbs.length = 0;
			};
			i.img.src = path;
		}
		i.done ? cb() : i.cbs.push(cb);
	},
	_canvas: function(size) {
		var c = document.createElement("canvas");
		c.width = c.height = size;
		return c;
	},
	_tmp: function(name, size) { // (a scratch one)
		var zco = zero.core.outfit, k = name + size;
		return zco._tmps[k] = zco._tmps[k] || zco._canvas(size);
	},
	_css: function(color) {
		return "#" + new THREE.Color(color).getHexString();
	},
	// a layer (img), shaded by itself, in a color - or with a pattern: { img, color }
	_tint: function(name, img, color, size, pattern) {
		var zco = zero.core.outfit, c = zco._tmp(name, size), x = c.getContext("2d");
		x.globalCompositeOperation = "source-over";
		x.fillStyle = zco._css(color);
		x.fillRect(0, 0, size, size);
		pattern && x.drawImage(zco._tint("pattern", pattern.img, pattern.color, size), 0, 0);
		x.globalCompositeOperation = "multiply";
		x.drawImage(img, 0, 0, size, size);
		x.globalCompositeOperation = "destination-in";
		x.drawImage(img, 0, 0, size, size);
		return c;
	},
	_texture: function(size, fur) {
		var tx = new THREE.Texture(zero.core.outfit._canvas(size));
		if (!fur)
			tx.anisotropy = 4;
		return tx;
	},
	named: function(oz) { // (a path to one: loads whatever it's in, if need be)
		if (typeof oz != "string")
			return oz;
		CT.require(oz.split(".").slice(0, -1).join("."), true);
		return CT.module(oz);
	},
	// an outfit's opts, filled in: { skin, worn: [{ kind, style, color, ... }] }
	parse: function(oz) {
		var zco = zero.core.outfit, d = { worn: [] };
		oz = zco.named(oz);
		if (!oz) return null;
		d.skin = oz.skin;
		d.skinmap = oz.skinmap ? ("skin." + oz.skinmap) : "skin";
		zco.order.forEach(function(kind) {
			var g = oz[kind];
			if (typeof g == "string")
				g = { style: g };
			if (!g || !zco.styles[kind].includes(g.style)) return;
			g = CT.merge(g, zco.defaults, { kind: kind });
			if (!("trim" in g))
				g.trim = g.color2;
			d.worn.push(g);
		});
		return d;
	},
	// dresses a body, per its opts.outfit - or undresses it (to its own texture)
	wear: function(body) {
		var zco = zero.core.outfit, mat = body.material, fit = zco.fits(body) && zco.parse(body.opts.outfit),
			size = (CT.info.mobile || body.person != zero.core.current.person) ? 1024 : 2048,
			o = body._outfit, names, left, wid;
		if (!fit || !mat) {
			if (o && mat) {
				zero.core.util.setTexture(body);
				zero.core.util.texUpOnLoad(mat);
				mat.needsUpdate = true;
			}
			zco.off(body);
			return zero.core.fur.grow(body);
		}
		if (!o || o.size != size) {
			zco.off(body);
			o = body._outfit = { size: size, map: zco._texture(size), fur: zco._texture(512, true) };
		}
		if (!("skin" in fit) || fit.skin == undefined)
			fit.skin = zco.skin(body);
		if (mat.map != o.map) { // (just skin, till the layers are here)
			left = o.map.image.getContext("2d");
			left.fillStyle = zco._css(new THREE.Color(0xdaac8d).multiply(new THREE.Color(fit.skin)));
			left.fillRect(0, 0, size, size);
			o.map.needsUpdate = true;
			mat.map = o.map;
			mat.needsUpdate = true;
		}
		wid = o.wid = (o.wid || 0) + 1;
		names = [fit.skinmap, "fur"];
		fit.worn.forEach(function(g) {
			var n = g.kind + "." + g.style;
			names.push(n);
			zco._plain.includes(n) || names.push(n + ".trim");
			g.pattern && names.push("pattern." + g.pattern);
		});
		left = names.length;
		names.forEach(n => zco._img(n, function() {
			if (--left || body._outfit != o || o.wid != wid || body.removed) return; // (changed again by now)
			zco._draw(body, fit);
		}));
	},
	_draw: function(body, fit) {
		var zco = zero.core.outfit, o = body._outfit, size = o.size, img = n => (zco._imgs[n] || {}).img,
			c = o.map.image, x = c.getContext("2d"), f = o.fur.image, fx = f.getContext("2d"), fs = f.width;
		x.globalCompositeOperation = "source-over";
		x.fillStyle = zco._css(fit.skin);
		x.fillRect(0, 0, size, size);
		fx.fillStyle = "#ffffff";
		fx.fillRect(0, 0, fs, fs);
		img("fur") && fx.drawImage(img("fur"), 0, 0, fs, fs);
		if (img(fit.skinmap)) {
			x.globalCompositeOperation = "multiply";
			x.drawImage(img(fit.skinmap), 0, 0, size, size);
			x.globalCompositeOperation = "source-over";
		}
		fit.worn.forEach(function(g) {
			var n = g.kind + "." + g.style, i = img(n), t = img(n + ".trim"), p = g.pattern && img("pattern." + g.pattern);
			if (!i) return;
			x.drawImage(zco._tint("garment", i, g.color, size, p && { img: p, color: g.color2 }), 0, 0);
			t && x.drawImage(zco._tint("garment", t, g.trim, size), 0, 0);
			fx.drawImage(zco._tint("fur", i, 0x000000, fs), 0, 0);
		});
		o.map.needsUpdate = o.fur.needsUpdate = true;
		zero.core.fur.grow(body); // (or sheds it)
	},
	off: function(body) {
		var o = body._outfit;
		if (!o) return;
		delete body._outfit;
		zero.core.fur.shed(body); // (it's by the other map)
		o.map.dispose();
		o.fur.dispose();
	},
	fits: function(body) { // (it's got the uv map for it)
		return !!body._remapped;
	},
	skin: function(body) { // (the color over its head's texture - so, the body's too)
		var h = body.head, m = h && h.opts && h.opts.material;
		return (h && h.material && h.material.color) || (m && "color" in m && m.color) || 0xffffff;
	},
	// a body's fur opts (see zero.core.fur.grow()) - true: like its head's
	fur: function(body, oz) {
		var zco = zero.core.outfit, h = body.head, hfur = (h && h.opts && typeof h.opts.fur == "object") ? h.opts.fur : {};
		if (!zco.fits(body) || (body.opts.outfit && !body._outfit)) // (not yet: its map's on the way)
			return null;
		if (oz == true)
			oz = {};
		oz = CT.merge(oz, { length: hfur.length, density: hfur.density, color: hfur.color, root: hfur.root });
		for (var k in oz)
			if (oz[k] == undefined)
				delete oz[k];
		oz.density = (oz.density || zero.core.fur.defaults.density) * 2.2; // (as thick as on a head: the map covers more)
		return CT.merge({ map: body._outfit ? body._outfit.fur : (zco.path + "fur.png") }, oz, {
			part: [0, 40, 10], // (combed down)
			droop: 0.5
		});
	}
};
