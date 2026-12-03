zero.core.Garment = CT.Class({
	CLASSNAME: "zero.core.Garment",
	preassemble: function() {
		const oz = this.opts, pz = oz.parts, otz = oz.onlyTex, ammo = zero.core.ammo;
		this.addColliders();
		const rz = oz.rigids;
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
	},
	// colliders: ["pelvis", "thighs", ...] - presets from zero.base.clothes.colliders, added as
	// invisible rigids named collider_NAME (eg collider_lthigh)
	addColliders: function() {
		const oz = this.opts, cz = zero.base.clothes.colliders, names = [];
		if (!oz.colliders) return;
		for (let c of oz.colliders) {
			if (!cz[c]) {
				this.log("addColliders(): unknown collider", c);
				continue;
			}
			for (let p of cz[c]) {
				names.push("collider_" + p.name);
				oz.parts.push(CT.merge({
					name: "collider_" + p.name,
					material: {
						transparent: true,
						opacity: 0
					}
				}, JSON.parse(JSON.stringify(p)))); // copy - Thing may mutate position etc
			}
		}
		oz.rigids = oz.rigids.concat(names); // concat - rigids[] may be the template's
	},
	// a part with a (numeric) bone is attached to that bone instead of to the garment - so a
	// garment's rigids can follow other joints, eg a skirt's thigh colliders
	boneByName: function(p) {
		const bz = this.opts.bones || [], bi = bz.findIndex(b => b.name == p.bone);
		if (bi == -1) {
			this.log("boneByName(): no", p.bone, "bone - attaching", p.name, "to the garment");
			delete p.bone;
		} else
			p.bone = bi;
	},
	onremove: function() {
		for (let r of this.opts.rigids)
			zero.core.ammo.unKinematic(this[r].thring);
	},
	setTexture: function(tx) {
		const uobj = { texture: tx }, oz = this.opts;
		this.update(uobj);
		if (oz.onlyTex)
			oz.onlyTex.forEach(p => this[p].update(uobj));
		else
			this.parts.forEach(p => p.update(uobj));
	},
	fixBounds: function(p) {
		if (!this.isReady())
			return this.log("skipping fixBounds() - not ready");
		for (let cloth of this.cloths)
			zero.core.util.update(p, this[cloth].thring.geometry.boundingSphere.center);
	},
	init: function(opts) {
		const bodpart = this.opts.bodpart = this.opts.kind.split("_").pop();
		this.opts = opts = CT.merge(zero.base.clothes[bodpart][this.opts.name], opts, {
			rigids: [],
			castShadow: bodpart == "head"
		}, this.opts);
	}
}, zero.core.Thing);