zero.base.body = function(opts) {
    opts = CT.merge(opts, zero.base.body.defaults); // must set defaults!
    return {
        name: "body",
        texture: opts.texture,
        stripset: opts.stripset,
        matcat: "Phong",
        meshcat: "SkinnedMesh",
        material: {
            skinning: true
        },
        parts: [{
            name: "head",
            thing: "Head",
            matcat: "Phong",
            meshcat: "SkinnedMesh",
            texture: opts.head_texture,
            stripset: opts.head_stripset,
            material: {
                skinning: true
            },
            parts: [{
                name: "eyeL",
                kind: "eye",
                bone: 5,
                texture: opts.eye_texture,
                stripset: opts.eye_stripset
            }, {
                name: "eyeR",
                kind: "eye",
                bone: 6,
                texture: opts.eye_texture,
                stripset: opts.eye_stripset
            }, {
                name: "teeth",
                kind: "facial",
                bone: 4,
                position: [0, -10, 2],
                texture: opts.teeth_texture,
                stripset: opts.teeth_stripset,
                material: {
                    morphTargets: true
                },
                mti: {
                    1: 1
                }
            }, {
                name: "teeth_top",
                kind: "facial",
                bone: 4,
                position: [0, -10, 2],
                texture: opts.teeth_texture,
                stripset: opts.teeth_stripset
            }, {
                name: "tongue",
                kind: "facial",
                bone: 4,
                position: [0, -10, 2],
                texture: opts.teeth_texture,
                stripset: opts.teeth_stripset,
                material: {
                    morphTargets: true
                },
                mti: {
                    2: 1
                }
            }, CT.merge(opts.hair, {
                kind: "hair",
                bone: 4
            })]
        }]
    };
};

zero.base.body.hair = {
    afro: {
        strand: {
            flex: Math.PI / 32,
            taper: [1.4, 1, 1.4],
            girth: 4,
            length: 4,
            segments: 3
        }
    },
    pony: { custom: "custom.one.pony" }, // (ctone's)
    aragorn: {
        density: 8,
        strand: {
            girth: 2,
            length: 2,
            segments: 4,
            flex: Math.PI / 4,
            taper: [0.8, 1.5, 1.2]
        }
    },
    beehive: {
        position: [0, 10, 0],
        coverage: [0.1, 0.1],
        strand: {
            length: 16,
            segments: 1,
            flex: Math.PI / 16,
            geokind: "sphereGeometry",
            sphereSegs: 8
        }
    },
    braids: {
        strand: {
            length: 3,
            girth: 1.2,
            segments: 6,
            kink: Math.PI / 8
        }
    },
    buzz: {
        noTick: true,
        density: 30,
        strand: {
            length: 2,
            girth: 0.1,
            segments: 1,
            flex: Math.PI / 32
        }
    },
    crewcut: { // (fur, on just the scalp - see zero.core.Hair)
        noTick: true,
        density: 0,
        overgrow: true,
        fur: {
            map: "/maps/one/crewcut.png",
            length: 1.3,
            density: 420,
            color: 0x5a3d25,
            root: 0.55,
            comb: 0.25, // (stands up)
            droop: 0
        }
    },
    warhawk: { // (likewise - a tall strip, down the middle)
        noTick: true,
        density: 0,
        overgrow: true,
        fur: {
            map: "/maps/one/warhawk.png",
            length: 4.5,
            density: 300,
            color: 0x1c1512,
            root: 0.5,
            comb: 0.3,
            droop: 0,
            layers: 36
        }
    },
    longhair: { // (likewise - long and straight, swept back off the face, and three furry locks of it down the back)
        density: 1,
        overgrow: true,
        position: [0, 3.5, -2.6],
        strand: {
            hard: true,
            nograv: true,
            wiggle: 60,
            flex: 0.02,
            segments: 7,
            length: 2.2,
            yoff: 0,
            taper: [0.95, 0.97, 0.92],
            geokind: "sphereGeometry",
            sphereSegs: 10,
            fur: { length: 1.3, density: 3, root: 0.6, part: [0, -100, 0], droop: 0, comb: 1.4, layers: 10 }
        },
        strands: [-1, 0, 1].map(side => ({
            position: [side * 3, 0, side ? 0.7 : 0],
            rotation: [Math.PI + 0.12, 0, side * -0.06] // (hanging, a bit away from the neck)
        })),
        fur: {
            map: "/maps/one/longhair.png",
            length: 3.4,
            density: 260,
            color: 0xe0c98a,
            root: 0.6,
            comb: 2.3, // (lying down)
            part: [0, 21, 10],
            droop: 0.6,
            layers: 44
        }
    },
    slick: { // (likewise - combed straight back, close to the head, with a widow's peak)
        noTick: true,
        density: 0,
        overgrow: true,
        fur: {
            map: "/maps/one/slick.png",
            length: 1.1,
            density: 460,
            color: 0x101014,
            root: 0.7,
            comb: 2.6, // (lying down)
            part: [0, 21, 60], // (far out in front of the face: it all combs back)
            droop: 0.15,
            layers: 24
        }
    },
    mop: { // (likewise - short, thick and curly)
        noTick: true,
        density: 0,
        overgrow: true,
        fur: {
            map: "/maps/one/mop.png",
            length: 2.8,
            density: 120,
            curl: 1.8,
            color: 0x5a3519,
            root: 0.45,
            comb: 0.7,
            part: [0, 25, 3],
            droop: 0.35,
            layers: 28
        }
    },
    eighties: {
        strand: {
            kink: Math.PI / 2,
            taper: [0.7, 0.9, 1]
        }
    },
    fomenko: {
        density: 4,
        strand: {
            girth: 3,
            length: 6,
            segments: 2,
            flex: Math.PI / 4,
            taper: [0.7, 0.9, 1]
        }
    },
    gem: {
        position: [0, 10, 0],
        coverage: [0.1, 0.1],
        strand: {
            length: 16,
            segments: 1,
            flex: Math.PI / 16,
            geokind: "sphereGeometry",
            sphereSegs: 3
        }
    },
    jean: {
        density: 4,
        strand: {
            girth: 3,
            length: 6,
            segments: 3,
            flex: Math.PI / 4,
            taper: [0.7, 0.9, 1]
        }
    },
    mohawk: {
        coverage: [1, 0.2],
        strand: {
            flex: Math.PI / 32
        }
    },
    medusa: {
        density: 4,
        strand: {
            kink: Math.PI,
            girth: 4,
            length: 8,
            segments: 10,
            flex: Math.PI / 16,
            drag: 0.9,
            damp: 1.1,
            veldamp: 1000
        }
    },
    opera: {
        coverage: [0.3, 0.3],
        strand: {
            length: 12,
            segments: 3,
            flex: Math.PI / 16,
            geokind: "sphereGeometry"
        }
    },
    tonsure: {
        noTick: true,
        density: 0,
        repart: true,
        parts: [{
            torusGeometry: true,
            scale: [5.75, 5.75, 5.75],
            rotation: [1, 0, 0],
            position: [0, 0, -2.5]
        }]
    },
    quacto: {
        coverage: [0.2, 0.2],
        strand: {
            flex: Math.PI / 16,
            geokind: "sphereGeometry"
        }
    }
};

// (these grow as fur, on patches of the face: see zero.core.Hair)
zero.base.body.shaven = (map, fur) => ({
    noTick: true,
    density: 0,
    overgrow: true,
    fur: Object.assign({
        map: "/maps/one/" + map + ".png",
        length: 0.9,
        density: 420,
        color: 0x5a3d25,
        root: 0.5,
        comb: 0.8,
        droop: 0.8
    }, fur)
});

zero.base.body.beard = {
    scruff: zero.base.body.shaven("beard", { length: 0.25, sparse: true, comb: 0.5 }), // (a few days' worth)
    mustache: zero.base.body.shaven("mustache"),
    handlebar: Object.assign(zero.base.body.shaven("mustache"), { // (with waxed tips, curling up)
        noTick: false,
        density: 1,
        position: [0, 1.15, 10.1],
        strand: {
            hard: true,
            nograv: true,
            wiggle: 60,
            flex: 0.01,
            segments: 11,
            length: 0.36,
            yoff: 0,
            taper: [0.92, 0.92, 0.92],
            geokind: "sphereGeometry",
            sphereSegs: 10
        },
        strands: [-1, 1].map(side => ({
            position: [side * 1.9, 0, 0],
            rotation: [0, 0, -side * (Math.PI / 2 + 0.45)], // (out, and a bit down - then up and around)
            curl: [0, side * 0.36]
        }))
    }),
    // a vampire's: two slim fangs, down from the upper canines, just over the lower lip
    fangs: {
        position: [0, 0.55, 10.6], // (from the head bone: about (0, 12.75, 8.2) on the head mesh)
        strand: {
            hard: true,
            nograv: true,
            flex: 0,
            segments: 1,
            length: 0.1,
            yoff: 0,
            geokind: "sphereGeometry",
            sphereSegs: 8,
            material: { color: 0xf4efe2, shininess: 90 },
            tip: {
                coneGeometry: 0.17,
                geomult: 5.5,
                geoRadialSegs: 10,
                position: [0, 0.45, 0]
            }
        },
        strands: [-1, 1].map(side => ({
            position: [side * 1.05, 0, 0],
            rotation: [Math.PI - 0.12, 0, 0] // (down, a bit forward)
        }))
    },
    // a nosferatu's: two long front teeth, like a rat's - right in the middle, down over the lower lip
    ratfangs: {
        position: [0, 1.3, 10.75],
        strand: {
            hard: true,
            nograv: true,
            flex: 0,
            segments: 1,
            length: 0.1,
            yoff: 0,
            geokind: "sphereGeometry",
            sphereSegs: 8,
            material: { color: 0xe6dcc0, shininess: 70 },
            tip: {
                boxGeometry: [0.5, 1.6, 0.22],
                position: [0, 0.75, 0]
            }
        },
        strands: [-1, 1].map(side => ({
            position: [side * 0.3, 0, 0],
            rotation: [Math.PI - 0.1, 0, side * -0.05] // (down, a bit forward and apart)
        }))
    },
    tusks: { // (an orc's, or a boar's: up from the corners of the mouth - set for the orc head morph's jaw)
        position: [0, -0.5, 10.8],
        strand: {
            hard: true,
            nograv: true,
            flex: 0,
            segments: 1,
            length: 0.42,
            yoff: 0,
            geokind: "sphereGeometry",
            sphereSegs: 12,
            material: { color: 0xe8dcb8, shininess: 70 },
            tip: { // (the tusk itself - on a rounded root)
                coneGeometry: 0.42,
                geomult: 7.5,
                geoRadialSegs: 14,
                position: [0, 1.6, 0]
            }
        },
        strands: [-1, 1].map(side => ({
            position: [side * 1.75, 0, 0],
            rotation: [0.15, 0, -side * 0.2] // (out a bit, and forward)
        }))
    },
    goatee: zero.base.body.shaven("goatee"),
    muttonchops: zero.base.body.shaven("muttonchops", { length: 1.3 }),
    fullbeard: zero.base.body.shaven("beard", { length: 1.3 }),
    longbeard: zero.base.body.shaven("beard", { length: 4, density: 260, comb: 1, droop: 0.9, layers: 32 }),
    dwarven: Object.assign(zero.base.body.shaven("beard", { length: 5, density: 240, comb: 1, droop: 0.9, layers: 36 }), {
        noTick: false, // (a great bush of it, with a pair of braids, bound in brass)
        density: 1,
        position: [0, -3.4, 10],
        strand: {
            wiggle: 60,
            flex: 0.03,
            nograv: true,
            segments: 6,
            length: 1.05,
            yoff: 0,
            taper: [0.93, 0.96, 0.93],
            geokind: "sphereGeometry",
            sphereSegs: 10,
            tip: {
                torusGeometry: [1.15, 0.4, 8, 16],
                position: [0, 0.6, 0],
                rotation: [Math.PI / 2, 0, 0],
                material: { color: 0xc9a23a, shininess: 120 }
            }
        },
        strands: [-1, 1].map(side => ({
            position: [side * 2.1, 0, 0],
            rotation: [Math.PI - 0.25, 0, side * 0.12] // (hanging, out over the chest)
        }))
    }),
    santa: {
        strand: {
            taper: [1.1, 0.9, 1.1]
        }
    },
    origen: {
        strand: {
            segments: 3,
            taper: [0.7, 0.7, 0.7]
        }
    },
    don: {
        density: 0.2,
        range: Math.PI / 16,
        strand: {
            girth: 7,
            segments: 3,
            taper: [0.7, 0.7, 0.7],
            geokind: "sphereGeometry"
        }
    },
    stubble: {
        noTick: true,
        density: 20,
        strand: {
            hard: true,
            length: 0.5,
            girth: 0.05,
            segments: 1,
            flex: Math.PI / 32
        }
    },
    // a cat's (or a mouse's...): four long, thin ones a side, fanned out from beside the nose (on the
    // cat head morph's whisker pads) - forward at first, then sweeping back and drooping (curl), with
    // a faint, constant twitch (wiggle - within flex)
    whiskers: {
        position: [0, 1.6, 10.4], // (from the head bone: about (0, 13.8, 8) on the head mesh)
        strand: {
            hard: true,
            nograv: true,
            wiggle: 60,
            flex: 0.015,
            segments: 5,
            girth: 0.16,
            taper: [0.8, 1, 0.8],
            material: { color: 0xf4f0e6, shininess: 60 }
        },
        // (per side, top to bottom: [out, up] from the middle, its rise (radians over level), a segment's length)
        strands: [-1, 1].reduce((all, side) => all.concat([
            [1.5, 0.5, 0.3, 1.45], [1.7, 0.15, 0.1, 1.75], [1.7, -0.2, -0.1, 1.75], [1.5, -0.5, -0.3, 1.45]
        ].map(w => ({
            position: [side * w[0], w[1], 0],
            rotation: [0, -side * 0.7, side * (w[2] - Math.PI / 2)], // (+y turned out to the side, then forward)
            length: w[3],
            yoff: w[3] / 2, // (a segment's about its middle: so it starts right at its root)
            curl: [-0.16, -side * 0.05]
        }))), [])
    }
};

zero.base.body.tail = {
    horse: {
        strand: {
            girth: 0.2,
            taper: [1, 1, 1]
        }
    },
    lizard: {
        density: 0.1,
        range: Math.PI / 16,
        strand: {
            girth: 6,
            hard: true,
            wiggle: 60,
            nograv: true,
            flex: Math.PI / 16
        }
    },
    cat: {
        density: 0.1,
        range: Math.PI / 16,
        strand: {
            girth: 6,
            hard: true,
            wiggle: 60,
            nograv: true,
            flex: Math.PI / 8,
            taper: [0.9, 0.9, 0.9],
            geokind: "sphereGeometry"
        }
    },
    dog: {
        density: 0.1,
        range: Math.PI / 16,
        strand: {
            girth: 6,
            length: 10,
            hard: true,
            wiggle: 60,
            nograv: true,
            flex: Math.PI / 8
        }
    },
    sheep: {
        density: 0.1,
        range: Math.PI / 16,
        strand: {
            girth: 6,
            segments: 3,
            hard: false,
            wiggle: 60,
            nograv: false,
            flex: Math.PI / 8
        }
    },
    devil: { // long and thin, sweeping down and back up, with a spade at the end
        density: 0.1,
        range: Math.PI / 16,
        offx: -2.2,
        strand: {
            geokind: "sphereGeometry",
            sphereSegs: 10,
            length: 0.95,
            yoff: 0.5,
            segments: 32,
            taper: [0.985, 0.985, 0.985],
            hard: true,
            wiggle: 60,
            nograv: true,
            curl: [0.075, 0],
            flex: 0.04,
            tip: {
                coneGeometry: 3.2,
                geomult: 1.9,
                geoRadialSegs: 12,
                position: [0, 3, 0],
                scale: [1, 1, 0.3]
            }
        }
    },
    pig: {
        density: 0.1,
        range: Math.PI / 16,
        strand: {
            girth: 2,
            segments: 10,
            length: 2,
            hard: true,
            wiggle: 60,
            curl: [1, 0],
            nograv: true,
            flex: Math.PI / 8
        }
    },
    bunny: {
        density: 0.1,
        range: Math.PI / 16,
        strand: {
            segments: 1,
            length: 2,
            hard: true,
            wiggle: 60,
            nograv: true,
            flex: Math.PI / 8
        }
    },
    chicken: {
        range: Math.PI / 16,
        coverage: [0.1, 1],
        strand: {
            segments: 2,
            length: 10,
            hard: true,
            nograv: true,
            curl: [1, 0],
            flex: Math.PI / 8
        }
    }
};

// (see zero.core.Wings - and its styles)
zero.base.body.wings = {
    bat: { style: "bat" },
    bird: { style: "bird" },
    bug: { style: "bug", spread: 0.6 }
};
