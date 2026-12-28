// =========================================================
// 1-FAYL: cars.js — Barcha 5 ta 3D mashina modellari va katalogi
// Ushbu faylni index.html bilan bitta papkaga saqlang.
// =========================================================

const CAR_CATALOG = [
    { id: 'mini',   name: 'Mini Car',      price: 0,    unlocked: true,  maxSpd: 1.55, accel: 0.0055, w: 1.55, l: 3.15, hoodY: 1.02, hoodZ: 0.92, cabY: 1.16, cabZ: 0.02 },
    { id: 'sedan',  name: 'Biznes Sedan',  price: 500,  unlocked: false, maxSpd: 1.75, accel: 0.0068, w: 1.78, l: 4.55, hoodY: 1.06, hoodZ: 1.25, cabY: 1.20, cabZ: 0.12 },
    { id: 'pickup', name: 'Pikap (4x4)',   price: 1200, unlocked: false, maxSpd: 1.65, accel: 0.0060, w: 1.88, l: 4.85, hoodY: 1.36, hoodZ: 1.42, cabY: 1.54, cabZ: 0.42 },
    { id: 'truck',  name: 'Yuk mashinasi', price: 2500, unlocked: false, maxSpd: 1.48, accel: 0.0042, w: 2.02, l: 5.35, hoodY: 1.65, hoodZ: 2.38, cabY: 2.18, cabZ: 1.75 },
    { id: 'sport',  name: 'Supercar GT',   price: 5000, unlocked: false, maxSpd: 2.15, accel: 0.0085, w: 1.84, l: 4.38, hoodY: 0.92, hoodZ: 1.18, cabY: 1.02, cabZ: 0.15 }
];

function createSculptedMesh(sections, material) {
    const ringPts = 28;
    const positions = [];
    const indices = [];

    sections.forEach(sec => {
        const yBot = sec.yBot;
        const yTop = sec.yTop;
        const ySh = sec.yShoulder !== undefined ? sec.yShoulder : yBot + (yTop - yBot) * 0.58;
        const wBot = sec.wBot * 0.5;
        const wMid = sec.wMid * 0.5;
        const wTop = sec.wTop * 0.5;

        const ctrl = [
            new THREE.Vector2(0, yTop),
            new THREE.Vector2(wTop * 0.65, yTop),
            new THREE.Vector2(wTop, yTop - (yTop - ySh) * 0.15),
            new THREE.Vector2(wMid, ySh),
            new THREE.Vector2(wMid * 1.02, yBot + (ySh - yBot) * 0.45),
            new THREE.Vector2(wBot, yBot + 0.04),
            new THREE.Vector2(wBot * 0.7, yBot),
            new THREE.Vector2(0, yBot),
            new THREE.Vector2(-wBot * 0.7, yBot),
            new THREE.Vector2(-wBot, yBot + 0.04),
            new THREE.Vector2(-wMid * 1.02, yBot + (ySh - yBot) * 0.45),
            new THREE.Vector2(-wMid, ySh),
            new THREE.Vector2(-wTop, yTop - (yTop - ySh) * 0.15),
            new THREE.Vector2(-wTop * 0.65, yTop)
        ];

        const curve = new THREE.SplineCurve(ctrl);
        const pts = curve.getSpacedPoints(ringPts);

        for (let i = 0; i < ringPts; i++) {
            positions.push(pts[i].x, pts[i].y, sec.z);
        }
    });

    for (let s = 0; s < sections.length - 1; s++) {
        const rowA = s * ringPts;
        const rowB = (s + 1) * ringPts;
        for (let i = 0; i < ringPts; i++) {
            const nextI = (i + 1) % ringPts;
            const a = rowA + i;
            const b = rowA + nextI;
            const c = rowB + nextI;
            const d = rowB + i;

            indices.push(a, d, b);
            indices.push(b, d, c);
        }
    }

    const firstCenterIdx = positions.length / 3;
    const s0 = sections[0];
    positions.push(0, (s0.yBot + s0.yTop) * 0.5, s0.z);
    for (let i = 0; i < ringPts; i++) {
        const nextI = (i + 1) % ringPts;
        indices.push(firstCenterIdx, i, nextI);
    }

    const lastCenterIdx = positions.length / 3;
    const sLast = sections[sections.length - 1];
    const lastRow = (sections.length - 1) * ringPts;
    positions.push(0, (sLast.yBot + sLast.yTop) * 0.5, sLast.z);
    for (let i = 0; i < ringPts; i++) {
        const nextI = (i + 1) % ringPts;
        indices.push(lastCenterIdx, lastRow + nextI, lastRow + i);
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();

    const mesh = new THREE.Mesh(geo, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
}

function addUnderbodyChassis(group, width, length, yHeight, frontZ, rearZ) {
    const underMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.85, metalness: 0.3 });
    const metalMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.4, metalness: 0.8 });

    const floorPan = new THREE.Mesh(new THREE.BoxGeometry(width, 0.08, length), underMat);
    floorPan.position.set(0, yHeight, (frontZ + rearZ) * 0.5);
    group.add(floorPan);

    [frontZ, rearZ].forEach(zPos => {
        const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, width + 0.16, 10).rotateZ(Math.PI / 2), metalMat);
        axle.position.set(0, yHeight + 0.02, zPos);
        group.add(axle);
    });
}

function createDetailedWheel(radius, width, caliperColor = 0xdc2626) {
    const pivotGroup = new THREE.Group();
    const spinGroup = new THREE.Group();

    const tireGeo = new THREE.CylinderGeometry(radius, radius, width, 32);
    tireGeo.rotateZ(Math.PI / 2);
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x141417, roughness: 0.85 });
    const tire = new THREE.Mesh(tireGeo, tireMat);
    tire.castShadow = true;
    spinGroup.add(tire);

    [-width * 0.46, width * 0.46].forEach(xOff => {
        const wallGeo = new THREE.TorusGeometry(radius * 0.82, radius * 0.17, 10, 28);
        wallGeo.rotateY(Math.PI / 2);
        const wall = new THREE.Mesh(wallGeo, tireMat);
        wall.position.x = xOff;
        spinGroup.add(wall);
    });

    const rotorGeo = new THREE.CylinderGeometry(radius * 0.54, radius * 0.54, width * 0.3, 20);
    rotorGeo.rotateZ(Math.PI / 2);
    const rotorMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.9, roughness: 0.3 });
    spinGroup.add(new THREE.Mesh(rotorGeo, rotorMat));

    const caliperGeo = new THREE.BoxGeometry(width * 0.55, radius * 0.34, radius * 0.24);
    const caliperMat = new THREE.MeshStandardMaterial({ color: caliperColor, metalness: 0.5, roughness: 0.3 });
    const caliper = new THREE.Mesh(caliperGeo, caliperMat);
    caliper.position.set(0, radius * 0.32, radius * 0.32);
    pivotGroup.add(caliper);

    const rimOuterGeo = new THREE.TorusGeometry(radius * 0.64, 0.022, 10, 28);
    rimOuterGeo.rotateY(Math.PI / 2);
    const rimMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, metalness: 0.92, roughness: 0.14 });
    [-width * 0.45, width * 0.45].forEach(xOff => {
        const ring = new THREE.Mesh(rimOuterGeo, rimMat);
        ring.position.x = xOff;
        spinGroup.add(ring);
    });

    for (let i = 0; i < 5; i++) {
        const angle = (i * Math.PI * 2) / 5;
        [-0.08, 0.08].forEach(spread => {
            const spokeGeo = new THREE.BoxGeometry(width * 0.85, radius * 0.6, 0.02);
            const spoke = new THREE.Mesh(spokeGeo, rimMat);
            spoke.position.set(0, Math.cos(angle + spread) * radius * 0.32, Math.sin(angle + spread) * radius * 0.32);
            spoke.rotation.x = -(angle + spread);
            spinGroup.add(spoke);
        });
    }

    const hubGeo = new THREE.CylinderGeometry(radius * 0.17, radius * 0.17, width * 0.92, 14);
    hubGeo.rotateZ(Math.PI / 2);
    const hubMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.9, roughness: 0.2 });
    spinGroup.add(new THREE.Mesh(hubGeo, hubMat));

    pivotGroup.add(spinGroup);
    pivotGroup.userData.spinGroup = spinGroup;
    return pivotGroup;
}

function addInterior(group, zOffset = 0, yBase = 0.45, scale = 1.0) {
    const seatMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 });
    const dashMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.6 });

    const dash = new THREE.Mesh(new THREE.BoxGeometry(1.32 * scale, 0.28 * scale, 0.38 * scale), dashMat);
    dash.position.set(0, yBase + 0.32 * scale, zOffset + 0.58 * scale);
    group.add(dash);

    const steeringWheel = new THREE.Mesh(new THREE.TorusGeometry(0.16 * scale, 0.022 * scale, 10, 20), seatMat);
    steeringWheel.position.set(-0.34 * scale, yBase + 0.44 * scale, zOffset + 0.36 * scale);
    steeringWheel.rotation.x = -0.45;
    group.add(steeringWheel);

    [-0.35 * scale, 0.35 * scale].forEach(x => {
        const base = new THREE.Mesh(new THREE.BoxGeometry(0.42 * scale, 0.12 * scale, 0.44 * scale), seatMat);
        base.position.set(x, yBase + 0.08 * scale, zOffset - 0.05 * scale);
        group.add(base);

        const back = new THREE.Mesh(new THREE.BoxGeometry(0.4 * scale, 0.56 * scale, 0.12 * scale), seatMat);
        back.position.set(x, yBase + 0.34 * scale, zOffset - 0.24 * scale);
        back.rotation.x = -0.18;
        group.add(back);
    });
}

function attachCleanWheels(targetGroup, wheelConfigs, wheelList, frontList = null) {
    wheelConfigs.forEach((cfg, idx) => {
        const wheelObj = createDetailedWheel(cfg.radius, cfg.width);
        wheelObj.position.set(...cfg.pos);
        targetGroup.add(wheelObj);
        wheelList.push(wheelObj);
        if (frontList && idx < 2) frontList.push(wheelObj);
    });
}

function createCarModel(type, colorHex, isPlayer = true) {
    const carGroup = new THREE.Group();
    const wList = [];
    const fList = isPlayer ? [] : null;
    const headLights = [];
    const tailLights = [];

    const paintMat = new THREE.MeshPhysicalMaterial({
        color: colorHex,
        metalness: 0.55,
        roughness: 0.18,
        clearcoat: 1.0,
        clearcoatRoughness: 0.05,
        reflectivity: 1.0
    });

    const glassMat = new THREE.MeshPhysicalMaterial({
        color: 0x090d16,
        metalness: 0.15,
        roughness: 0.04,
        transmission: 0.45,
        transparent: true,
        opacity: 0.72,
        reflectivity: 1.0
    });

    const carbonMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.45, metalness: 0.3 });
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.96, roughness: 0.08 });
    const headLightMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfffbeb, emissiveIntensity: 2.0 });
    const drlMat = new THREE.MeshStandardMaterial({ color: 0xe0f2fe, emissive: 0x38bdf8, emissiveIntensity: 1.8 });
    const tailLightMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 2.0 });

    headLights.push(headLightMat, drlMat);
    tailLights.push(tailLightMat);

    if (type === 'sport') {
        const bodySections = [
            { z: -2.22, yBot: 0.30, yTop: 0.76, wBot: 1.72, wMid: 1.88, wTop: 1.56, yShoulder: 0.65 },
            { z: -1.75, yBot: 0.24, yTop: 0.84, wBot: 1.86, wMid: 1.98, wTop: 1.66, yShoulder: 0.72 },
            { z: -0.95, yBot: 0.22, yTop: 0.85, wBot: 1.88, wMid: 1.96, wTop: 1.64, yShoulder: 0.72 },
            { z:  0.10, yBot: 0.22, yTop: 0.82, wBot: 1.86, wMid: 1.92, wTop: 1.60, yShoulder: 0.68 },
            { z:  1.15, yBot: 0.23, yTop: 0.74, wBot: 1.84, wMid: 1.94, wTop: 1.56, yShoulder: 0.60 },
            { z:  1.85, yBot: 0.24, yTop: 0.56, wBot: 1.76, wMid: 1.82, wTop: 1.42, yShoulder: 0.46 },
            { z:  2.24, yBot: 0.26, yTop: 0.42, wBot: 1.52, wMid: 1.56, wTop: 1.18, yShoulder: 0.36 }
        ];
        carGroup.add(createSculptedMesh(bodySections, paintMat));

        const cabinSections = [
            { z: -1.35, yBot: 0.78, yTop: 0.84, wBot: 1.46, wMid: 1.42, wTop: 1.12 },
            { z: -0.55, yBot: 0.80, yTop: 1.16, wBot: 1.52, wMid: 1.44, wTop: 1.16 },
            { z:  0.35, yBot: 0.78, yTop: 1.15, wBot: 1.50, wMid: 1.42, wTop: 1.14 },
            { z:  1.25, yBot: 0.70, yTop: 0.75, wBot: 1.42, wMid: 1.36, wTop: 1.05 }
        ];
        carGroup.add(createSculptedMesh(cabinSections, glassMat));

        addInterior(carGroup, -0.05, 0.36, 0.95);
        addUnderbodyChassis(carGroup, 1.55, 4.1, 0.24, 1.38, -1.36);

        const splitter = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.04, 0.45), carbonMat);
        splitter.position.set(0, 0.23, 2.08);
        carGroup.add(splitter);

        const diffuser = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.16, 0.22), carbonMat);
        diffuser.position.set(0, 0.32, -2.18);
        carGroup.add(diffuser);

        [-0.42, -0.32, 0.32, 0.42].forEach(x => {
            const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.18, 14).rotateX(Math.PI / 2), chromeMat);
            pipe.position.set(x, 0.34, -2.24);
            carGroup.add(pipe);
        });

        const wing = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.035, 0.22), carbonMat);
        wing.position.set(0, 1.06, -2.02);
        wing.rotation.x = 0.06;
        carGroup.add(wing);

        [-0.55, 0.55].forEach(x => {
            const strut = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.24, 0.14), carbonMat);
            strut.position.set(x, 0.93, -2.02);
            carGroup.add(strut);

            const hl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.06, 0.14), headLightMat);
            hl.position.set(x > 0 ? 0.62 : -0.62, 0.52, 2.02);
            hl.rotation.y = x > 0 ? -0.28 : 0.28;
            hl.rotation.x = 0.18;
            carGroup.add(hl);

            const drl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.025, 0.15), drlMat);
            drl.position.set(x > 0 ? 0.62 : -0.62, 0.49, 2.04);
            drl.rotation.y = x > 0 ? -0.28 : 0.28;
            carGroup.add(drl);

            const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, 0.12), paintMat);
            mirror.position.set(x > 0 ? 0.96 : -0.96, 0.87, 0.55);
            carGroup.add(mirror);
        });

        const tl = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.055, 0.08), tailLightMat);
        tl.position.set(0, 0.72, -2.21);
        carGroup.add(tl);

        attachCleanWheels(carGroup, [
            { pos: [-0.84, 0.35, 1.38], radius: 0.35, width: 0.25 },
            { pos: [ 0.84, 0.35, 1.38], radius: 0.35, width: 0.25 },
            { pos: [-0.86, 0.38, -1.36], radius: 0.38, width: 0.29 },
            { pos: [ 0.86, 0.38, -1.36], radius: 0.38, width: 0.29 }
        ], wList, fList);

    } else if (type === 'sedan') {
        const bodySections = [
            { z: -2.30, yBot: 0.32, yTop: 0.94, wBot: 1.66, wMid: 1.82, wTop: 1.56, yShoulder: 0.82 },
            { z: -1.75, yBot: 0.26, yTop: 0.98, wBot: 1.82, wMid: 1.92, wTop: 1.66, yShoulder: 0.86 },
            { z: -0.60, yBot: 0.25, yTop: 0.98, wBot: 1.84, wMid: 1.92, wTop: 1.66, yShoulder: 0.86 },
            { z:  0.65, yBot: 0.25, yTop: 0.95, wBot: 1.84, wMid: 1.92, wTop: 1.64, yShoulder: 0.84 },
            { z:  1.65, yBot: 0.26, yTop: 0.84, wBot: 1.80, wMid: 1.88, wTop: 1.56, yShoulder: 0.72 },
            { z:  2.22, yBot: 0.28, yTop: 0.68, wBot: 1.66, wMid: 1.74, wTop: 1.40, yShoulder: 0.56 },
            { z:  2.34, yBot: 0.32, yTop: 0.56, wBot: 1.44, wMid: 1.50, wTop: 1.18, yShoulder: 0.46 }
        ];
        carGroup.add(createSculptedMesh(bodySections, paintMat));

        const cabinSections = [
            { z: -1.55, yBot: 0.94, yTop: 0.98, wBot: 1.48, wMid: 1.44, wTop: 1.18 },
            { z: -0.85, yBot: 0.95, yTop: 1.40, wBot: 1.56, wMid: 1.48, wTop: 1.24 },
            { z:  0.35, yBot: 0.94, yTop: 1.39, wBot: 1.56, wMid: 1.48, wTop: 1.24 },
            { z:  1.18, yBot: 0.88, yTop: 0.92, wBot: 1.48, wMid: 1.40, wTop: 1.14 }
        ];
        carGroup.add(createSculptedMesh(cabinSections, glassMat));

        addInterior(carGroup, -0.1, 0.44, 1.0);
        addUnderbodyChassis(carGroup, 1.56, 4.3, 0.26, 1.44, -1.44);

        const grilleFrame = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.32, 0.08), chromeMat);
        grilleFrame.position.set(0, 0.56, 2.33);
        carGroup.add(grilleFrame);

        const grilleCore = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.26, 0.09), carbonMat);
        grilleCore.position.set(0, 0.56, 2.335);
        carGroup.add(grilleCore);

        [-0.66, 0.66].forEach(x => {
            const hl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.11, 0.12), headLightMat);
            hl.position.set(x, 0.66, 2.24);
            hl.rotation.y = x > 0 ? -0.18 : 0.18;
            carGroup.add(hl);

            const tl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.13, 0.1), tailLightMat);
            tl.position.set(x, 0.84, -2.29);
            tl.rotation.y = x > 0 ? 0.15 : -0.15;
            carGroup.add(tl);

            const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.10, 0.13), paintMat);
            mirror.position.set(x > 0 ? 0.96 : -0.96, 1.02, 0.52);
            carGroup.add(mirror);

            const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.16, 14).rotateX(Math.PI / 2), chromeMat);
            pipe.position.set(x * 0.85, 0.36, -2.31);
            carGroup.add(pipe);
        });

        attachCleanWheels(carGroup, [
            { pos: [-0.84, 0.38, 1.44], radius: 0.38, width: 0.24 },
            { pos: [ 0.84, 0.38, 1.44], radius: 0.38, width: 0.24 },
            { pos: [-0.84, 0.38, -1.44], radius: 0.38, width: 0.24 },
            { pos: [ 0.84, 0.38, -1.44], radius: 0.38, width: 0.24 }
        ], wList, fList);

    } else if (type === 'pickup') {
        const bodySections = [
            { z: -2.48, yBot: 0.48, yTop: 1.24, wBot: 1.84, wMid: 1.98, wTop: 1.82, yShoulder: 1.12 },
            { z: -0.55, yBot: 0.44, yTop: 1.24, wBot: 1.90, wMid: 2.02, wTop: 1.86, yShoulder: 1.12 },
            { z:  1.25, yBot: 0.44, yTop: 1.22, wBot: 1.90, wMid: 2.02, wTop: 1.82, yShoulder: 1.08 },
            { z:  2.25, yBot: 0.46, yTop: 1.12, wBot: 1.82, wMid: 1.94, wTop: 1.68, yShoulder: 0.98 },
            { z:  2.48, yBot: 0.50, yTop: 0.96, wBot: 1.66, wMid: 1.76, wTop: 1.48, yShoulder: 0.84 }
        ];
        carGroup.add(createSculptedMesh(bodySections, paintMat));

        const cabinSections = [
            { z: -0.45, yBot: 1.20, yTop: 1.78, wBot: 1.76, wMid: 1.68, wTop: 1.44 },
            { z:  0.65, yBot: 1.20, yTop: 1.78, wBot: 1.76, wMid: 1.68, wTop: 1.44 },
            { z:  1.32, yBot: 1.16, yTop: 1.22, wBot: 1.68, wMid: 1.60, wTop: 1.36 }
        ];
        carGroup.add(createSculptedMesh(cabinSections, glassMat));

        addInterior(carGroup, 0.25, 0.72, 1.08);
        addUnderbodyChassis(carGroup, 1.62, 4.65, 0.45, 1.58, -1.58);

        const bedFloor = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.35, 1.82), carbonMat);
        bedFloor.position.set(0, 1.14, -1.52);
        carGroup.add(bedFloor);

        const rollBar = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.52, 0.14), carbonMat);
        rollBar.position.set(0, 1.52, -0.55);
        carGroup.add(rollBar);

        const bumper = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.24, 0.22), carbonMat);
        bumper.position.set(0, 0.54, 2.48);
        carGroup.add(bumper);

        const grille = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.42, 0.1), carbonMat);
        grille.position.set(0, 0.88, 2.49);
        carGroup.add(grille);

        [-0.74, 0.74].forEach(x => {
            const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.1), headLightMat);
            hl.position.set(x, 0.90, 2.46);
            carGroup.add(hl);

            const tl = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.42, 0.1), tailLightMat);
            tl.position.set(x > 0 ? 0.86 : -0.86, 0.96, -2.49);
            carGroup.add(tl);

            const step = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.06, 1.75), carbonMat);
            step.position.set(x > 0 ? 1.0 : -1.0, 0.44, 0.1);
            carGroup.add(step);
        });

        attachCleanWheels(carGroup, [
            { pos: [-0.90, 0.48, 1.58], radius: 0.48, width: 0.30 },
            { pos: [ 0.90, 0.48, 1.58], radius: 0.48, width: 0.30 },
            { pos: [-0.90, 0.48, -1.58], radius: 0.48, width: 0.30 },
            { pos: [ 0.90, 0.48, -1.58], radius: 0.48, width: 0.30 }
        ], wList, fList);

    } else if (type === 'truck') {
        addUnderbodyChassis(carGroup, 1.65, 5.45, 0.56, 1.88, -1.55);

        const cabSections = [
            { z: 0.78, yBot: 0.62, yTop: 2.55, wBot: 1.98, wMid: 2.04, wTop: 1.82, yShoulder: 1.65 },
            { z: 1.85, yBot: 0.62, yTop: 2.45, wBot: 1.98, wMid: 2.02, wTop: 1.78, yShoulder: 1.60 },
            { z: 2.42, yBot: 0.62, yTop: 1.52, wBot: 1.94, wMid: 1.98, wTop: 1.74, yShoulder: 1.32 },
            { z: 2.66, yBot: 0.64, yTop: 1.32, wBot: 1.82, wMid: 1.88, wTop: 1.62, yShoulder: 1.15 }
        ];
        carGroup.add(createSculptedMesh(cabSections, paintMat));

        const windShield = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.82, 0.12), glassMat);
        windShield.position.set(0, 1.92, 2.16);
        windShield.rotation.x = -0.46;
        carGroup.add(windShield);

        addInterior(carGroup, 1.65, 1.15, 1.15);

        const cargoMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.42, metalness: 0.1 });
        const cargo = new THREE.Mesh(new THREE.BoxGeometry(2.14, 2.02, 3.42), cargoMat);
        cargo.position.set(0, 1.68, -1.04);
        cargo.castShadow = true;
        cargo.receiveShadow = true;
        carGroup.add(cargo);

        const roofTrim = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.12, 3.46), carbonMat);
        roofTrim.position.set(0, 2.68, -1.04);
        carGroup.add(roofTrim);

        const grille = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.58, 0.08), carbonMat);
        grille.position.set(0, 0.96, 2.67);
        carGroup.add(grille);

        [-0.78, 0.78].forEach(x => {
            const hl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.18, 0.08), headLightMat);
            hl.position.set(x, 0.84, 2.66);
            carGroup.add(hl);

            const tl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.14, 0.08), tailLightMat);
            tl.position.set(x, 0.56, -2.74);
            carGroup.add(tl);

            const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.36, 0.12), carbonMat);
            mirror.position.set(x > 0 ? 1.10 : -1.10, 1.85, 2.15);
            carGroup.add(mirror);
        });

        attachCleanWheels(carGroup, [
            { pos: [-0.90, 0.46, 1.88], radius: 0.46, width: 0.28 },
            { pos: [ 0.90, 0.46, 1.88], radius: 0.46, width: 0.28 },
            { pos: [-0.91, 0.46, -1.05], radius: 0.46, width: 0.28 },
            { pos: [ 0.91, 0.46, -1.05], radius: 0.46, width: 0.28 },
            { pos: [-0.91, 0.46, -2.05], radius: 0.46, width: 0.28 },
            { pos: [ 0.91, 0.46, -2.05], radius: 0.46, width: 0.28 }
        ], wList, fList);

    } else if (type === 'mini') {
        const bodySections = [
            { z: -1.58, yBot: 0.26, yTop: 0.88, wBot: 1.50, wMid: 1.62, wTop: 1.42, yShoulder: 0.76 },
            { z: -0.95, yBot: 0.22, yTop: 0.92, wBot: 1.62, wMid: 1.70, wTop: 1.48, yShoulder: 0.80 },
            { z:  0.35, yBot: 0.22, yTop: 0.90, wBot: 1.62, wMid: 1.70, wTop: 1.46, yShoulder: 0.78 },
            { z:  1.15, yBot: 0.24, yTop: 0.78, wBot: 1.54, wMid: 1.62, wTop: 1.36, yShoulder: 0.66 },
            { z:  1.58, yBot: 0.26, yTop: 0.58, wBot: 1.34, wMid: 1.40, wTop: 1.12, yShoulder: 0.48 }
        ];
        carGroup.add(createSculptedMesh(bodySections, paintMat));

        const cabinSections = [
            { z: -1.32, yBot: 0.86, yTop: 0.92, wBot: 1.36, wMid: 1.32, wTop: 1.12 },
            { z: -0.95, yBot: 0.88, yTop: 1.36, wBot: 1.42, wMid: 1.36, wTop: 1.16 },
            { z:  0.22, yBot: 0.88, yTop: 1.35, wBot: 1.42, wMid: 1.36, wTop: 1.16 },
            { z:  0.88, yBot: 0.82, yTop: 0.86, wBot: 1.34, wMid: 1.28, wTop: 1.08 }
        ];
        carGroup.add(createSculptedMesh(cabinSections, glassMat));

        const roofCap = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.04, 1.18), chromeMat);
        roofCap.position.set(0, 1.36, -0.36);
        carGroup.add(roofCap);

        addInterior(carGroup, -0.15, 0.42, 0.88);
        addUnderbodyChassis(carGroup, 1.42, 3.05, 0.23, 0.98, -0.98);

        const rearValance = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.14, 0.14), carbonMat);
        rearValance.position.set(0, 0.26, -1.55);
        carGroup.add(rearValance);

        [-0.08, 0.08].forEach(xPipe => {
            const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.16, 14).rotateX(Math.PI / 2), chromeMat);
            tip.position.set(xPipe, 0.23, -1.61);
            carGroup.add(tip);
        });

        [-0.52, 0.52].forEach(x => {
            const bezel = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.08, 20).rotateX(Math.PI / 2), chromeMat);
            bezel.position.set(x, 0.68, 1.48);
            bezel.rotation.y = x > 0 ? -0.22 : 0.22;
            carGroup.add(bezel);

            const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.09, 20).rotateX(Math.PI / 2), headLightMat);
            hl.position.set(x, 0.68, 1.49);
            hl.rotation.y = x > 0 ? -0.22 : 0.22;
            carGroup.add(hl);

            const tl = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.24, 0.08), tailLightMat);
            tl.position.set(x, 0.76, -1.57);
            carGroup.add(tl);

            const mirror = new THREE.Mesh(new THREE.SphereGeometry(0.085, 14, 14), chromeMat);
            mirror.position.set(x > 0 ? 0.85 : -0.85, 0.96, 0.35);
            carGroup.add(mirror);
        });

        const grille = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.20, 0.08), chromeMat);
        grille.position.set(0, 0.50, 1.58);
        carGroup.add(grille);

        attachCleanWheels(carGroup, [
            { pos: [-0.73, 0.31, 0.98], radius: 0.31, width: 0.21 },
            { pos: [ 0.73, 0.31, 0.98], radius: 0.31, width: 0.21 },
            { pos: [-0.73, 0.31, -0.98], radius: 0.31, width: 0.21 },
            { pos: [ 0.73, 0.31, -0.98], radius: 0.31, width: 0.21 }
        ], wList, fList);
    }

    return {
        group: carGroup,
        wheels: wList,
        frontWheels: fList,
        headLights: headLights,
        tailLights: tailLights
    };
}
