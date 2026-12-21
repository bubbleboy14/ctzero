// a sign (an environment's fixtures.sign{} - see Room.elecPart()): flat, on a wall - front faces local +z, its position its
// center, on the wall's face (so rotate it to face out: eg [0, PI, 0] on a south wall). no bumping, no shadows. its face:
// - texture: an image (eg "/maps/one/notice.png" - transparent bits stay see-through: torn corners and the like), or
// - text: drawn for it (see draw()) - { lines: [a string, or { text, size (a fraction of the sign's width - 0.08), bold,
//   color }], header: { text, bg, color } (a band across the top), bg, color, font, border (true: a rule round the
//   edge), align ("center") } - long lines wrap
// its style: "paper" (default - just the sheet: tape: true sticks a strip of tape on each top corner), "plate" (an enameled
// metal plate, a little proud of the wall, a screw in each corner), or "board" (a painted board in a frame). askew: a tilt
// (radians - eg 0.05: put up in a hurry). or place one in the zone builder (furnishings: "sign" - stuck to a wall, opts.wall
// 0-3, like a poster or a mirror: see vu.build.furn.sign())
zero.core.Sign = CT.Class({
	CLASSNAME: "zero.core.Sign",
	styles: {
		paper: { depth: 0, tape: false },
		plate: { depth: 0.6, back: { color: 0xdedcd4, shininess: 60, specular: 0x444444 }, screws: true },
		board: { depth: 2, back: { color: 0x4a3426, shininess: 10 }, border: 2.5 }
	},
	// its face, from opts.text: a canvas (its width's 512 - its height to the sign's shape), as a data url - the text
	// shrunk to fit, if it runs off the bottom
	draw: function() {
		const c = document.createElement("canvas"), H = Math.round(512 * this.opts.height / this.opts.width);
		let k = 1;
		for (let i = 0; i < 4; i++) {
			const y = this._render(c, k);
			if (y <= H * 0.97) break;
			k *= H * 0.95 / y;
		}
		return c.toDataURL("image/png");
	},
	_render: function(c, k) { // (the text's sizes scaled by k - returns how far down it got)
		const oz = this.opts, t = oz.text, W = 512, H = Math.round(W * oz.height / oz.width),
			x = c.getContext("2d"), font = t.font || "Helvetica, Arial, sans-serif",
			pad = W * 0.07, align = t.align || "center", tx = align == "center" ? W / 2 : pad;
		c.width = W;
		c.height = H;
		x.fillStyle = t.bg || "#f3efe2";
		x.fillRect(0, 0, W, H);
		let y = pad;
		if (t.header) { // (a band across the top)
			const hs = W * (t.header.size || 0.11) * k, hh = hs * 1.7;
			x.fillStyle = t.header.bg || "#a81c16";
			x.fillRect(pad / 2, pad / 2, W - pad, hh);
			x.fillStyle = t.header.color || "#fff8ec";
			x.font = "bold " + hs + "px " + font;
			x.textAlign = "center";
			x.textBaseline = "middle";
			x.fillText(t.header.text, W / 2, pad / 2 + hh / 2);
			y = pad / 2 + hh + pad * 0.7;
		}
		x.textAlign = align == "center" ? "center" : "left";
		x.textBaseline = "top";
		(t.lines || []).forEach(l => {
			if (typeof l == "string")
				l = { text: l };
			let size = W * (l.size || 0.08) * k;
			x.font = (l.bold ? "bold " : "") + size + "px " + font;
			const widest = Math.max(...(l.text || "").split(" ").map(w => x.measureText(w).width));
			if (widest > W - pad * 2) { // (a word too wide to wrap: smaller, to fit)
				size *= (W - pad * 2) / widest;
				x.font = (l.bold ? "bold " : "") + size + "px " + font;
			}
			x.fillStyle = l.color || t.color || "#1c1a17";
			if (!l.text) // (a blank line: a little space)
				return y += size * 0.6;
			const words = l.text.split(" ");
			let line = "";
			words.forEach(w => { // (wrapping to the sign's width)
				const next = line ? line + " " + w : w;
				if (line && x.measureText(next).width > W - pad * 2) {
					x.fillText(line, tx, y);
					y += size * 1.2;
					line = w;
				} else
					line = next;
			});
			x.fillText(line, tx, y);
			y += size * 1.3;
		});
		if (t.border) {
			x.strokeStyle = t.color || "#1c1a17";
			x.lineWidth = W * 0.012;
			x.strokeRect(pad / 3, pad / 3, W - pad * 2 / 3, H - pad * 2 / 3);
		}
		return y;
	},
	look: function() { // (its style's - see styles)
		return this.styles[this.opts.style] || this.styles.paper;
	},
	// its dressing: the plate or board behind its face (and the plate's screws), its tape - parts (see preassemble(),
	// restyle())
	dressing: function() {
		const oz = this.opts, st = this.look(), W = oz.width, H = oz.height, d = st.depth, pz = [];
		if (st.back) { // (a plate or a board, behind the face)
			const b = st.border || 0;
			pz.push({
				name: "back",
				boxGeometry: [W + b * 2, H + b * 2, d],
				position: [0, 0, -d / 2 - 0.05],
				material: st.back
			});
		}
		st.screws && [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach((s, i) => pz.push({
			name: "screw" + i,
			cylinderGeometry: [0.5, 0.5, 0.4, 8],
			rotation: [Math.PI / 2, 0, 0],
			position: [s[0] * (W / 2 - 1.6), s[1] * (H / 2 - 1.6), 0.25],
			material: { color: 0x8a8a86, shininess: 80 }
		}));
		this.taped() && [-1, 1].forEach((s, i) => pz.push({ // (a strip across each top corner)
			name: "tape" + i,
			boxGeometry: [W * 0.22, W * 0.07, 0.1],
			rotation: [0, 0, -s * 0.75],
			position: [s * (W / 2 - W * 0.04), H / 2 - W * 0.04, 0.1],
			material: { color: 0xe8dfc0, transparent: true, opacity: 0.7, depthWrite: false }
		}));
		return pz;
	},
	taped: function() {
		const oz = this.opts;
		return ("tape" in oz) ? !!oz.tape : !!this.look().tape;
	},
	preassemble: function() {
		this.opts.parts = this.opts.parts.concat(this.dressing());
	},
	redress: function() { // (its dressing, swapped for what its opts say now - once the last lot's built: eg changed twice quick)
		const old = this.parts.filter(p => /^(back|screw\d|tape\d)$/.test(p.name));
		clearTimeout(this._redresser);
		if (old.some(p => !p.group))
			return this._redresser = setTimeout(this.redress, 100);
		old.forEach(p => this.detach(p.name));
		this.dressing().forEach(p => this.attach(p));
	},
	// changes (eg the zone builder's - see vu.build.furn.sign()): its text (redrawn), its style, its tape, its tilt
	retext: function(text) {
		this.opts.text = text;
		this.update({ texture: this.draw() });
	},
	restyle: function(style) {
		this.opts.style = style;
		this.redress();
	},
	retape: function(tape) {
		this.opts.tape = tape;
		this.redress();
	},
	reaskew: function(askew) {
		this.group.rotation.z += askew - (this.opts.askew || 0);
		this.opts.askew = askew;
	},
	init: function(opts) {
		this.opts = opts = CT.merge(opts, {
			kind: "sign",
			width: 40,
			height: 52,
			style: "paper",
			askew: 0,
			state: "nobump",
			noshad: true,
			material: { transparent: true, alphaTest: 0.3, side: THREE.DoubleSide, shininess: 5 }
		}, this.opts);
		opts.planeGeometry = [opts.width, opts.height];
		if (opts.text)
			opts.texture = this.draw();
		if (opts.askew) {
			const r = opts.rotation || [0, 0, 0];
			opts.rotation = [r[0], r[1], (r[2] || 0) + opts.askew];
		}
		if (opts.position && !("wall" in opts)) { // (out off the wall, the way it faces: its back - if any - against the
			// wall, its face on that. stuck to a wall (opts.wall - eg placed in the zone builder): that's done for it)
			const ry = (opts.rotation && opts.rotation[1]) || 0, out = this.look().depth + 0.3, p = opts.position;
			opts.position = [p[0] + Math.sin(ry) * out, p[1], p[2] + Math.cos(ry) * out];
		}
	}
}, zero.core.Thing);
