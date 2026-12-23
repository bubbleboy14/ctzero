zero.core.Thruster = CT.Class({
	CLASSNAME: "zero.core.Thruster",
	ons: {},
	flags: { left: {}, right: {} },
	thrusters: {
		spine: {
			kick: {lumbar: {x: -0.2}, ribs: {x: -0.5}, neck: {x: 2}},
			thrust: {lumbar: {x: 0.2}, ribs: {x: 0.5}, neck: {x: -2}},
			// (an item's thrust - see thrust()) a mop's push: bent over it - the same lean as the
			// thrust's (its arm pose counts on it: see arms.mop), but looking down at the floor
			mop: {lumbar: {x: 0.3}, ribs: {x: 0.4}, neck: {x: 0.3}},
			hammer: {lumbar: {x: 0.3}, ribs: {x: 0.4}, neck: {x: 0.3}}, // (the same lean - see arms.hammer)
			unthrust: {lumbar: {x: 0}, ribs: {x: 0}, neck: {x: 0}}
		},
		arms: {
			thrust: {
				left: {
					clavicle: {y: -0.5},
					shoulder: {x: -2, y: -0.5}
				},
				right: {
					clavicle: {y: 0.5},
					shoulder: {x: -2, y: 0.5}
				},
				both: {
					wrist: {x: 1},
					elbow: {x: 0}
				}
			},
			// a push along the floor (eg a mop's - an item's thrust: see thrust()): the hand out and
			// down to the waist, leaning in (the spine's thrust), the head pushed ~20 further out
			mop: {clavicle: {y: 0}, shoulder: {x: -0.6, y: 0}, elbow: {x: -0.3}, wrist: {x: 0.2}},
			// a low swing (eg a hammer's, at boards over a hole low in a wall): leaning in, the arm
			// out and down - the head ~50 up off the floor, ~50 out (see harness/pose/held.js)
			hammer: {clavicle: {y: 0}, shoulder: {x: -1.1, y: 0}, elbow: {x: -0.3}, wrist: {x: 0.5}},
			unthrust: {clavicle: {y: 0}, shoulder: {x: 0, y: 0, z: 0}, elbow: {x: 0}, wrist: {x: 0}},
			down: {shoulder: {x: 0}, elbow: {x: 0}, wrist: {x: 0.5}},
			up: {shoulder: {x: -Math.PI}, elbow: {x: 0}, wrist: {x: 0}},
			back: {shoulder: {x: -Math.PI}, elbow: {x: -Math.PI}, wrist: {x: 0}},
			hip: {
				left: {
					shoulder: {x: 1, y: -0.5, z: -0.5}
				},
				right: {
					shoulder: {x: 1, y: 0.5, z: 0.5}
				},
				both: {
					elbow: {x: -Math.PI},
					wrist: {x: 0}
				}
			},
			facepalm: {
				left: {
					clavicle: {y: -0.5},
					shoulder: {x: -Math.PI / 2, y: -0.5}
				},
				right: {
					clavicle: {y: 0.5},
					shoulder: {x: -Math.PI / 2, y: 0.5}
				},
				both: {
					elbow: {x: -Math.PI}
				}
			},
			unfacepalm: {
				elbow: {x: 0},
				clavicle: {y: 0},
				shoulder: {x: 0, y: 0}
			},
			drink: {
				left: {
					clavicle: {y: -0.5},
					shoulder: {x: -Math.PI / 4, y: -0.5}
				},
				right: {
					clavicle: {y: 0.5},
					shoulder: {x: -Math.PI / 4, y: 0.5}
				},
				both: {
					elbow: {x: -Math.PI, y: 1}
				}
			},
			// holding something up in front, to be seen (eg a reaper's hourglass - a held item's carry: see Body.carry()):
			// the upper arm a little forward, the forearm out level
			present: {
				left: {
					clavicle: {y: -0.2},
					shoulder: {x: -0.45, y: -0.25}
				},
				right: {
					clavicle: {y: 0.2},
					shoulder: {x: -0.45, y: 0.25}
				},
				both: {
					elbow: {x: -1.5},
					wrist: {x: 0}
				}
			},
			undrink: {
				clavicle: {y: 0},
				elbow: {x: 0, y: 0},
				shoulder: {x: 0, y: 0}
			}
		},
		legs: {
			kick: {hip: {x: -2}},
			unkick: {hip: {x: 0}}
		}
	},
	set: function(move, partname, side, altmove) {
		partname = partname || "spine";
		var thrust = this.thrusters[partname][move], flags, unun;
		part = this[partname] || this.torso[partname][side];
		part.setSprings(thrust.both ? CT.merge(thrust.both, thrust[side]) : thrust);
		if (partname == "spine") return;
		flags = this.flags[side];
		if (move.startsWith("un")) {
			part.unpause();
			if (move == "unthrust")
				flags.thrusting = flags.swinging = false;
			move = altmove || move;
			this.sfx(this.ons[move] && this.ons[move](side) || "whoosh");
		} else {
			part.pause();
			this.ons[move] && this.ons[move](side);
			flags[(move == "up") ? "swinging" : "thrusting"] = true;
		}
	},
	facepalm: function(side) {
		this.set("facepalm", "arms", side);
	},
	unfacepalm: function(side) {
		this.set("unfacepalm", "arms", side);
	},
	drink: function(side) {
		this.set("drink", "arms", side);
	},
	undrink: function(side) {
		this.set("undrink", "arms", side);
	},
	swing: function(side) {
		if (!this.body.holding(side, "smasher"))
			return this.thrust(side);
		this[this.flags[side].swinging ? "downthrust" : "upthrust"](side);
	},
	// (the held item's own thrust, if it has one - eg a mop's: see zero.base.items - arms and/or spine)
	thrust: function(side) {
		var held = this.body.holding(side), move = held && held.opts.thrust, tz = this.thrusters;
		this.set(tz.arms[move] ? move : "thrust", "arms", side);
		this.set(tz.spine[move] ? move : "thrust");
	},
	downthrust: function(side) {
		if (this.flags[side].thrusting) return;
		this.set("down", "arms", side);
		this.set("thrust");
		setTimeout(() => this.unthrust(side), 400);
	},
	upthrust: function(side) {
		this.set("up", "arms", side);
		this.set("kick");
	},
	unthrust: function(side) {
		this.set("unthrust", "arms", side);
		this.set("unthrust");
	},
	back: function(side) {
		this.set("back", "arms", side);
	},
	unback: function(side) {
		this.set("unthrust", "arms", side, "unback");
	},
	hip: function(side) {
		this.set("hip", "arms", side);
	},
	unhip: function(side) {
		this.set("unthrust", "arms", side, "unhip");
	},
	kick: function(side, unkickafter) {
		this.set("kick", "legs", side);
		this.set("kick");
		unkickafter && setTimeout(() => this.unkick(side), unkickafter);
	},
	unkick: function(side) {
		this.set("unkick", "legs", side);
		this.set("unthrust");
	},
	touch: function(side) {
		var per = this.body.person, held = per.held(side), zcc = zero.core.current, near, hand, pile;
		// (you) thrusting into a laundry pile stirs it up (see Clutter.disturb())
		if (per == zcc.person && zcc.room && zcc.room.nearKind) {
			hand = this.body.torso.hands[side].position(null, true);
			pile = zcc.room.nearKind("clutter", hand, 60);
			pile && pile.opts.laundry && pile.disturb(hand);
		}
		if (held)
			return held.touch(per.target);
		// empty-handed (and it's you - not in a game, for now): pick up whatever carryable the hand
		// reached (eg a chair - see Room.carryable(), Person.pickUp())
		if (per != zcc.person || zcc.adventure || !zcc.room || !zcc.room.carryable) return;
		near = zcc.room.carryable(this.body.torso.hands[side].position(null, true), 50);
		near && per.pickUp(near, side, true);
	},
	autotouch: function() {
		if (this.ons.unthrust)
			return this.log("autotouch(): unthrust already set");
		this.log("autotouch(): registering basic touch callback");
		this.on("unthrust", this.touch);
	},
	drinking: function(side) {
		var held = this.body.person.held(side);
		if (!held) return;
		if (held.name == "horn")
			zero.core.audio.ux("airhorn");
		else
			this.sfx("glug");
	},
	autodrink: function() {
		this.log("autodrink(): registering basic drink callback");
		this.on("drink", this.drinking);
	},
	on: function(move, cb) {
		this.ons[move] = cb; // just one
	},
	init: function(opts) {
		this.opts = opts = CT.merge(opts, {
			// body required; anything else?
			autotouch: true,
			autodrink: true
		});
		this.body = opts.body;
		this.torso = this.body.torso;
		this.spine = this.body.spine;
		this.sfx = this.body.person.sfx;
		opts.autotouch && this.autotouch();
		opts.autodrink && this.autodrink();
	}
});