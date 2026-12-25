import { getPlace, findPlaces, nearestPlace, toGeoJSON } from 'jp-place-points';
import { regionAtWithConfidence, createLocator } from 'jp-place-points/reverse';
console.log(getPlace('JP-13'), findPlaces('府中市', { prefecture: 34 }));
console.log(toGeoJSON(findPlaces('札幌市')));
console.log(
  regionAtWithConfidence(35.6812, 139.7671),
  nearestPlace(35.6812, 139.7671, { kind: 'municipality' }),
);
const zones = createLocator([
  {
    properties: { name: 'Demo area' },
    geometry: {
      type: 'Polygon',
      coordinates: [
        [
          [139, 35],
          [140, 35],
          [140, 36],
          [139, 36],
          [139, 35],
        ],
      ],
    },
  },
]);
console.log(zones(35.68, 139.76));
