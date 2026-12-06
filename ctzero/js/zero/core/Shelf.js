zero.core.Shelf = CT.Class({
	CLASSNAME: "zero.core.Shelf",
	initPart: function(name, kind, geo, pos, parts, geoprop) {
		const popts = {
			name: name,
			kind: kind,
			position: pos,
			matinstance: this.material
		};
		popts[geoprop || "boxGeometry"] = geo;
		(parts || this.opts.parts).push(popts);
		return popts;
	},
	// a part with its own look, not the piece's shared material - material and/or texture
	own: function(part, material, texture) {
		if (!material && !texture) return part;
		delete part.matinstance;
		material && (part.material = material);
		texture && (part.texture = texture);
		return part;
	},
	initLegs: function(girth, height, x, y, z) {
		const l = this.opts.legs; // (their own look: legs.material / legs.texture - eg black posts on a
		// wood bookshelf, wood legs under a fabric bed - see own())
		for (let i = 0; i < 4; i++) {
			this.own(this.initPart("leg" + i, "leg", [girth, height, girth], [x, y, z]), l.material, l.texture);
			if (i % 2)
				x *= -1;
			else
				z *= -1;
		}
	},
	initSide: function(name, geo, pos, parts) { // (panelMaterial / panelTexture: their own look - eg a bed's wood headboard)
		const oz = this.opts;
		return this.own(this.initPart(name, "side", geo, pos, parts), oz.panelMaterial, oz.panelTexture);
	},
	initLevel: function(i, voff) {
		const oz = this.opts, w = oz.width, d = oz.depth, dz = oz.drawers,
			t = oz.thickness, s = oz.spacing, ll = oz.legs.length,
			popts = this.initPart("level" + (i + 1), "level",
				[w, t, d], [0, ll + s * i - voff, 0]);
		dz && dz > i && this.setDrawer(popts);
	},
	initLevels: function(voff) {
		for (let i = 0; i < this.opts.levels; i++)
			this.initLevel(i, voff);
	},
	initLid: function(voff) {
		var oz = this.opts, s = oz.spacing, lz = oz.levels, ll = oz.legs.length,
			popts = this.initPart("lid", "cover", oz.width / 2,
				[0, ll + s * lz - voff, 0], null, "halfCylinder");
		popts.rotation = [0, 0, Math.PI / 2];
	},
	// top{} - slab over the whole unit (eg a countertop): thickness, overhang (front),
	// backOverhang, sideOverhang, and an optional texture of its own (else the shared material)
	initTop: function(top) {
		const oz = this.opts, w = oz.width, d = oz.depth, ov = top.overhang || 0,
			bov = top.backOverhang || 0, sov = top.sideOverhang || 0, t = top.thickness || 4,
			popts = {
				name: "top",
				kind: "cover",
				boxGeometry: [w + sov * 2, t, d + ov + bov],
				position: [0, this._bodyTop + t / 2, (ov - bov) / 2]
			};
		if (top.texture)
			popts.texture = top.texture;
		else
			popts.matinstance = this.material;
		oz.parts.push(popts);
	},
	// doors (count) - hinged panels across the front, each hanging off a pivot part on its
	// hinge line (like Toilet's lid), so opening is a true rotation around y. doors in the
	// left half hinge on their left edge, right half on their right (so a pair opens out
	// from the middle). handles: "top" (base cabinets) or "bottom" (wall cupboards)
	initDoors: function(height, y) {
		const oz = this.opts, n = oz.doors, w = oz.width, wh = w / 2, dw = w / n,
			dt = Math.max(2, oz.thickness), z = oz.depth / 2 + dt / 2,
			hy = (oz.handles == "bottom" ? -1 : 1) * (height / 2 - 8);
		for (let i = 0; i < n; i++) {
			const left = i < n / 2, swing = left ? 1 : -1, // +1: hinge left, door extends +x
				hx = -wh + i * dw + (left ? 0 : dw), name = "door" + i,
				pivot = {
					name: name,
					kind: "hinged",
					isDoor: true,
					swing: swing,
					position: [hx, y, z],
					parts: []
				};
			this.initPart("panel" + i, "side", [dw - 1, height - 1, dt],
				[swing * dw / 2, 0, 0], pivot.parts);
			pivot.parts.push({
				name: "handle" + i,
				kind: "attachment",
				boxGeometry: [1.5, Math.min(12, height / 4), 1.5],
				position: [swing * (dw - 4), hy, dt / 2 + 1],
				material: { color: 0xaaaaaa, shininess: 100 }
			});
			oz.parts.push(pivot);
			this.doors.push(name);
		}
	},
	setDrawer: function(popts) {
		var oz = this.opts, t = oz.thickness, outer;
		popts.parts = [];
		popts.isDrawer = true;
		this.drawers.push(popts.name);
		outer = this.initSide("outer", [oz.width, oz.spacing, t],
			[0, oz.spacing / 2, oz.depth / 2], popts.parts);
		// a pull like the doors' handles (see initDoors()) - brushed steel, standing off the
		// front (in the drawer's own material, it all but vanished) - but lying across it
		outer.parts = [{
			name: "handle",
			kind: "attachment",
			boxGeometry: [Math.min(20, oz.width / 4), 1.5, 1.5],
			position: [0, 0, t / 2 + 1],
			material: { color: 0xaaaaaa, shininess: 100 }
		}];
	},
	preassemble: function() {
		const oz = this.opts, pz = oz.parts, tx = oz.texture,
			w = oz.width, d = oz.depth, l = oz.legs,
			wh = w / 2, dh = d / 2, ll = l.length, lw = l.width,
			sheight = (oz.levels - ((oz.sides == "tall") ? 0 : 1)) * oz.spacing,
			bheight = (oz.back == "tall") ? (sheight + oz.spacing) : sheight,
			fheight = (oz.front == "tall") ? (sheight + oz.spacing) : sheight,
			lfl = l.full ? (ll + sheight) : ll, llh = lfl / 2,
			fullheight = bheight + ll, voff = fullheight / 2,
			legy = llh - voff,
			backy = ll + bheight / 2 - voff,
			fronty = ll + fheight / 2 - voff,
			sidey = ll + sheight / 2 - voff;
		this.material = this.getMaterial();
		this.drawers = [];
		this.doors = [];
		this._bodyTop = ll + bheight - voff;
		this.initLegs(lw, lfl, wh, legy, dh);
		// (opts.panel: the back/front/sides' thickness - eg a couch's padded arms and back. thicker
		// ones are set in, so their outer faces stay where 2-thick boards' were)
		const pt = oz.panel, pin = (pt - 2) / 2;
		oz.back && this.initSide("back", [w, bheight, pt], [0, backy, pin - dh]);
		oz.front && this.initSide("front", [w, fheight, pt], [0, fronty, dh - pin]);
		if (oz.sides) {
			this.initSide("left", [pt, sheight, d], [pin - wh, sidey, 0]);
			this.initSide("right", [pt, sheight, d], [wh - pin, sidey, 0]);
		}
		this.initLevels(voff);
		oz.lid && this.initLid(voff);
		oz.top && this.initTop(oz.top);
		oz.doors && this.initDoors(bheight, backy);
		pz.push({
			name: "looker",
			position: [0, 50, 100]
		});
	},
	postassemble: function() {
		this.opts.items.forEach(this.placeItem);
	},
	// top of the highest horizontal surface - the top slab, else the highest level (board) -
	// rather than bounds.max.y, which for eg a chair is the top of its back. so standing on,
	// sitting on, or lying on a Shelf all land on the actual surface. (lidded: just bounds)
	getTop: function() {
		const oz = this.opts, slab = this.top || this["level" + oz.levels],
			t = this.top ? (oz.top.thickness || 4) : oz.thickness;
		if (this.lid || !slab || !slab.isReady())
			return this.getBounds().max.y;
		return slab.position(null, true).y + t / 2;
	},
	openable: function() {
		return !!(this.drawers.length || this.doors.length || this.lid);
	},
	openbutt: function(onopen, approach, lopts) {
		var open = this.open, close = this.close, toggle = function() {
			if (lopts && lopts.locked)
				return per.say("it's locked!");
			b._opened = !b._opened;
			b._opened ? open() : close();
			b.innerHTML = b._opened ? "close" : "open";
			if (b._opened && !opened) {
				opened = true;
				onopen && onopen();
			}
		}, per = zero.core.current.person, atoggle = () => per.touch(this, toggle),
			b = CT.dom.button("open", approach ? atoggle : toggle), opened;
		return b;
	},
	opener: function() {
		const options = this.drawers.concat(this.doors);
		this.lid && options.unshift("lid");
		if (!options.length)
			return this.log("nothing to open!");
		if (options.length == 1)
			return this.open(options.pop());
		CT.moda.choice({
			prompt: "want to open this " + this.opts.variety + "?",
			data: options,
			cb: this.open
		});
	},
	open: function(compartment) {
		if (!compartment && this.doors.length) // eg openbutt() - open all the doors
			return this.doors.forEach(d => this.open(d));
		compartment = this.getCompartment(compartment);
		if (!compartment || compartment._opened) return this.log("nothing to open!");
		compartment._opened = true;
		if (compartment.opts.isDoor)
			compartment.slide("rotation", "y", -compartment.opts.swing * Math.PI / 2);
		else if (compartment.opts.isDrawer)
			compartment.slide("position", "z", this.opts.depth);
		else // lid
			compartment.slide("rotation", "x", -Math.PI / 2);
	},
	close: function(compartment) {
		if (!compartment && this.doors.length)
			return this.doors.forEach(d => this.close(d));
		compartment = this.getCompartment(compartment);
		if (!compartment || !compartment._opened) return this.log("nothing to close!");
		compartment._opened = false;
		if (compartment.opts.isDoor)
			compartment.slide("rotation", "y", 0);
		else if (compartment.opts.isDrawer)
			compartment.slide("position", "z", 0);
		else // lid
			compartment.slide("rotation", "x", 0);
	},
	getCompartment: function(compartment) {
		return this[compartment] || this.lid || (this.drawers[0] && this[this.drawers[0]]);
	},
	placeItem: function(item, i) {
		const oz = this.opts;
		if (typeof i != "number") {
			i = oz.items.length;
			oz.items.push(item);
		}
		if (!item.position) {
			const w = oz.width - 10, // TODO: configurize?
				pos = i * 9, x = (pos % w) - w / 2,
				lev = oz.levels - Math.floor(pos / w),
				y = this["level" + lev].position().y + 8; // assume book....
			item.position = [x, y, 0];
		}
		this.attach(item);
	},
	removeItem: function(item) {
		CT.data.remove(this.opts.items, item);
		this.detach(item.name);
	},
	peruse: function() {
		this.closeup();
		CT.modal.choice({
			prompt: "want to read a book?",
			data: Object.keys(this.book),
			cb: bookname => zero.core.current.person.touch(this[bookname],
				this[bookname].read, null, this)
		});
	},
	perusebutt: function() {
		return CT.dom.button("peruse", this.peruse);
	},
	closeup: function() {
		var cam = zero.core.camera;
		cam.perspective();
		cam.follow(this);
		cam.move(this.looker.position(null, true));
	},
	// a piece of an ensemble (see Shelving) reports its world position (a getter, without
	// world): the person code (approach(), orient(), Doer's sit/lie) treats a carpentry
	// position as room-relative, and a piece's own is relative to its ensemble. (so don't
	// give a piece positioners to move it by - see Thing.setBounds(): set its position)
	position: function(position, world) {
		return zero.core.Thing.prototype.position.call(this, position,
			world || (!position && this.opts.ensemble));
	},
	// a look from templates.one.carpentry (see zero.core.Shelf.style()) - swapping the old one's
	// looks for the new one's (and an ensemble piece's fallback, tex: its ensemble's texture)
	// and rebuilding. (an instance value the old style also set goes with it - eg a texture
	// picked in the builder over the style's)
	restyle: function(style, tex) {
		const zcs = zero.core.Shelf, oz = this.opts;
		zcs.unfill(oz);
		if (style)
			oz.style = style;
		else
			delete oz.style;
		if (tex !== undefined && !oz.ownTexture)
			delete oz.texture;
		Object.assign(oz, zcs.fill(oz));
		if (tex !== undefined && !this.ownsTexture())
			oz.texture = tex;
		delete this.material; // (see preassemble(): a fresh one, from the new look)
		this.refresh();
		oz.items.forEach(this.placeItem); // (refresh() doesn't postassemble())
	},
	// whether its texture's its own (an instance texture, or its style's) - else, for an ensemble
	// piece, it takes its ensemble's (see zero.core.Shelving)
	ownsTexture: function() {
		const oz = this.opts;
		return oz.ownTexture || ("texture" in zero.core.Shelf.style(oz.variety, oz.style));
	},
	init: function(opts) {
		this.opts = opts = zero.core.Shelf.fill(opts, this.opts);
	}
}, zero.core.Thing);

// carpentry looks (variety -> style -> opts), filled in by one (templates.one.carpentry) -
// as zero.core.Appliance.templates are, but keyed by style (opts.style), since a carpentry
// variety is already the kind of furniture (zero.base.carpentry: its structure)
zero.core.Shelf.styles = {};
zero.core.Shelf.style = function(variety, style) {
	const vz = style && zero.core.Shelf.styles[variety];
	return (vz && vz[style]) || {};
};
zero.core.Shelf.defaults = function() {
	return {
		levels: 1,
		width: 40,
		depth: 40,
		spacing: 20,
		thickness: 4,
		panel: 2, // the back/front/sides' thickness
		sides: false, // |true|tall
		front: false, // |true|tall
		back: false,  // |true|tall
		items: []
	};
};
zero.core.Shelf.legDefaults = {
	width: 4,
	length: 40,
	full: true
};
zero.core.Shelf.nested = ["legs", "top"]; // (merged a level down - eg a style's legs.texture over a preset's legs.length)
// opts over its style over its variety's preset over the defaults (over under: eg Thing's)
zero.core.Shelf.fill = function(opts, under) {
	const zcs = zero.core.Shelf, bs = zero.base.carpentry[opts.variety] || {},
		st = zcs.style(opts.variety, opts.style),
		filled = CT.merge(opts, st, bs, zcs.defaults(), under);
	filled.legs = CT.merge(opts.legs || (under && under.legs), st.legs, bs.legs, zcs.legDefaults);
	if (filled.top && typeof filled.top == "object") // (not top: false)
		filled.top = CT.merge(opts.top, st.top, bs.top);
	return filled;
};
// strips (in place) what fill() added - whatever's the same as its style's, preset's, or the
// defaults' - leaving the instance's own (see restyle())
zero.core.Shelf.unfill = function(oz) {
	const zcs = zero.core.Shelf, bs = zero.base.carpentry[oz.variety] || {},
		st = zcs.style(oz.variety, oz.style), dz = zcs.defaults(),
		strip = function(o, layers) {
			for (const k in o)
				if (layers.some(l => l && (k in l) && l[k] === o[k]))
					delete o[k];
		};
	zcs.nested.forEach(function(k) {
		oz[k] && typeof oz[k] == "object" && strip(oz[k],
			[st[k], bs[k], (k == "legs") && zcs.legDefaults]);
	});
	strip(oz, [st, bs, dz]);
	zcs.nested.forEach(k => oz[k] && typeof oz[k] == "object" && !Object.keys(oz[k]).length && delete oz[k]);
};

// the class for a carpentry variety: Shelving for an ensemble (a preset with pieces), else Shelf
zero.core.Shelf.thing = function(variety) {
	const bs = zero.base.carpentry[variety];
	return (bs && bs.pieces) ? "Shelving" : "Shelf";
};

// a piece's height (body: legs + back/sides - not a top slab), as preassemble() works it out,
// from its opts over its style over its variety's preset over the defaults (see fill())
zero.core.Shelf.height = function(opts) {
	const bs = zero.base.carpentry[opts.variety] || {}, dz = { levels: 1, spacing: 20, sides: false, back: false },
		st = zero.core.Shelf.style(opts.variety, opts.style),
		get = k => (k in opts) ? opts[k] : (k in st) ? st[k] : (k in bs) ? bs[k] : dz[k],
		legs = Object.assign({ length: 40 }, bs.legs, st.legs, opts.legs),
		levels = get("levels"), spacing = get("spacing"),
		sheight = (levels - ((get("sides") == "tall") ? 0 : 1)) * spacing;
	return legs.length + ((get("back") == "tall") ? sheight + spacing : sheight);
};
