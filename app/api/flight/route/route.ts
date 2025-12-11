import { NextRequest, NextResponse } from 'next/server';
import { generateFlightWaypoints, GeoCoord, FlightSimOptions } from '@/lib/flight/simulateRoute';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const startLon = parseFloat(searchParams.get('startLon') || '');
    const startLat = parseFloat(searchParams.get('startLat') || '');
    const endLon = parseFloat(searchParams.get('endLon') || '');
    const endLat = parseFloat(searchParams.get('endLat') || '');

    // Validation des paramètres
    if (
      isNaN(startLon) ||
      isNaN(startLat) ||
      isNaN(endLon) ||
      isNaN(endLat) ||
      startLon < -180 ||
      startLon > 180 ||
      endLon < -180 ||
      endLon > 180 ||
      startLat < -90 ||
      startLat > 90 ||
      endLat < -90 ||
      endLat > 90
    ) {
      return NextResponse.json(
        { error: 'Paramètres invalides. startLon, startLat, endLon, endLat requis (degrés décimaux)' },
        { status: 400 }
      );
    }

    const start: GeoCoord = { lon: startLon, lat: startLat };
    const end: GeoCoord = { lon: endLon, lat: endLat };

    // Options optionnelles depuis query params
    const opts: FlightSimOptions = {};
    const altitudeMeters = searchParams.get('altitudeMeters');
    if (altitudeMeters) {
      const alt = parseFloat(altitudeMeters);
      if (!isNaN(alt) && alt > 0) opts.altitudeMeters = alt;
    }

    const speed = searchParams.get('speedMetersPerSecond');
    if (speed) {
      const spd = parseFloat(speed);
      if (!isNaN(spd) && spd > 0) opts.speedMetersPerSecond = spd;
    }

    const segments = searchParams.get('segments');
    if (segments) {
      const seg = parseInt(segments, 10);
      if (!isNaN(seg) && seg > 0) opts.segments = seg;
    }

    // Note: terrainProvider n'est pas disponible côté serveur
    // L'API retourne les altitudes avec terrain à 0 si non fourni
    const waypoints = await generateFlightWaypoints(start, end, opts);

    return NextResponse.json({ waypoints }, { status: 200 });
  } catch (error) {
    console.error('Erreur API /api/flight/route:', error);
    return NextResponse.json(
      { error: 'Erreur lors de la génération de la trajectoire' },
      { status: 500 }
    );
  }
}

// POST pour permettre un body JSON
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { start, end, options } = body;

    if (!start || !end || typeof start.lon !== 'number' || typeof start.lat !== 'number' ||
        typeof end.lon !== 'number' || typeof end.lat !== 'number') {
      return NextResponse.json(
        { error: 'Body invalide. { start: { lon, lat }, end: { lon, lat }, options?: {...} } requis' },
        { status: 400 }
      );
    }

    const opts: FlightSimOptions = options || {};
    const waypoints = await generateFlightWaypoints(start, end, opts);

    return NextResponse.json({ waypoints }, { status: 200 });
  } catch (error) {
    console.error('Erreur API /api/flight/route:', error);
    return NextResponse.json(
      { error: 'Erreur lors de la génération de la trajectoire' },
      { status: 500 }
    );
  }
}

