zero.core.Cloth = CT.Class({
	CLASSNAME: "zero.core.Cloth",
	onremove: function() {
		const ammo = zero.core.ammo, pins = this.thring.userData.pins || [];
		delete this.opts.garment; // otherwise circular
		ammo.unSoft(this.thring);
		ammo.unKinematic(this.frame);
		// and its pins' frames (see ammo.pin()). (a garment's cloths can share frames - whichever
		// goes first takes them: see ammo.unBody())
		pins.forEach(p => ammo.unKinematic(p.frame));
	},
	modsoft: function(tweaks) {
		const sbcfg = this.softBody.get_m_cfg();
		for (let pname in tweaks)
			sbcfg["set_" + pname](tweaks[pname]);
	},
	resetter: function() {
		const oz = this.opts;
		this.softBody = zero.core.ammo.softBody(this, this.frame, oz.anchorPoints, oz.anchorFriction);
		oz.tweaks && this.modsoft(oz.tweaks);
		oz.postTweaks && setTimeout(() => this.modsoft(oz.postTweaks), 5000);
		// (see init(): hidden till now) - opacity too: with an alpha canvas (camera opts.alpha),
		// an opaque material's 0 still lands in the pixel's alpha, showing what's behind the page
		const mat = this.thring.material;
		mat.transparent = oz.reallyTrans || false;
		mat.opacity = oz.reallyOpacity;
		mat.needsUpdate = true;
	},
	setsoft: function() {
		if (this.removed) return; // taken off before its soft body was due (see onready())
		const oz = this.opts;
		this.frame = oz.frame;
		if (typeof this.frame == "string")
			this.frame = oz.garment[this.frame].thring;
		this.resetter();
	},
	onready: function() {
		zero.core.ammo.onReady(() => setTimeout(this.setsoft, 500)); // meh
	},
	init: function(opts) { // should translate geometry?
		opts.segLen = opts.segLen || 4;
		opts.width = opts.width || 8;
		opts.height = opts.height || 8;
		opts.numSegsZ = opts.width / opts.segLen;
		opts.numSegsY = opts.height / opts.segLen;
		if (opts.repeatSegs)
			opts.repeat = [opts.numSegsZ, opts.numSegsY];
		if (!opts.displacement)
			opts.displacement = { x: 0, y: -opts.height, z: 0 };
		if (!opts.frame)
			opts.frame = opts.scene;
		opts.scene = zero.core.camera.scene;
		opts.reallyTrans = opts.material && opts.material.transparent;
		opts.reallyOpacity = (opts.material && "opacity" in opts.material) ? opts.material.opacity : 1;
		if ((opts.tube || opts.wrap) && opts.flatDim == "y") {
			CT.log("Cloth: tube/wrap needs a vertical (flatDim z or x) patch - ignoring it");
			opts.tube = opts.wrap = false;
		}
		this.opts = opts = CT.merge(opts, {
			flatDim: "z",
			matcat: "Lambert",
			anchorPoints: "ends",
			bufferGeometry: !opts.panels,
			noAlphaTest: true,
			planeGeometry: opts.panels ? null : opts.tube ? // extra column closes the seam (see ammo._.tube/nodeMap)
				[opts.width + opts.segLen, opts.height, opts.numSegsZ + 1, opts.numSegsY]
				: [opts.width, opts.height, opts.numSegsZ, opts.numSegsY],
			material: {
				transparent: true,
				opacity: 0,
				side: THREE.DoubleSide
			}
		}, this.opts);
		if (opts.panels) // sewn from panels: its own mesh (see ammo.panelMesh())
			opts.geometry = zero.core.ammo.panelGeometry(opts);
	}
}, zero.core.Thing);