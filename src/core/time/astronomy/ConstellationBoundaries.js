function wrapLongitude(longitude) {
    return ((longitude + 180) % 360 + 360) % 360 - 180;
}

function unwrapRing(ring, referenceLongitude) {
    if (!Array.isArray(ring) || ring.length === 0) return [];
    const points = [[ring[0][0], ring[0][1]]];

    for (const [rawLongitude, latitude] of ring.slice(1)) {
        let longitude = rawLongitude;
        const previous = points[points.length - 1][0];
        while (longitude - previous > 180) longitude -= 360;
        while (longitude - previous < -180) longitude += 360;
        points.push([longitude, latitude]);
    }

    const longitudes = points.map(point => point[0]);
    const center = (Math.min(...longitudes) + Math.max(...longitudes)) / 2;
    const shift = 360 * Math.floor((referenceLongitude - center) / 360 + 0.5);
    return points.map(([longitude, latitude]) => [longitude + shift, latitude]);
}

function pointInRing(longitude, latitude, ring) {
    if (!Array.isArray(ring) || ring.length < 4) return false;
    const points = unwrapRing(ring, longitude);
    let inside = false;
    let previousIndex = points.length - 1;

    for (let index = 0; index < points.length; index += 1) {
        const [currentLongitude, currentLatitude] = points[index];
        const [previousLongitude, previousLatitude] = points[previousIndex];

        if ((currentLatitude > latitude) !== (previousLatitude > latitude)) {
            const crossingLongitude = (previousLongitude - currentLongitude)
                * (latitude - currentLatitude)
                / (previousLatitude - currentLatitude)
                + currentLongitude;
            if (longitude < crossingLongitude) inside = !inside;
        }
        previousIndex = index;
    }

    return inside;
}

function polygonContains(longitude, latitude, polygon) {
    if (!Array.isArray(polygon) || polygon.length === 0) return false;
    const [outerRing, ...holes] = polygon;
    if (!pointInRing(longitude, latitude, outerRing)) return false;
    return !holes.some(hole => pointInRing(longitude, latitude, hole));
}

export function isPointInConstellationFeature(feature, raDeg, decDeg) {
    if (
        !feature
        || !Number.isFinite(raDeg)
        || !Number.isFinite(decDeg)
        || decDeg < -90
        || decDeg > 90
    ) return false;

    const geometry = feature.geometry || {};
    const longitude = wrapLongitude(raDeg);
    if (geometry.type === "Polygon") {
        return polygonContains(longitude, decDeg, geometry.coordinates);
    }
    if (geometry.type === "MultiPolygon") {
        return geometry.coordinates.some(polygon => polygonContains(longitude, decDeg, polygon));
    }
    return false;
}

export function getConstellationAt(features, raDeg, decDeg) {
    if (!Array.isArray(features) || !Number.isFinite(raDeg) || !Number.isFinite(decDeg)) {
        return null;
    }
    const feature = features.find(item => isPointInConstellationFeature(item, raDeg, decDeg));
    return feature?.id || null;
}

export function validateConstellationBoundaryDataset(dataset) {
    const errors = [];
    if (!dataset || dataset.type !== "FeatureCollection" || !Array.isArray(dataset.features)) {
        return { valid: false, errors: ["Constellation boundary data must be a GeoJSON FeatureCollection."] };
    }

    const ids = new Set();
    dataset.features.forEach((feature, index) => {
        if (!feature || feature.type !== "Feature" || typeof feature.id !== "string" || !feature.id) {
            errors.push(`Feature ${index} has no valid IAU constellation identifier.`);
            return;
        }
        ids.add(feature.id);
        const geometry = feature.geometry;
        if (!geometry || !["Polygon", "MultiPolygon"].includes(geometry.type)) {
            errors.push(`Feature ${index} has an unsupported geometry.`);
            return;
        }
        const polygons = geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates;
        if (!Array.isArray(polygons) || polygons.length === 0) {
            errors.push(`Feature ${index} has no polygon coordinates.`);
            return;
        }
        for (const polygon of polygons) {
            if (!Array.isArray(polygon) || polygon.length === 0) {
                errors.push(`Feature ${index} has an empty polygon.`);
                continue;
            }
            for (const ring of polygon) {
                if (!Array.isArray(ring) || ring.length < 4 || ring.some(point =>
                    !Array.isArray(point)
                    || point.length < 2
                    || !Number.isFinite(point[0])
                    || !Number.isFinite(point[1])
                    || point[0] < -180
                    || point[0] > 180
                    || point[1] < -90
                    || point[1] > 90
                )) {
                    errors.push(`Feature ${index} has an invalid coordinate ring.`);
                }
            }
        }
    });

    if (ids.size !== 88) errors.push(`Expected 88 distinct IAU constellation IDs; found ${ids.size}.`);
    return { valid: errors.length === 0, errors, featureCount: dataset.features.length, constellationCount: ids.size };
}

export function getApparentEclipticLongitude(raDeg, decDeg) {
    if (
        !Number.isFinite(raDeg)
        || !Number.isFinite(decDeg)
        || decDeg < -90
        || decDeg > 90
    ) return null;

    const ra = raDeg * Math.PI / 180;
    const dec = decDeg * Math.PI / 180;
    const obliquity = 23.4392911 * Math.PI / 180;
    const longitude = Math.atan2(
        Math.sin(ra) * Math.cos(obliquity) + Math.tan(dec) * Math.sin(obliquity),
        Math.cos(ra)
    ) * 180 / Math.PI;
    return (longitude + 360) % 360;
}

export function getApparentMotionDirection(previousPosition, currentPosition) {
    if (!previousPosition || !currentPosition) return null;
    const previous = getApparentEclipticLongitude(previousPosition.raDeg, previousPosition.decDeg);
    const current = getApparentEclipticLongitude(currentPosition.raDeg, currentPosition.decDeg);
    if (previous === null || current === null) return null;
    const delta = ((current - previous + 180) % 360 + 360) % 360 - 180;
    return delta < 0 ? "retrograde" : "direct";
}
