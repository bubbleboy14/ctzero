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

zero.base.body.beard = {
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