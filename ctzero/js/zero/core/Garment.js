zero.core.Garment = CT.Class({
	CLASSNAME: "zero.core.Garment",
	preassemble: function() {
		if (this.opts.mirror)
			this.mirror();
		const oz = this.opts, pz = oz.parts, otz = oz.onlyTex, ammo = zero.core.ammo,
			rz = oz.rigids;
		let i, p;
		this.cloths = [];
		for (i = 0; i < pz.length; i++) {
			p = pz[i];
			p.garment = this;
			if (typeof p.bone == "string") // bone by name, eg "left_leg_hip" (see bones[].name)
				this.boneByName(p);
			if (oz.texture && (!otz || otz.includes(p.name)))
				p.texture = oz.texture;
			if (rz.includes(p.name))
				p.onbuild = ammo.kbody;
			if (p.thing == "Cloth") {
				p.adder = oz.clothAdder;
				if ("gravity" in oz && !("gravity" in p)) // garment-wide gravity multiplier
					p.gravity = oz.gravity;
				this.cloths.push(p.name);
			}
		}
		this.addColliders();
	},
	// opts.mirror: it's made for the left (eg a foot, its big toe on the inside) - on a right bone, flipped
	mirror: function() {
		const oz = this.opts, b = (oz.bones || [])[oz.bone], flip = p => {
			const f = Object.assign({}, p); // (the template's own parts are left alone)
			if (p.position)
				f.position = [-p.position[0], p.position[1], p.position[2]];
			if (p.rotation)
				f.rotation = [p.rotation[0], -p.rotation[1], -p.rotation[2]];
			if (p.parts)
				f.parts = p.parts.map(flip);
			return f;
		};
		if (b && b.name.startsWith("right_"))
			oz.parts = oz.parts.map(flip);
	},
	// colliders: ["thighs", ...] - presets from zero.base.clothes.colliders, shared with (and
	// ref-counted by) the wearer (see Body.collide()), so they're never doubled up - eg with
	// the wearer's defaults (zero.base.clothes.defaultColliders), or with another garment's.
	// cloth needs the body to collide with, so a garment with any ammoizes its wearer
	addColliders: function() {
		const oz = this.opts, wearer = this.wearer;
		if (!(this.cloths.length || oz.colliders)) return;
		if (!wearer)
			return this.log("addColliders(): no wearer - skipping body colliders");
		wearer.ammoize();
		oz.colliders && oz.colliders.forEach(c => wearer.collide(c, this));
	},
	// a part with a (numeric) bone is attached to that bone instead of to the garment - so a
	// garment's rigids can follow other joints, eg a part on a leg bone ("left_leg_hip")
	boneByName: function(p) {
		const bz = this.opts.bones || [], bi = bz.findIndex(b => b.name == p.bone);
		if (bi == -1) {
			this.log("boneByName(): no", p.bone, "bone - attaching", p.name, "to the garment");
			delete p.bone;
		} else
			p.bone = bi;
	},
	onremove: function() {
		const oz = this.opts, wearer = this.wearer;
		let r, t;
		for (r of oz.rigids) {
			t = this[r] && this[r].thring;
			t && t.userData.physicsBody && zero.core.ammo.unKinematic(t);
		}
		wearer && oz.colliders && oz.colliders.forEach(c => wearer.uncollide(c, this));
	},
	setTexture: function(tx) {
		const uobj = { texture: tx }, oz = this.opts;
		this.update(uobj);
		if (oz.onlyTex)
			oz.onlyTex.forEach(p => this[p].update(uobj));
		else
			this.parts.forEach(p => p.update(uobj));
	},
	init: function(opts) {
		this.wearer = this.opts.wearer || opts.wearer; // the Body (see Body.equipper()) - kept out of opts (circular)
		delete this.opts.wearer;
		delete opts.wearer;
		const bodpart = this.opts.bodpart = this.opts.kind.split("_").pop();
		this.opts = opts = CT.merge(zero.base.clothes[bodpart][this.opts.name], opts, {
			rigids: [],
			castShadow: bodpart == "head"
		}, this.opts);
	}
}, zero.core.Thing);