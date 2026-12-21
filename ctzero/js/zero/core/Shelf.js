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
		const wear = this.opts.wear;
		if (!material && !texture) return part;
		this.opts.scuff && (part.scuff = this.opts.scuff); // (its own material - see zero.core.util.scuff())
		delete part.matinstance;
		(material || wear) && (part.material = zero.core.Shelf.worn(material, wear));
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
			this.own(popts, null, top.texture);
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
			if (oz.glazed) // (eg a trophy case's) glass, in a frame - see glaze()
				this.glaze(i, dw - 1, height - 1, dt, swing * dw / 2, pivot.parts);
			else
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
	// a glazed door (opts.glazed: true, or the glass's material opts): a pane of glass (its own
	// material - clear, a little sheen) in a frame (rails and stiles - the piece's material)
	glaze: function(i, w, h, t, x, parts) {
		const oz = this.opts, fw = Math.min(5, w / 6), glass = this.initPart("glass" + i, "side",
			[w - fw * 2, h - fw * 2, t * 0.3], [x, 0, 0], parts);
		delete glass.matinstance;
		glass.noAlphaTest = true;
		glass.material = CT.merge(oz.glazed === true ? {} : oz.glazed, {
			color: 0xe4f2f4,
			specular: 0xffffff,
			shininess: 150,
			transparent: true,
			opacity: 0.16,
			side: THREE.DoubleSide
		});
		[[w, fw, 0, (h - fw) / 2], [w, fw, 0, (fw - h) / 2], [fw, h - fw * 2, (fw - w) / 2, 0],
			[fw, h - fw * 2, (w - fw) / 2, 0]].forEach((f, j) => this.initPart("frame" + i + "_" + j,
				"side", [f[0], f[1], t], [x + f[2], f[3], 0], parts));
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
		this.material = this.material || this.wornMaterial();
		this.drawers = [];
		this.doors = [];
		this._bodyTop = ll + bheight - voff;
		this._floor = -voff; // (where its legs stand - eg a tool leaning on it: see placeItem())
		this._height = fullheight;
		this.initLegs(lw, lfl, wh, legy, dh);
		// (opts.panel: the back/front/sides' thickness - eg a couch's padded arms and back. thicker
		// ones are set in, so their outer faces stay where 2-thick boards' were)
		const pt = oz.panel, pin = (pt - 2) / 2;
		if (oz.back && oz.fold) // (eg a futon's) hinged along its bottom edge, on the seat - see foldTo()
			this.initFold(w, bheight, pt, ll + oz.thickness / 2 - voff, dh);
		else if (oz.back)
			this.initSide("back", [w, bheight, pt], [0, backy, pin - dh]);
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
		const shift = this.stateShift(); // (states - eg a futon's bed, out from its couch)
		if (shift.y || shift.z)
			pz.forEach(function(p) {
				const pp = p.position || [0, 0, 0];
				p.position = [pp[0], pp[1] + shift.y, pp[2] + shift.z];
			});
	},
	postassemble: function() {
		this.opts.items.forEach(this.placeItem);
		this.opts.fold && this.foldTo(this.opts.folded ? 1 : 0);
	},
	// fold (eg a futon - see zero.base.carpentry): the back on a hinge (its bottom edge, on the
	// seat's top, at the back), its panel standing up from it
	initFold: function(w, height, pt, y, dh) {
		const hinge = {
			name: "backHinge",
			kind: "hinged",
			position: [0, y, pt - dh],
			parts: []
		};
		this.initSide("back", [w, height, pt], [0, height / 2, -pt / 2], hinge.parts);
		this.opts.parts.push(hinge);
		this._folding = { height: height, pt: pt, hinge: pt - dh, legz: dh, at: 0 };
	},
	// pose: 0 (the back up - a couch) to 1 (folded flat - a bed). the back tips back (around its
	// hinge) as the hinge, the seat, and the front legs slide forward - just enough that the
	// back's top stays on the wall line, sliding down it, as a futon's does
	foldTo: function(f) {
		const fz = this._folding;
		if (!fz || !this.backHinge) return;
		// (postassemble() calls this before the parts are built - no placers yet - so wait)
		const unready = [this.backHinge, this.level1, this.leg0, this.leg3].find(p => p && !p.isReady());
		if (unready)
			return unready.onReady(() => this.foldTo(f));
		const phi = -f * Math.PI / 2, pt = fz.pt,
			h = -pt - fz.height * Math.sin(phi) + pt * Math.cos(phi);
		fz.at = f;
		this.backHinge.adjust("rotation", "x", phi);
		this.backHinge.adjust("position", "z", fz.hinge + h);
		this.level1 && this.level1.adjust("position", "z", h);
		this.leg0 && this.leg0.adjust("position", "z", fz.legz + h); // (the front legs - see initLegs())
		this.leg3 && this.leg3.adjust("position", "z", fz.legz + h);
	},
	// eases (smoothstep) from its pose to f (0 or 1) - see foldTo() - over dur (ms - 1500). on
	// the way, it can be sent back (restate() again): it just turns around
	fold: function(f, dur) {
		const fz = this._folding;
		if (!fz) return;
		fz.target = f;
		fz.rate = 1000 / (dur || 1500);
		fz.p = ("p" in fz) ? fz.p : fz.at;
		if (fz.ticker) return;
		fz.ticker = dts => {
			const dir = Math.sign(fz.target - fz.p);
			fz.p = dir > 0 ? Math.min(fz.target, fz.p + dts * fz.rate) : Math.max(fz.target, fz.p - dts * fz.rate);
			this.foldTo(fz.p * fz.p * (3 - 2 * fz.p));
			if (fz.p == fz.target) {
				zero.core.util.untick(fz.ticker);
				delete fz.ticker;
				delete this.radii; // (its new shape - eg twice as deep)
				this._.setBounds();
			}
		};
		zero.core.util.ontick(fz.ticker);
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
	// (opts.conceals - a key: see Thing.concealed()) standing in front of something (eg a door),
	// till it's shoved aside (see shove()) - for the session
	concealing: function() {
		const c = this.opts.conceals;
		return !!c && !zero.core.Thing.revealed(c);
	},
	// where a shove puts it: along its back (its local x - opts.shove: how far, default its width
	// + 10 - negative, the other way), in the room
	shoveTo: function() {
		const oz = this.opts, d = oz.shove || (oz.width + 10),
			yaw = (oz.rotation || [0, 0, 0])[1], p = oz.position;
		return { x: p[0] + d * Math.cos(yaw), z: p[2] - d * Math.sin(yaw) };
	},
	// (a concealer - see concealing()) slid aside, scraping along the wall (opts.shoveTime - ms,
	// 2500), uncovering what was behind it (see Thing.concealed()) - and for the session: back
	// here, it's still aside (see unshoved())
	shove: function() {
		const zc = zero.core, per = zc.current.person, oz = this.opts, aud = zc.Appliance.audio,
			to = this.shoveTo(), pos = this.placer.position;
		if (!this.concealing())
			return per && per.sayone(["it won't go any further", "that's far enough", "it's stuck"]);
		if (this._shoving) return;
		this._shoving = true;
		aud && aud.slide && this.sfx(aud.slide);
		per && per.sayone(["hnnngh", "it's heavy", "here goes", "come on..."]);
		const dims = ["x", "z"].filter(d => Math.abs(to[d] - pos[d]) > 0.01);
		let left = dims.length;
		const done = () => {
			if (--left > 0) return;
			this.shoved();
			zc.Thing.revealed(oz.conceals, true);
			zc.Person.audio && this.sfx(zc.Person.audio.thud);
			per && setTimeout(() => per.sayone(oz.revealSay || ["what's this?", "there's a door back here!",
				"well, well, well", "a secret door!"]), 600);
		};
		dims.forEach(d => this.slide("position", d, to[d], oz.shoveTime || 2500, done));
	},
	// where it was shoved to (see shove()) - exactly (the slide overshoots a hair) - and its bounds
	shoved: function() {
		const to = this.shoveTo();
		this.adjust("position", "x", to.x);
		this.adjust("position", "z", to.z);
		setTimeout(() => { // (once its matrices are current - like Gate.close())
			this._shoving = false;
			delete this.radii;
			this._.setBounds();
		}, 200);
	},
	// (built) shoved aside earlier this session: still aside
	unshoved: function() {
		this.opts.conceals && !this.concealing() && this.shoved();
	},
	stock: function() { // (its items - see zero.core.Item.home())
		return this.opts.items;
	},
	placeItem: function(item, i) {
		const oz = this.opts;
		if (typeof i != "number") {
			i = oz.items.length;
			oz.items.push(item);
		}
		const rest = (item.kind == "tool") && zero.core.Tool.template(item).rest; // (see zero.core.Tool)
		if (rest && rest.lean && !item.position)
			return this.lean(item);
		if (!item.position) { // (item.shelf: which shelf - 0, the top one, on down - in a row with the others on it, in
			// order. else: in order, filling the top shelf, then the next...)
			const w = oz.width - 10, // TODO: configurize?
				onShelf = typeof item.shelf == "number",
				pos = (onShelf ? oz.items.slice(0, i).filter(t => t.shelf === item.shelf).length : i) * 9,
				x = (pos % w) - w / 2,
				lev = onShelf ? Math.max(1, oz.levels - item.shelf) : oz.levels - Math.floor(pos / w),
				// (its opts' position, not position(): postassemble() places items before the
				// levels are built - eg items set in an environment, without positions)
				y = this["level" + lev].opts.position[1] + (rest // (a tool: lift over the board - else a book)
					? oz.thickness / 2 + (rest.lift || 2) : 8);
			item.position = [x, y, 0]; // (a tool's lying as its rest.rotation has it - see zero.core.Tool)
		}
		// an ornament (eg a trophy - just for looking at): its look, zero.base.items[its ornament - else
		// its name] (a copy - the item itself stays as given: see removeItem(), take())
		const look = item.kind == "ornament" && zero.base.items[item.ornament || item.name];
		this.attach(look ? CT.merge(item, look) : item);
	},
	// a long tool (a mop - see zero.core.Tool) against its front, toward its right end (the next
	// one beside it): its foot on the floor, out (rest.out - 16) from the front, tipped back till
	// it rests on the front edge, as high as it reaches (its rest.span: foot to far end) - else
	// the top's. (the shelf's opts.items: positioned anew each time - see placeItem())
	lean: function(item) {
		const oz = this.opts, rest = zero.core.Tool.template(item).rest,
			i = oz.items.filter(t => t.kind == "tool" && (zero.core.Tool.template(t).rest || {}).lean).indexOf(item),
			out = rest.out || 16, high = Math.min(this._height - 2, (rest.span || this._height) * 0.9);
		this.attach(CT.merge({
			position: [oz.width / 2 - 10 - i * 14, this._floor, oz.depth / 2 + 1.5 + out],
			rotation: [Math.PI - Math.atan(out / high), 0, 0]
		}, item));
	},
	removeItem: function(item) {
		CT.data.remove(this.opts.items, item);
		this.detach(item.name);
	},
	// its books (read one), tapes (take one - see takeTape()), and tools (take one - see takeTool())
	peruse: function() {
		const books = Object.keys(this.book || {}), tapes = Object.keys(this.tape || {}),
			tools = Object.keys(this.tool || {}), takes = tapes.concat(tools),
			label = name => (tapes.includes(name) ? "tape: " : tools.includes(name) ? "tool: " : "book: ") + name;
		this.closeup();
		CT.modal.choice({
			prompt: takes.length ? (books.length ? "read a book, or take something?" : "want to take something?") : "want to read a book?",
			data: books.concat(takes).map(name => ({ name: label(name), item: name })),
			cb: sel => tapes.includes(sel.item) ? this.takeTape(sel.item)
				: tools.includes(sel.item) ? this.takeTool(sel.item)
				: zero.core.current.person.touch(this[sel.item], this[sel.item].read, null, this)
		});
	},
	// an item off the shelf (name), carried (Person.carry(): a temporary hold - it comes back
	// here when you're done) - as its class's carriable() has it (eg zero.core.Tape)
	take: function(name, carriable) {
		const per = zero.core.current.person, thing = this[name],
			item = this.opts.items.find(i => i.name == name);
		if (!thing || !item) return;
		per.touch(thing, () => {
			if (!per.carry(carriable(item, this))) return; // (no free hand)
			this.removeItem(item);
		}, null, this);
	},
	takeTape: function(name) { // (see zero.core.Tape)
		this.take(name, zero.core.Tape.carriable);
	},
	takeTool: function(name) { // (see zero.core.Tool)
		this.take(name, zero.core.Tool.carriable);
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
		this.postassemble(); // (refresh() doesn't: items, fold pose)
	},
	// a wear (see zero.core.Shelf.wears) - over whatever look it has - and rebuilding
	rewear: function(wear) {
		const oz = this.opts;
		if (wear)
			oz.wear = wear;
		else
			delete oz.wear;
		delete this.material;
		this.refresh();
		this.postassemble(); // (refresh() doesn't: items, fold pose)
	},
	// the shared material (see getMaterial()), from its material opts as worn (see worn())
	wornMaterial: function() {
		const oz = this.opts, mopts = oz.material;
		if (!oz.wear)
			return this.getMaterial();
		oz.material = zero.core.Shelf.worn(mopts, oz.wear); // (just for getMaterial())
		const mat = this.getMaterial();
		if (mopts === undefined)
			delete oz.material;
		else
			oz.material = mopts;
		return mat;
	},
	// (a preset with states{} - eg a futon) switching to another - its opts, and rebuilding
	restate: function(state) {
		const zcs = zero.core.Shelf, oz = this.opts;
		zcs.unfill(oz);
		oz.state = state;
		Object.assign(oz, zcs.fill(oz));
		if (oz.fold) // (eg a futon: the same parts, moved - see fold())
			return this.fold(oz.folded ? 1 : 0);
		this.refresh();
		this.postassemble(); // (refresh() doesn't: items, fold pose)
		setTimeout(() => { // (its new shape - eg twice as deep - once its parts are in)
			delete this.radii;
			this._.setBounds();
		}, 100);
	},
	// the states it can switch to (see restate()), other than the current one
	otherStates: function() {
		const oz = this.opts, bs = zero.base.carpentry[oz.variety] || {};
		return Object.keys(bs.states || {}).filter(s => s != oz.state);
	},
	// (a preset with states{}) how far forward (its local z) its current state's middle is from
	// its anchor state's (its position - see preassemble()), and down - eg a futon's bed, laid
	// flat in front of where its couch was. 0s without states
	stateShift: function() {
		const zcs = zero.core.Shelf, oz = this.opts,
			bs = zero.base.carpentry[oz.variety] || {}, anc = bs.states && bs.states[bs.anchorState];
		if (!anc) return { y: 0, z: 0 };
		const aoz = CT.merge(anc, { state: bs.anchorState }, oz);
		return {
			y: (zcs.height(oz) - zcs.height(aoz)) / 2,
			z: (oz.depth - aoz.depth) / 2
		};
	},
	// where to rest (sit or lie - see Doer.recliners) along its local z, from its position
	restOffset: function() {
		const fz = this._folding; // (a futon's bed: its seat slid forward, the back flat behind it)
		return this.stateShift().z + (fz ? fz.at * (fz.height - fz.pt) / 2 : 0);
	},
	// whether its texture's its own (an instance texture, or its style's) - else, for an ensemble
	// piece, it takes its ensemble's (see zero.core.Shelving)
	ownsTexture: function() {
		const oz = this.opts;
		return oz.ownTexture || ("texture" in zero.core.Shelf.style(oz.variety, oz.style));
	},
	init: function(opts) {
		this.opts = opts = zero.core.Shelf.fill(opts, this.opts);
		opts.conceals && this.onReady(this.unshoved);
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
// a preset's states (eg a futon's couch and bed - see restate()): the opts of its current
// one (opts.state, else the preset's default), over everything else (see fill())
zero.core.Shelf.state = function(opts) {
	const bs = zero.base.carpentry[opts.variety] || {},
		state = ("state" in opts) ? opts.state : bs.state;
	return (bs.states && bs.states[state]) || {};
};
// wears (opts.wear): modifiers over any look (style, texture, material), also filled in by
// one (templates.one.carpentry) - { tint (multiplies the color), shininess, specular, emissive }
zero.core.Shelf.wears = {};
// material opts (a look's - eg a style's BLACK, or none: white), as worn
zero.core.Shelf.worn = function(material, wear) {
	const w = wear && zero.core.Shelf.wears[wear];
	if (!w) return material;
	const m = Object.assign({}, material);
	if ("tint" in w)
		m.color = new THREE.Color((m.color === undefined) ? 0xffffff : m.color).multiply(new THREE.Color(w.tint)).getHex();
	["shininess", "specular", "emissive"].forEach(k => (k in w) && (m[k] = w[k]));
	return m;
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
		st = zcs.style(opts.variety, opts.style), sz = zcs.state(opts),
		filled = CT.merge(sz, opts, st, bs, zcs.defaults(), under);
	filled.legs = CT.merge(opts.legs || (under && under.legs), st.legs, bs.legs, zcs.legDefaults);
	if (filled.top && typeof filled.top == "object") // (not top: false)
		filled.top = CT.merge(opts.top, st.top, bs.top);
	return filled;
};
// strips (in place) what fill() added - whatever's the same as its style's, preset's, or the
// defaults' - leaving the instance's own (see restyle())
zero.core.Shelf.unfill = function(oz) {
	const zcs = zero.core.Shelf, bs = zero.base.carpentry[oz.variety] || {},
		st = zcs.style(oz.variety, oz.style), dz = zcs.defaults(), sz = zcs.state(oz),
		strip = function(o, layers) {
			for (const k in o)
				if (layers.some(l => l && (k in l) && l[k] === o[k]))
					delete o[k];
		};
	zcs.nested.forEach(function(k) {
		oz[k] && typeof oz[k] == "object" && strip(oz[k],
			[st[k], bs[k], (k == "legs") && zcs.legDefaults]);
	});
	strip(oz, [sz, st, bs, dz]);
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
		st = zero.core.Shelf.style(opts.variety, opts.style), sz = zero.core.Shelf.state(opts),
		get = k => (k in sz) ? sz[k] : (k in opts) ? opts[k] : (k in st) ? st[k] : (k in bs) ? bs[k] : dz[k],
		legs = Object.assign({ length: 40 }, bs.legs, st.legs, opts.legs),
		levels = get("levels"), spacing = get("spacing"),
		sheight = (levels - ((get("sides") == "tall") ? 0 : 1)) * spacing;
	return legs.length + ((get("back") == "tall") ? sheight + spacing : sheight);
};
